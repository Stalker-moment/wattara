#!/usr/bin/env node
/**
 * Builds static pre-compiled translation bundles under src/lib/i18n-bundles/{en,ja,ko,zh,de}.json
 * so production deployments (e.g. Vercel) translate instantaneously (~0 ms) from static CDN chunks
 * without relying on runtime Google Translate requests from datacenter IPs.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");
const SRC_ROOT = path.join(PROJECT_ROOT, "src");
const OUT_DIR = path.join(SRC_ROOT, "lib", "i18n-bundles");

const TARGETS = [
  { code: "en", google: "en" },
  { code: "ja", google: "ja" },
  { code: "ko", google: "ko" },
  { code: "zh", google: "zh-CN" },
  { code: "de", google: "de" },
];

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
  "LCD",
  "LED",
  "JSON",
  "CSV",
  "PDF",
  "GLB",
  "STEP",
  "PM2",
  "API",
  "BOM",
  "CAD",
  "PCB",
  "ABS",
  "USB-PD",
  "F1-Score",
  "Precision",
  "Recall",
  "Confusion Matrix",
  "Condition Number",
  "Singular Values",
  "Rank–Nullity",
  "Frobenius",
  "Explode View",
  "Ground Truth",
];

function decodeHtmlEntities(s) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function normalizeDomainTerms(input) {
  return input
    .replace(/\bALIN\b/g, "Aljabar Linier")
    .replace(/\bCharger HP\b/gi, "Pengisi Daya Ponsel")
    .replace(/\bHP\s*\/\s*Laptop\b/g, "Ponsel / Laptop")
    .replace(/\bkosmu\b/gi, "kamar asramamu")
    .replace(/\bkamar kos\b/gi, "kamar asrama")
    .replace(/\bbeban kos\b/gi, "beban kamar asrama")
    .replace(/\bkos\b/gi, "kamar asrama")
    .replace(/\bSteker\b/g, "Colokan AC")
    .replace(/\bOutbow\b/g, "Stopkontak Dinding")
    .replace(/\bdaya non-?aktif\b/gi, "daya nonaktif (reaktif dan distorsi)")
    .replace(/\bspasitas\b/gi, "sparsitas")
    .replace(/\bSetrika termostat\b/gi, "Setrika siklus termostat")
    .replace(/\bAvg\. Arus\b/gi, "Rata-rata Arus Listrik")
    .replace(/\bArus Rata-rata\b/gi, "Rata-rata Arus Listrik")
    .replace(/\bArus \(A\)\b/g, "Arus Listrik (A)")
    .replace(/\bArus dari\b/g, "Arus listrik dari")
    .replace(/\bArus tidak tersedia\b/g, "Arus listrik tidak tersedia")
    .replace(/\bmemeriksa arus\b/gi, "memeriksa arus listrik")
    .replace(/\blog arus\b/gi, "log arus listrik")
    .replace(/\brata-rata arus\b/gi, "rata-rata arus listrik");
}

function protectTerms(input) {
  let masked = normalizeDomainTerms(input);
  const tokens = [];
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

function restoreTerms(input, tokens) {
  let out = input;
  for (const [token, term] of tokens) {
    out = out.replace(new RegExp(token, "gi"), term);
  }
  return out;
}

function postClean(lang, src, translated) {
  let out = translated.trim();
  if (lang === "en") {
    out = out
      .replace(/\bHP charger\b/gi, "Phone charger")
      .replace(/\bcensorship\b/gi, "sensor")
      .replace(/\bRs\.?\s*(\d)/g, "Rp $1")
      .replace(/\bdormitory room\b/gi, "dorm room")
      .replace(/\bboarding house room\b/gi, "dorm room")
      .replace(/\bboarding room\b/gi, "dorm room")
      .replace(/\bboarding house\b/gi, "dorm room")
      .replace(/\binactive power\b/gi, "non-active power")
      .replace(/\binactive scale\b/gi, "non-active scale")
      .replace(/\bpassive power\b/gi, "non-active power");
    if (/\bArus\b/.test(src)) {
      out = out.replace(/\bflow\b/gi, "current");
    }
  }
  return out;
}

function shouldExcludeFromCorpus(s) {
  const t = s.trim();
  if (!t || t.length < 2) return true;
  if (
    t.startsWith("(function(){") ||
    t.startsWith("cd ~/") ||
    t.startsWith("pm2 ") ||
    t.includes("var(--") ||
    t === "(prefers-reduced-motion: reduce)" ||
    t === "head > title" ||
    t === "6px 12px" ||
    t === "T12:00:00Z" ||
    t === "ara" ||
    t === "/ Wattara" ||
    t === "/ kWh" ||
    t === ":00 WIB" ||
    t === "WIB." ||
    t === "Rp" ||
    t === "kWh" ||
    t === "kWh." ||
    t === "kWh (" ||
    t === "VA" ||
    t === "VA]" ||
    t === "W · D =" ||
    t === "Watt" ||
    t === "P (W)" ||
    t === "D (VA)" ||
    t === "PF" ||
    t === "V × I" ||
    t === "V (N × 2)" ||
    t === "W (N × K)" ||
    t === "hₖ ∈ H" ||
    t === "r = v − v̂" ||
    t === "v = [P, D]" ||
    t === "v = [P / σP, D / σD]; w = 1" ||
    t === "S = V × I; D = sqrt(max(0, S² − P²))" ||
    t === "E[k] = E_meter × P̂[k] / P_meter" ||
    t === "P_rata = 1000 × E_meter / durasi" ||
    t === "‖V − WH‖_F" ||
    t === "‖hₖ‖₂ (VA)" ||
    t === "cos θ(hᵢ, hⱼ)" ||
    t === "cos φ" ||
    t === "· ‖V−WH‖ =" ||
    t === "· Error² =" ||
    t === "· nullity =" ||
    t === "rank =" ||
    t === "JSON" ||
    t === "Wire" ||
    t === "Clear" ||
    t === "Idle" ||
    t === "Adapter" ||
    t === "Gasket" ||
    t === "Gland" ||
    t === "Jumper" ||
    t === "Keypad" ||
    t === "Broco" ||
    t === "Screw" ||
    t === "Cable_" ||
    t === "Layer5" ||
    t === "Layer5_Front_Keypad_3x4" ||
    t === "Lid_" ||
    t === "Steker_Broco_Putih" ||
    t === "Null" ||
    t === "Boolean" ||
    t === "F1-Score" ||
    t === "Macro F1-Score" ||
    t === "Precision" ||
    t === "Recall" ||
    t === "Condition Number κ(H)" ||
    t === "Singular Values (σ₁, σ₂)" ||
    t === "USB-PD Fast Charge" ||
    t === "Switched-Mode Power Supply (SMPS)" ||
    t === "PZEM-004T v3.0" ||
    t === "ESP32 DevKit v1 + Expansion Base Plate" ||
    t === "Split-Core CT 100A" ||
    t === "LCD 20×4 I²C" ||
    t === "I²C 0x27 · 5V" ||
    t === "UART2 · 9600 bps · 5V" ||
    t === "GPIO 16 (RX2) · GPIO 17 (TX2)" ||
    t === "GPIO 21 (SDA) · GPIO 22 (SCL)" ||
    t === "GPIO 34 (ADC) · 3,3V" ||
    t === "GPIO 34 (ADC1_CH6)" ||
    t === "GPIO Digital 3,3V" ||
    t === "R: 13, 12, 14, 27 · C: 26, 25, 33" ||
    t === "Iter 0" ||
    t === "Iter 50 →" ||
    t === "OFFLINE" ||
    t === "ONLINE" ||
    /^\d+\s*W\s*·\s*PF\s*[\d,]+$/.test(t) ||
    /^[A-Za-z0-9_]+_$/.test(t) ||
    // Compound appliance combinations are handled by dynamic pattern translator
    /\s\+\s/.test(t) && /(Charger Laptop|Charger HP|Kipas Angin|Setrika Listrik|Charger Pompa)/.test(t)
  ) {
    return true;
  }
  return false;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchGoogle(text, googleTarget) {
  const url =
    `https://translate.googleapis.com/translate_a/single?client=gtx&sl=id&tl=${encodeURIComponent(googleTarget)}&dt=t&q=${encodeURIComponent(text)}`;
  for (let attempt = 0; attempt < 4; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { "User-Agent": "Mozilla/5.0" },
      });
      clearTimeout(timer);
      if (res.status === 429 || res.status >= 500) {
        await sleep(800 * (attempt + 1));
        continue;
      }
      if (!res.ok) return { ok: false, text };
      const data = await res.json();
      if (!Array.isArray(data) || !Array.isArray(data[0])) return { ok: false, text };
      const joined = data[0]
        .map((seg) => (Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : ""))
        .join("");
      return { ok: true, text: joined };
    } catch {
      clearTimeout(timer);
      await sleep(800 * (attempt + 1));
    }
  }
  return { ok: false, text };
}

const SEP_TEXT = "\n\n[[99173]]\n\n";
const SEP_REGEX =
  /(?:\r?\n)*[\[\u3010\uFF3B]\s*[\[\u3010\uFF3B]?\s*9\s*9\s*1\s*7\s*3\s*[\]\u3011\uFF3D]?\s*[\]\u3011\uFF3D](?:\r?\n)*/;

