"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  getLoadedBundle,
  loadLanguageBundle,
  lookupStaticTranslation,
  setTranslatingBusy,
  useLanguage,
  type LangCode,
} from "@/lib/i18n";

const SKIP_SELECTOR = [
  "[data-no-translate='true']",
  ".katex",
  ".katex-mathml",
  ".katex-html",
  "pre",
  "script",
  "style",
  "noscript",
  "canvas",
  "textarea",
  "input",
  ".wordmark",
  ".lang-picker",
  ".ed-team-nim",
  ".ed-team-index",
  ".json-code",
].join(",");

const ATTR_SKIP_SELECTOR = [
  "[data-no-translate='true']",
  ".katex",
  ".lang-picker",
  ".wordmark",
].join(",");

function shouldSkipText(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed.length < 2) return true;
  // Must contain at least two letters
  const letters = trimmed.match(/[A-Za-zÀ-ÿ]/g);
  if (!letters || letters.length < 2) return true;
  // Skip pure measurements, units, currency amounts, timestamps, equations, or short technical identifiers
  if (
    /^[\d\s.,:%+\-–—/×÷=≈≤≥<>()[\]{}·•→←↑↓°±]+$/.test(trimmed) ||
    /^[\d.,]+\s*(W|VA|VAR|V|A|Hz|kWh|Wh|Rp|IDR|ms|s|min|mm|cm|m|%|dB|bps|MHz)$/i.test(
      trimmed,
    ) ||
    /^(Rp\.?\s*-?[\d.,]+(\s*\/\s*kWh)?|-?[\d.,]+\s*Rp)$/i.test(trimmed) ||
    /^(0x[0-9a-f]+|GPIO\s*\d+|V\s*≈\s*W\s*×\s*H|PZEM-004T(\s+v[\d.]+)?|ESP32(\s+DevKit.*)?|Split-Core CT 100A|LCD 20×4 I²C|GPIO Digital 3,3V|\/ Wattara|\/ kWh|WIB\.?|NMF|NILM|LED|LCD|CSV|PDF|PNG|GLB|STEP|UART2|ADC|JSON|ONLINE|OFFLINE|PF|VA\]?|kWh\.?|kWh\s*\(|Watt|Wire|Clear|Idle|Null|Boolean|Precision|Recall|F1-Score|Macro F1-Score)$/i.test(
      trimmed,
    ) ||
    /^:00\s*WIB$/i.test(trimmed) ||
    /^\d{2}:\d{2}(\s*[–-]\s*\d{2}:\d{2})?(\s*WIB)?$/i.test(trimmed) ||
    /^\(\d+\s*W\)$/i.test(trimmed) ||
    /^(API\s+)?HTTP\s+\d+$/i.test(trimmed) ||
    /^\d+\s*W\s*·\s*PF\s*[\d.,]+$/i.test(trimmed) ||
    /^(W\s*·\s*D\s*=|P\s*\(W\)|D\s*\(VA\)|V\s*×\s*I|V\s*\(N\s*×\s*2\)|W\s*\(N\s*×\s*K\)|hₖ\s*∈\s*H|r\s*=\s*v\s*−\s*v̂|v\s*=\s*\[P,\s*D\]|‖V\s*−\s*WH‖_F|‖hₖ‖₂\s*\(VA\)|cos\s*θ\(hᵢ,\s*hⱼ\)|cos\s*φ|·\s*‖V−WH‖\s*=|·\s*Error²\s*=|·\s*nullity\s*=|rank\s*=|Iter\s+\d+(\s*→)?)$/i.test(
      trimmed,
    ) ||
    /^(GPIO\s+\d+|UART2\s*·|I²C\s+0x|R:\s*\d+|S\s*=\s*V\s*×\s*I|E\[k\]\s*=|v\s*=\s*\[P\s*\/|P_rata\s*=)/.test(
      trimmed,
    )
  ) {
    return true;
  }
  return false;
}

function getCacheStorageKey(lang: LangCode) {
  return `wattara_tr_v4_${lang}`;
}

