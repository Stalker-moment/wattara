import { NextResponse } from "next/server";

const TARGET_MAP: Record<string, string> = {
  en: "en",
  ja: "ja",
  ko: "ko",
  zh: "zh-CN",
  de: "de",
};

// Keep proper nouns and technical identifiers untranslated across languages
const PROTECTED_TERMS = [
  "Wattara",
  "PZEM-004T",
  "ESP32",
  "Bounded NNLS",
  "Lee–Seung",
  "Lee-Seung",
  "KaTeX",
  "TB-1504",
  "CT 100A",
  "Broco",
  "LM393",
  "IP65",
  "NILM",
  "NMF",
  "WIB",
  "PLN",
  "I²C",
  "UART2",
  "GPIO",
  "ADC",
  "kWh",
];

// Normalize Indonesian domain slang/abbreviations before MT so accuracy stays crisp
function normalizeDomainTerms(input: string): string {
  return input
    .replace(/\bALIN\b/g, "Aljabar Linier")
    .replace(/\bCharger HP\b/gi, "Pengisi Daya Ponsel")
    .replace(/\bHP\s*\/\s*Laptop\b/g, "Ponsel / Laptop")
    .replace(/\bkosmu\b/gi, "kamar asramamu")
    .replace(/\bkos\b/gi, "kamar asrama")
    .replace(/\bSteker\b/g, "Colokan AC")
    .replace(/\bOutbow\b/g, "Stopkontak Dinding")
    .replace(/\bdaya non-?aktif\b/gi, "daya reaktif dan distorsi (non-aktif)")
    .replace(/\bspasitas\b/gi, "kejarangan (sparsity)")
    .replace(/\bSetrika termostat\b/gi, "Setrika siklus termostat");
}

// In-memory LRU translation cache shared across requests on the Node server
const CACHE_LIMIT = 8000;
const cache = new Map<string, string>();

function cacheGet(key: string): string | undefined {
  const val = cache.get(key);
  if (val !== undefined) {
    cache.delete(key);
    cache.set(key, val);
  }
  return val;
}

function cacheSet(key: string, val: string) {
  if (cache.has(key)) cache.delete(key);
  cache.set(key, val);
  if (cache.size > CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
}

function protectTerms(input: string): { masked: string; tokens: [string, string][] } {
  let masked = normalizeDomainTerms(input);
  const tokens: [string, string][] = [];
  for (let i = 0; i < PROTECTED_TERMS.length; i++) {
    const term = PROTECTED_TERMS[i];
    if (masked.includes(term)) {
      const token = `WTRTK${i}X`;
      masked = masked.split(term).join(token);
      tokens.push([token, term]);
    }
  }
  return { masked, tokens };
}

function restoreTerms(input: string, tokens: [string, string][]): string {
  let out = input;
  for (const [token, term] of tokens) {
    out = out.replace(new RegExp(token, "gi"), term);
  }
  return out;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchGoogleTranslate(
  text: string,
  googleTarget: string,
): Promise<{ text: string; ok: boolean }> {
  const url =
    `https://translate.googleapis.com/translate_a/single?client=gtx&sl=id&tl=${encodeURIComponent(googleTarget)}&dt=t&q=${encodeURIComponent(text)}`;

  for (let attempt = 0; attempt < 3; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0",
        },
      });
      clearTimeout(timeout);
      if (res.status === 429 || res.status >= 500) {
        if (attempt < 2) {
          await sleep(450 * (attempt + 1));
          continue;
        }
        return { text, ok: false };
      }
      if (!res.ok) return { text, ok: false };
      const data: unknown = await res.json();
      if (!Array.isArray(data) || !Array.isArray(data[0])) {
        return { text, ok: false };
      }
      const joined = (data[0] as unknown[])
        .map((seg) => (Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : ""))
        .join("");
      return { text: joined, ok: true };
    } catch {
      clearTimeout(timeout);
      if (attempt < 2) {
        await sleep(450 * (attempt + 1));
        continue;
      }
      return { text, ok: false };
    }
  }
  return { text, ok: false };
}

async function mapWithConcurrency<T>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      await worker(items[idx]);
    }
  });
  await Promise.all(runners);
}