async function translateAll(items, lang, googleTarget, existingMap) {
  const out = { ...existingMap };
  const pending = items.filter((s) => !(s in out));
  console.log(`[${lang}] total=${items.length}, cached=${items.length - pending.length}, pending=${pending.length}`);
  if (pending.length === 0) return out;

  // Group into chunks under 1200 chars / max 12 items
  const chunks = [];
  let cur = [];
  let len = 0;
  for (const s of pending) {
    const cost = s.length + 24;
    if (cur.length > 0 && (len + cost > 1200 || cur.length >= 12)) {
      chunks.push(cur);
      cur = [];
      len = 0;
    }
    cur.push(s);
    len += cost;
  }
  if (cur.length > 0) chunks.push(cur);

  let done = 0;
  let failed = 0;

  async function processChunk(batch) {
    if (batch.length === 1) {
      const s = batch[0];
      const { masked, tokens } = protectTerms(s);
      const res = await fetchGoogle(masked, googleTarget);
      if (res.ok) {
        out[s] = postClean(lang, s, restoreTerms(res.text, tokens));
      } else {
        failed++;
      }
      done++;
      return;
    }

    const prot = batch.map((s) => protectTerms(s));
    const joined = prot.map((p) => p.masked).join(SEP_TEXT);
    const res = await fetchGoogle(joined, googleTarget);
    if (res.ok) {
      const parts = res.text.split(SEP_REGEX);
      if (parts.length === batch.length) {
        batch.forEach((s, idx) => {
          out[s] = postClean(lang, s, restoreTerms(parts[idx], prot[idx].tokens));
        });
        done += batch.length;
        return;
      }
    }

    // Individual fallback for split mismatch
    for (let i = 0; i < batch.length; i++) {
      const s = batch[i];
      const single = await fetchGoogle(prot[i].masked, googleTarget);
      if (single.ok) {
        out[s] = postClean(lang, s, restoreTerms(single.text, prot[i].tokens));
      } else {
        failed++;
      }
      done++;
      await sleep(80);
    }
  }

  // Concurrency 3 with polite pacing
  let cursor = 0;
  const workers = Array.from({ length: 3 }, async () => {
    while (cursor < chunks.length) {
      const idx = cursor++;
      await processChunk(chunks[idx]);
      await sleep(120);
      if (idx % 15 === 0) {
        process.stdout.write(`  [${lang}] ${done}/${pending.length} (failed=${failed})\r`);
      }
    }
  });
  await Promise.all(workers);
  console.log(`  [${lang}] DONE ${done}/${pending.length} (failed=${failed})            `);
  return out;
}

