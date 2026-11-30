import { NextResponse } from "next/server";

export const maxDuration = 10;

const TARGET_MAP: Record<string, { google: string; myMemory: string }> = {
  en: { google: "en", myMemory: "en" },
  ja: { google: "ja", myMemory: "ja" },
  ko: { google: "ko", myMemory: "ko" },
  zh: { google: "zh-CN", myMemory: "zh-CN" },
  de: { google: "de", myMemory: "de" },
};

// Keep proper nouns and technical identifiers untranslated across languages
const PROTECTED_TERMS = [
  "Wattara",
  "PZEM-004T",
  "ESP32",
  "Bounded NNLS",
  "Lee–Seung",
  "Lee-Seung",
  "Three.js",
  "WebGL",
  "KaTeX",
  "TB-1504",
  "CT 100A",
  "Broco",
  "LM393",
  "IP65",
  "SMPS",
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

function normalizeDomainTerms(input: string): string {
  return input
    .replace(/\bALIN\b/g, "Aljabar Linier")
    .replace(/\bCharger HP\b/gi, "Pengisi Daya Ponsel")
    .replace(/\bHP\s*\/\s*Laptop\b/g, "Ponsel / Laptop")
    .replace(/\bkosmu\b/gi, "kamar asramamu")
    .replace(/\bkamar kos\b/gi, "kamar asrama")
    .replace(/\bkos\b/gi, "kamar asrama")
    .replace(/\bSteker\b/g, "Colokan AC")
    .replace(/\bOutbow\b/g, "Stopkontak Dinding")
    .replace(/\bdaya non-?aktif\b/gi, "daya nonaktif (reaktif dan distorsi)")
    .replace(/\bspasitas\b/gi, "sparsitas")
    .replace(/\bSetrika termostat\b/gi, "Setrika siklus termostat");
}

// In-memory LRU translation cache shared across warm invocations
const CACHE_LIMIT = 4000;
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

async function fetchGoogleTranslate(
  text: string,
  googleTarget: string,
): Promise<{ text: string; ok: boolean }> {
  const url =
    `https://translate.googleapis.com/translate_a/single?client=gtx&sl=id&tl=${encodeURIComponent(googleTarget)}&dt=t&q=${encodeURIComponent(text)}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2800);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0",
      },
    });
    clearTimeout(timeout);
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
    return { text, ok: false };
  }
}

async function fetchMyMemoryFallback(
  text: string,
  myMemoryTarget: string,
): Promise<{ text: string; ok: boolean }> {
  if (text.length > 480) return { text, ok: false };
  const url =
    `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=id|${encodeURIComponent(myMemoryTarget)}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3200);
  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return { text, ok: false };
    const data = (await res.json()) as {
      responseStatus?: number;
      responseData?: { translatedText?: string };
    };
    const translated = data?.responseData?.translatedText;
    if (
      data?.responseStatus === 200 &&
      typeof translated === "string" &&
      translated.trim().length > 0 &&
      !translated.includes("MYMEMORY WARNING")
    ) {
      return { text: translated.trim(), ok: true };
    }
    return { text, ok: false };
  } catch {
    clearTimeout(timeout);
    return { text, ok: false };
  }
}

async function translateSingleWithFallback(
  text: string,
  targetCfg: { google: string; myMemory: string },
): Promise<{ text: string; ok: boolean }> {
  const g = await fetchGoogleTranslate(text, targetCfg.google);
  if (g.ok) return g;
  return fetchMyMemoryFallback(text, targetCfg.myMemory);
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
const SEP_REGEX =
  /(?:\r?\n)*[\[\u3010\uFF3B]\s*[\[\u3010\uFF3B]?\s*9\s*9\s*1\s*7\s*3\s*[\]\u3011\uFF3D]?\s*[\]\u3011\uFF3D](?:\r?\n)*/;

async function translateBatch(
  items: string[],
  targetCfg: { google: string; myMemory: string },
): Promise<{ ok: boolean; value: string }[]> {
  const results: { ok: boolean; value: string }[] = items.map((s) => ({
    ok: false,
    value: s,
  }));
  if (items.length === 0) return results;

  const chunks: number[][] = [];
  let current: number[] = [];
  let charCount = 0;

  for (let i = 0; i < items.length; i++) {
    const len = items[i].length + 24;
    if (current.length > 0 && (charCount + len > 1100 || current.length >= 10)) {
      chunks.push(current);
      current = [];
      charCount = 0;
    }
    current.push(i);
    charCount += len;
  }
  if (current.length > 0) chunks.push(current);

  await mapWithConcurrency(chunks, 3, async (indices) => {
    if (indices.length === 1) {
      const idx = indices[0];
      const { masked, tokens } = protectTerms(items[idx]);
      const res = await translateSingleWithFallback(masked, targetCfg);
      if (res.ok) {
        results[idx] = { ok: true, value: restoreTerms(res.text.trim(), tokens) };
      }
      return;
    }

    const protectedList = indices.map((idx) => protectTerms(items[idx]));
    const joined = protectedList.map((p) => p.masked).join(SEP_TEXT);
    const res = await fetchGoogleTranslate(joined, targetCfg.google);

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

    // Fast fallback per item via MyMemory if Google rate-limits Vercel's IP or alters delimiter
    await mapWithConcurrency(
      indices.map((origIdx, k) => ({ origIdx, k })),
      3,
      async ({ origIdx, k }) => {
        const single = await fetchMyMemoryFallback(
          protectedList[k].masked,
          targetCfg.myMemory,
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
  const targetCfg = TARGET_MAP[target];
  if (!targetCfg) {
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
  ].slice(0, 30);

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
    const translated = await translateBatch(missing, targetCfg);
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
