"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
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
  "code",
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
  ".hw-part-spec",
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
  // Skip pure measurements, units, timestamps, numbers, equations, or short technical codes
  if (
    /^[\d\s.,:%+\-–—/×÷=≈≤≥<>()[\]{}·•→←↑↓°±]+$/.test(trimmed) ||
    /^[\d.,]+\s*(W|VA|VAR|V|A|Hz|kWh|Wh|Rp|IDR|ms|s|min|mm|cm|m|%|dB|bps|MHz)$/i.test(
      trimmed,
    ) ||
    /^(0x[0-9a-f]+|GPIO\s*\d+|V\s*≈\s*W\s*×\s*H|PZEM-004T|ESP32|WIB|NMF|NILM|LED|LCD|CSV|PDF|PNG|GLB|STEP)$/i.test(
      trimmed,
    )
  ) {
    return true;
  }
  return false;
}

function getCacheStorageKey(lang: LangCode) {
  return `wattara_tr_v1_${lang}`;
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

export default function PageTranslator() {
  const { lang } = useLanguage();
  const pathname = usePathname();

  const originalsRef = useRef<WeakMap<Text, string>>(new WeakMap());
  const appliedRef = useRef<WeakMap<Text, string>>(new WeakMap());
  const attrOriginalsRef = useRef<WeakMap<Element, Record<string, string>>>(
    new WeakMap(),
  );
  const attrAppliedRef = useRef<WeakMap<Element, Record<string, string>>>(
    new WeakMap(),
  );
  const inFlightRef = useRef<Set<string>>(new Set());
  const cacheRef = useRef<Partial<Record<LangCode, Record<string, string>>>>({});
  const runIdRef = useRef(0);

  useEffect(() => {
    const currentRun = ++runIdRef.current;
    const originals = originalsRef.current;
    const applied = appliedRef.current;
    const attrOriginals = attrOriginalsRef.current;
    const attrApplied = attrAppliedRef.current;
    const isMutatingRef = { active: false };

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
          if (!applied.has(node)) continue;
          const orig = originals.get(node);
          if (orig !== undefined && node.nodeValue !== orig) {
            node.nodeValue = orig;
          }
          applied.delete(node);
        }
        for (const { el, attr } of collectAttrTargets()) {
          const appMap = attrApplied.get(el);
          if (!appMap || !(attr in appMap)) continue;
          const origMap = attrOriginals.get(el);
          const origVal = origMap?.[attr];
          if (origVal !== undefined && el.getAttribute(attr) !== origVal) {
            el.setAttribute(attr, origVal);
          }
          delete appMap[attr];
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

    const scanAndTranslate = async () => {
      if (runIdRef.current !== currentRun) return;
      const nodes = collectTextNodes();
      const attrTargets = collectAttrTargets();
      const missingNodesByText = new Map<string, { node: Text; orig: string }[]>();
      const missingAttrsByText = new Map<
        string,
        { el: Element; attr: "placeholder" | "title"; orig: string }[]
      >();

      isMutatingRef.active = true;
      try {
        for (const node of nodes) {
          const val = node.nodeValue ?? "";
          let orig = originals.get(node);
          const lastApplied = applied.get(node);

          // First encounter or React legitimately updated dynamic text
          if (orig === undefined) {
            if (shouldSkipText(val)) continue;
            orig = val;
            originals.set(node, orig);
          } else if (lastApplied !== undefined && val !== lastApplied && val !== orig) {
            if (shouldSkipText(val)) {
              applied.delete(node);
              continue;
            }
            orig = val;
            originals.set(node, orig);
          }

          if (shouldSkipText(orig)) continue;

          const trimmed = orig.trim();
          const staticHit = lookupStaticTranslation(trimmed, lang);
          if (staticHit !== undefined) {
            const nextVal = applyPreservingSpaces(node, orig, staticHit);
            applied.set(node, nextVal);
            continue;
          }

          const cachedHit = langCache[trimmed];
          if (cachedHit !== undefined) {
            const nextVal = applyPreservingSpaces(node, orig, cachedHit);
            applied.set(node, nextVal);
            continue;
          }

          const arr = missingNodesByText.get(trimmed) ?? [];
          arr.push({ node, orig });
          missingNodesByText.set(trimmed, arr);
        }

        // Also translate placeholder & title attributes
        for (const { el, attr } of attrTargets) {
          const val = el.getAttribute(attr) ?? "";
          let origMap = attrOriginals.get(el);
          if (!origMap) {
            origMap = {};
            attrOriginals.set(el, origMap);
          }
          let appMap = attrApplied.get(el);
          if (!appMap) {
            appMap = {};
            attrApplied.set(el, appMap);
          }
          let orig = origMap[attr];
          const lastApp = appMap[attr];
          if (orig === undefined) {
            orig = val;
            origMap[attr] = orig;
          } else if (lastApp !== undefined && val !== lastApp && val !== orig) {
            orig = val;
            origMap[attr] = orig;
          }
          if (shouldSkipText(orig)) continue;
          const trimmed = orig.trim();
          const hit = lookupStaticTranslation(trimmed, lang) ?? langCache[trimmed];
          if (hit !== undefined) {
            if (el.getAttribute(attr) !== hit) el.setAttribute(attr, hit);
            appMap[attr] = hit;
            continue;
          }
          const arr = missingAttrsByText.get(trimmed) ?? [];
          arr.push({ el, attr, orig });
          missingAttrsByText.set(trimmed, arr);
        }
      } finally {
        isMutatingRef.active = false;
      }

      const allMissingKeys = new Set<string>([
        ...missingNodesByText.keys(),
        ...missingAttrsByText.keys(),
      ]);
      const toFetch = Array.from(allMissingKeys).filter(
        (t) => !inFlightRef.current.has(`${lang}::${t}`),
      );
      if (toFetch.length === 0) return;

      // Batch in slices of 60 so large pages resolve quickly
      setTranslatingBusy(true);
      try {
        for (let offset = 0; offset < toFetch.length; offset += 60) {
          if (runIdRef.current !== currentRun) return;
          const batch = toFetch.slice(offset, offset + 60);
          batch.forEach((t) => inFlightRef.current.add(`${lang}::${t}`));
          try {
            const res = await fetch("/api/translate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ target: lang, texts: batch }),
            });
            if (!res.ok) continue;
            const json = (await res.json()) as {
              translations?: Record<string, string>;
            };
            const map = json.translations ?? {};
            if (runIdRef.current !== currentRun) return;

            isMutatingRef.active = true;
            try {
              for (const [src, tr] of Object.entries(map)) {
                langCache[src] = tr;
                const targets = missingNodesByText.get(src);
                if (targets) {
                  for (const { node, orig } of targets) {
                    if (!node.isConnected) continue;
                    const currentOrig = originals.get(node);
                    if (currentOrig !== orig) continue;
                    const nextVal = applyPreservingSpaces(node, orig, tr);
                    applied.set(node, nextVal);
                  }
                }
                const aTargets = missingAttrsByText.get(src);
                if (aTargets) {
                  for (const { el, attr, orig } of aTargets) {
                    if (!el.isConnected) continue;
                    const currentOrig = attrOriginals.get(el)?.[attr];
                    if (currentOrig !== orig) continue;
                    el.setAttribute(attr, tr);
                    const appMap = attrApplied.get(el) ?? {};
                    appMap[attr] = tr;
                    attrApplied.set(el, appMap);
                  }
                }
              }
            } finally {
              isMutatingRef.active = false;
            }
            writeLangCache(lang, langCache);
          } finally {
            batch.forEach((t) => inFlightRef.current.delete(`${lang}::${t}`));
          }
        }
      } finally {
        if (runIdRef.current === currentRun) {
          setTranslatingBusy(false);
        }
      }
    };

    // Initial scan on mount / lang change / route navigation
    let timer: ReturnType<typeof setTimeout> | null = null;
    const scheduleScan = (delay = 70) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        void scanAndTranslate();
      }, delay);
    };

    void scanAndTranslate();
    // Follow-up sweep after dynamic/lazy components settle
    const settleTimer = setTimeout(() => {
      void scanAndTranslate();
    }, 350);

    const observer = new MutationObserver(() => {
      if (isMutatingRef.active) return;
      scheduleScan(90);
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      observer.disconnect();
      if (timer) clearTimeout(timer);
      clearTimeout(settleTimer);
    };
  }, [lang, pathname]);

  return null;
}