// Parse curated STATIC_DICTIONARY entries directly from src/lib/i18n.ts so curated overrides always win
function loadCuratedOverrides() {
  const i18nSrc = fs.readFileSync(path.join(SRC_ROOT, "lib", "i18n.ts"), "utf8");
  const start = i18nSrc.indexOf("export const STATIC_DICTIONARY");
  const eq = i18nSrc.indexOf("= {", start);
  const end = i18nSrc.indexOf("\n};", eq);
  if (start === -1 || eq === -1 || end === -1) return {};
  const objLiteral = i18nSrc.slice(eq + 2, end + 2);
  // Safe local build-script eval of our own static object literal
  const dict = new Function(`return (${objLiteral});`)();
  return dict;
}

async function main() {
  const corpusPath =
    process.argv[2] ||
    "C:/Users/legio/.gemini/antigravity/brain/05239249-0575-4cd8-b7e3-b0ed17b4faf4/scratch/corpus_id.json";

  const rawCorpus = JSON.parse(fs.readFileSync(corpusPath, "utf8"));
  const cleanedSet = new Set();
  for (const s of rawCorpus) {
    const decoded = decodeHtmlEntities(s).replace(/\s+/g, " ").trim();
    if (!shouldExcludeFromCorpus(decoded)) {
      cleanedSet.add(decoded);
    }
  }

  const curated = loadCuratedOverrides();
  for (const k of Object.keys(curated)) {
    cleanedSet.add(k);
  }

  const masterList = [...cleanedSet].sort();
  console.log("MASTER CLEAN CORPUS:", masterList.length, "unique UI strings");

  fs.mkdirSync(OUT_DIR, { recursive: true });

  for (const { code, google } of TARGETS) {
    const outFile = path.join(OUT_DIR, `${code}.json`);
    let existing = {};
    if (fs.existsSync(outFile)) {
      try {
        existing = JSON.parse(fs.readFileSync(outFile, "utf8"));
      } catch {}
    }
    // Apply curated overrides first
    for (const [k, langs] of Object.entries(curated)) {
      if (langs && typeof langs[code] === "string") {
        existing[k] = langs[code];
      }
    }

    const translated = await translateAll(masterList, code, google, existing);

    // Ensure curated overrides always win & sort keys deterministically
    const sorted = {};
    for (const k of masterList) {
      if (curated[k]?.[code]) {
        sorted[k] = curated[k][code];
      } else if (translated[k]) {
        sorted[k] = translated[k];
      }
    }

    fs.writeFileSync(outFile, JSON.stringify(sorted, null, 0), "utf8");
    const kb = (fs.statSync(outFile).size / 1024).toFixed(1);
    console.log(`Wrote ${path.relative(PROJECT_ROOT, outFile)} (${Object.keys(sorted).length} entries, ${kb} KB)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