const SEP_TEXT = "\n\n[[99173]]\n\n";
const SEP_REGEX = /(?:\r?\n)*[\[\u3010\uFF3B]\s*[\[\u3010\uFF3B]?\s*9\s*9\s*1\s*7\s*3\s*[\]\u3011\uFF3D]?\s*[\]\u3011\uFF3D](?:\r?\n)*/;

async function translateBatch(
  items: string[],
  googleTarget: string,
): Promise<{ ok: boolean; value: string }[]> {
  const results: { ok: boolean; value: string }[] = items.map((s) => ({
    ok: false,
    value: s,
  }));
  if (items.length === 0) return results;

  // Pack items into safe chunks under ~1250 chars / max 12 items so separators stay intact
  const chunks: number[][] = [];
  let current: number[] = [];
  let charCount = 0;

  for (let i = 0; i < items.length; i++) {
    const len = items[i].length + 24;
    if (current.length > 0 && (charCount + len > 1250 || current.length >= 12)) {
      chunks.push(current);
      current = [];
      charCount = 0;
    }
    current.push(i);
    charCount += len;
  }
  if (current.length > 0) chunks.push(current);

  // Max 3 concurrent upstream calls to avoid Google 429 rate-limiting
  await mapWithConcurrency(chunks, 3, async (indices) => {
    if (indices.length === 1) {
      const idx = indices[0];
      const { masked, tokens } = protectTerms(items[idx]);
      const res = await fetchGoogleTranslate(masked, googleTarget);
      if (res.ok) {
        results[idx] = { ok: true, value: restoreTerms(res.text.trim(), tokens) };
      }
      return;
    }

    const protectedList = indices.map((idx) => protectTerms(items[idx]));
    const joined = protectedList.map((p) => p.masked).join(SEP_TEXT);
    const res = await fetchGoogleTranslate(joined, googleTarget);

    if (res.ok) {
      const parts = res.text.split(SEP_REGEX);
      if (parts.length === indices.length) {
        indices.forEach((origIdx, k) => {
          results[origIdx] = {
            ok: true,
            value: restoreTerms(parts[k].trim(), protectedList[k].tokens),
          };
        });
        return;
      }
    }

    // Controlled sequential fallback (max 2 concurrent) if delimiter got altered
    await mapWithConcurrency(
      indices.map((origIdx, k) => ({ origIdx, k })),
      2,
      async ({ origIdx, k }) => {
        const single = await fetchGoogleTranslate(
          protectedList[k].masked,
          googleTarget,
        );
        if (single.ok) {
          results[origIdx] = {
            ok: true,
            value: restoreTerms(single.text.trim(), protectedList[k].tokens),
          };
        }
      },
    );
  });

  return results;
}

export async function POST(request: Request) {
  let body: { target?: unknown; texts?: unknown };
  try {
    body = (await request.json()) as { target?: unknown; texts?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const target = typeof body.target === "string" ? body.target : "";
  const googleTarget = TARGET_MAP[target];
  if (!googleTarget) {
    return NextResponse.json({ error: "Unsupported target language" }, { status: 400 });
  }

  if (!Array.isArray(body.texts)) {
    return NextResponse.json({ error: "texts must be an array" }, { status: 400 });
  }

  const uniqueTexts = [
    ...new Set(
      body.texts
        .filter((t): t is string => typeof t === "string")
        .map((t) => t.trim())
        .filter((t) => t.length > 0 && t.length <= 1500),
    ),
  ].slice(0, 80);

  const translations: Record<string, string> = {};
  const missing: string[] = [];
  const failed: string[] = [];

  for (const text of uniqueTexts) {
    const cached = cacheGet(`${target}::${text}`);
    if (cached !== undefined) {
      translations[text] = cached;
    } else {
      missing.push(text);
    }
  }

  if (missing.length > 0) {
    const translated = await translateBatch(missing, googleTarget);
    missing.forEach((src, i) => {
      const entry = translated[i];
      if (entry && entry.ok) {
        translations[src] = entry.value;
        cacheSet(`${target}::${src}`, entry.value);
      } else {
        failed.push(src);
      }
    });
  }

  return NextResponse.json(
    { target, translations, failed },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