function readLangCache(lang: LangCode): Record<string, string> {
  try {
    const raw = sessionStorage.getItem(getCacheStorageKey(lang));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, string>)
      : {};
  } catch {
    return {};
  }
}

function writeLangCache(lang: LangCode, map: Record<string, string>) {
  try {
    sessionStorage.setItem(getCacheStorageKey(lang), JSON.stringify(map));
  } catch {}
}

function applyPreservingSpaces(node: Text, original: string, translated: string) {
  const lead = original.match(/^\s*/)?.[0] ?? "";
  const trail = original.match(/\s*$/)?.[0] ?? "";
  const nextVal = `${lead}${translated}${trail}`;
  if (node.nodeValue !== nextVal) {
    node.nodeValue = nextVal;
  }
  return nextVal;
}

interface TextState {
  orig: string;
  applied: string | null;
}

export default function PageTranslator() {
  const { lang } = useLanguage();
  const pathname = usePathname();

  const textStateRef = useRef<WeakMap<Text, TextState>>(new WeakMap());
  const attrStateRef = useRef<
    WeakMap<Element, Record<string, { orig: string; applied: string | null }>>
  >(new WeakMap());
  const titleStateRef = useRef<{ pathname: string; orig: string; applied: string | null }>({
    pathname: "",
    orig: "",
    applied: null,
  });
  const inFlightRef = useRef<Set<string>>(new Set());
  const failCountRef = useRef<Map<string, number>>(new Map());
  const cacheRef = useRef<Partial<Record<LangCode, Record<string, string>>>>({});
  const runIdRef = useRef(0);

  useEffect(() => {
    const currentRun = ++runIdRef.current;
    const textState = textStateRef.current;
    const attrState = attrStateRef.current;
    const isMutatingRef = { active: false };
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;

    // Track original document.title per route
    if (titleStateRef.current.pathname !== pathname) {
      titleStateRef.current = {
        pathname,
        orig: document.title,
        applied: null,
      };
    } else if (
      titleStateRef.current.applied !== null &&
      document.title !== titleStateRef.current.applied &&
      document.title !== titleStateRef.current.orig
    ) {
      titleStateRef.current.orig = document.title;
      titleStateRef.current.applied = null;
    }

    const collectTextNodes = (): Text[] => {
      const nodes: Text[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode(n) {
          const parent = n.parentElement;
          if (!parent) return NodeFilter.FILTER_REJECT;
          if (parent.closest(SKIP_SELECTOR)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      });
      let cur = walker.nextNode();
      while (cur) {
        nodes.push(cur as Text);
        cur = walker.nextNode();
      }
      return nodes;
    };

    const collectAttrTargets = (): { el: Element; attr: "placeholder" | "title" }[] => {
      const out: { el: Element; attr: "placeholder" | "title" }[] = [];
      document.querySelectorAll("[placeholder], [title]").forEach((el) => {
        if (el.closest(ATTR_SKIP_SELECTOR)) return;
        if (el.hasAttribute("placeholder")) out.push({ el, attr: "placeholder" });
        if (el.hasAttribute("title")) out.push({ el, attr: "title" });
      });
      return out;
    };

    const restoreIndonesian = () => {
      isMutatingRef.active = true;
      try {
        const nodes = collectTextNodes();
        for (const node of nodes) {
          const st = textState.get(node);
          if (!st || st.applied === null) continue;
          if (node.nodeValue === st.applied && node.nodeValue !== st.orig) {
            node.nodeValue = st.orig;
          }
          st.applied = null;
        }
        for (const { el, attr } of collectAttrTargets()) {
          const map = attrState.get(el);
          const st = map?.[attr];
          if (!st || st.applied === null) continue;
          if (el.getAttribute(attr) === st.applied && el.getAttribute(attr) !== st.orig) {
            el.setAttribute(attr, st.orig);
          }
          st.applied = null;
        }
        if (
          titleStateRef.current.applied !== null &&
          document.title === titleStateRef.current.applied
        ) {
          document.title = titleStateRef.current.orig;
          titleStateRef.current.applied = null;
        }
      } finally {
        isMutatingRef.active = false;
      }
      setTranslatingBusy(false);
    };

    if (lang === "id") {
      restoreIndonesian();
      return;
    }

    if (!cacheRef.current[lang]) {
      cacheRef.current[lang] = readLangCache(lang);
    }
    const langCache = cacheRef.current[lang]!;

    /**
     * Synchronously applies all known translations (curated glossary + pre-compiled CDN bundle
     * + dynamic pattern matchers + session fallback cache) across the ENTIRE live DOM.
     * Returns only truly unknown strings (normally 0!).
     */
    const applyCachedAndCollectMissing = (): string[] => {
      const missingSet = new Set<string>();
      const nodes = collectTextNodes();
      const attrTargets = collectAttrTargets();

      isMutatingRef.active = true;
      try {
        for (const node of nodes) {
          const val = node.nodeValue ?? "";
          let st = textState.get(node);

          if (!st) {
            if (shouldSkipText(val)) continue;
            st = { orig: val, applied: null };
            textState.set(node, st);
          } else if (val !== st.applied && val !== st.orig) {
            // React legitimately updated this text node to fresh content
            if (shouldSkipText(val)) {
              textState.delete(node);
              continue;
            }
            st.orig = val;
            st.applied = null;
          }

          if (shouldSkipText(st.orig)) continue;
          const trimmed = st.orig.trim();
          const hit = lookupStaticTranslation(trimmed, lang) ?? langCache[trimmed];
          if (hit !== undefined) {
            st.applied = applyPreservingSpaces(node, st.orig, hit);
          } else {
            missingSet.add(trimmed);
          }
        }

        for (const { el, attr } of attrTargets) {
          const val = el.getAttribute(attr) ?? "";
          let map = attrState.get(el);
          if (!map) {
            map = {};
            attrState.set(el, map);
          }
          let st = map[attr];
          if (!st) {
            if (shouldSkipText(val)) continue;
            st = { orig: val, applied: null };
            map[attr] = st;
          } else if (val !== st.applied && val !== st.orig) {
            if (shouldSkipText(val)) {
              delete map[attr];
              continue;
            }
            st.orig = val;
            st.applied = null;
          }

          if (shouldSkipText(st.orig)) continue;
          const trimmed = st.orig.trim();
          const hit = lookupStaticTranslation(trimmed, lang) ?? langCache[trimmed];
          if (hit !== undefined) {
            if (el.getAttribute(attr) !== hit) el.setAttribute(attr, hit);
            st.applied = hit;
          } else {
            missingSet.add(trimmed);
          }
        }

        // Also translate document.title
        if (
          document.title &&
          document.title !== titleStateRef.current.applied &&
          document.title !== titleStateRef.current.orig
        ) {
          titleStateRef.current = {
            pathname,
            orig: document.title,
            applied: null,
          };
        }
        const origTitle = titleStateRef.current.orig.trim();
        if (origTitle && !shouldSkipText(origTitle)) {
          const hit = lookupStaticTranslation(origTitle, lang) ?? langCache[origTitle];
          if (hit !== undefined) {
            if (document.title !== hit) document.title = hit;
            titleStateRef.current.applied = hit;
          } else {
            missingSet.add(origTitle);
          }
        }
      } finally {
        isMutatingRef.active = false;
      }

      return Array.from(missingSet);
    };

    const scanAndTranslate = async () => {
      if (runIdRef.current !== currentRun) return;

      // Step 1: Instant 0ms pass using curated glossary + already-loaded bundle + dynamic patterns
      let missing = applyCachedAndCollectMissing();

      // Step 2: Load the pre-compiled static CDN JSON chunk once per language (~20 KB Brotli, ~20–50ms)
      if (!getLoadedBundle(lang)) {
        setTranslatingBusy(true);
        try {
          await loadLanguageBundle(lang);
        } catch {
          // Graceful fallback to /api/translate if chunk somehow fails
        }
        if (runIdRef.current !== currentRun) return;
        missing = applyCachedAndCollectMissing();
      }

      // Step 3: Only call /api/translate for genuinely unseen strings (normally 0 calls!)
      const toFetch = missing.filter((t) => {
        const key = `${lang}::${t}`;
        if (inFlightRef.current.has(key)) return false;
        if ((failCountRef.current.get(key) ?? 0) >= 2) return false;
        return true;
      });
      if (toFetch.length === 0) {
        setTranslatingBusy(false);
        return;
      }

      setTranslatingBusy(true);
      let hadFailures = false;
      try {
        const batches: string[][] = [];
        for (let offset = 0; offset < toFetch.length; offset += 25) {
          batches.push(toFetch.slice(offset, offset + 25));
        }

        // Run up to 2 small fallback batches in parallel so even unseen strings stay fast
        const runBatch = async (batch: string[]) => {
          if (runIdRef.current !== currentRun) return;
          batch.forEach((t) => inFlightRef.current.add(`${lang}::${t}`));
          try {
            const res = await fetch("/api/translate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ target: lang, texts: batch }),
            });
            if (!res.ok) {
              hadFailures = true;
              batch.forEach((t) => {
                const k = `${lang}::${t}`;
                failCountRef.current.set(k, (failCountRef.current.get(k) ?? 0) + 1);
              });
              return;
            }
            const json = (await res.json()) as {
              translations?: Record<string, string>;
              failed?: string[];
            };
            const map = json.translations ?? {};
            const failedList = json.failed ?? [];
            if (runIdRef.current !== currentRun) return;

            let updated = false;
            for (const [src, tr] of Object.entries(map)) {
              langCache[src] = tr;
              failCountRef.current.delete(`${lang}::${src}`);
              updated = true;
            }
            for (const f of failedList) {
              hadFailures = true;
              const k = `${lang}::${f}`;
              failCountRef.current.set(k, (failCountRef.current.get(k) ?? 0) + 1);
            }

            if (updated) {
              writeLangCache(lang, langCache);
              applyCachedAndCollectMissing();
            }
          } catch {
            hadFailures = true;
            batch.forEach((t) => {
              const k = `${lang}::${t}`;
              failCountRef.current.set(k, (failCountRef.current.get(k) ?? 0) + 1);
            });
          } finally {
            batch.forEach((t) => inFlightRef.current.delete(`${lang}::${t}`));
          }
        };

        for (let i = 0; i < batches.length; i += 2) {
          await Promise.all(batches.slice(i, i + 2).map(runBatch));
        }
      } finally {
        if (runIdRef.current === currentRun) {
          const remaining = applyCachedAndCollectMissing();
          if (remaining.length > 0 && !hadFailures) {
            scheduleScan(120);
          } else if (hadFailures && remaining.length > 0) {
            if (retryTimer) clearTimeout(retryTimer);
            retryTimer = setTimeout(() => {
              void scanAndTranslate();
            }, 1500);
          }
          setTranslatingBusy(false);
        }
      }
    };

    const scheduleScan = (delay = 40) => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        void scanAndTranslate();
      }, delay);
    };

    void scanAndTranslate();
    // Follow-up sweeps after async API data / lazy components settle
    const settle1 = setTimeout(() => void scanAndTranslate(), 350);
    const settle2 = setTimeout(() => void scanAndTranslate(), 1200);

    const observer = new MutationObserver(() => {
      if (isMutatingRef.active) return;
      // Fast synchronous apply when bundle is already warm so newly mounted UI never flashes Indonesian!
      if (getLoadedBundle(lang)) {
        const leftover = applyCachedAndCollectMissing();
        if (leftover.length === 0) return;
      }
      scheduleScan(50);
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    const titleEl = document.querySelector("head > title");
    if (titleEl) {
      observer.observe(titleEl, { childList: true, characterData: true, subtree: true });
    }

    return () => {
      observer.disconnect();
      if (debounceTimer) clearTimeout(debounceTimer);
      if (retryTimer) clearTimeout(retryTimer);
      clearTimeout(settle1);
      clearTimeout(settle2);
    };
  }, [lang, pathname]);

  return null;
}
