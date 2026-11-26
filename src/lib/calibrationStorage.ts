import {
  DEFAULT_SIGNATURES,
  validSignatures,
  type Signature,
} from "./loadSolver";

export const SIGNATURES_STORAGE_KEY = "power-alin-signatures-v1";

export function loadStoredSignatures(): {
  signatures: Signature[];
  hasCalibrated: boolean;
  error?: string;
} {
  if (typeof window === "undefined") {
    return { signatures: DEFAULT_SIGNATURES, hasCalibrated: false };
  }
  try {
    const raw = window.localStorage.getItem(SIGNATURES_STORAGE_KEY);
    if (!raw) {
      return { signatures: DEFAULT_SIGNATURES, hasCalibrated: false };
    }
    const parsed = JSON.parse(raw);
    if (validSignatures(parsed)) {
      return {
        signatures: parsed,
        hasCalibrated: parsed.some((s) => s.calibrated),
      };
    }
    return {
      signatures: DEFAULT_SIGNATURES,
      hasCalibrated: false,
      error: "Profil tersimpan tidak valid; menggunakan profil nominal.",
    };
  } catch {
    return {
      signatures: DEFAULT_SIGNATURES,
      hasCalibrated: false,
      error: "Profil tersimpan tidak terbaca; menggunakan profil nominal.",
    };
  }
}

export function saveStoredSignatures(signatures: Signature[]): boolean {
  if (!validSignatures(signatures)) return false;
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(
      SIGNATURES_STORAGE_KEY,
      JSON.stringify(signatures),
    );
    return true;
  } catch {
    return false;
  }
}

export function clearStoredSignatures(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SIGNATURES_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function parseImportedSignatures(rawText: string): {
  ok: boolean;
  signatures?: Signature[];
  error?: string;
} {
  try {
    const parsed: unknown = JSON.parse(rawText);
    const candidate = Array.isArray(parsed)
      ? parsed
      : parsed &&
          typeof parsed === "object" &&
          "signatures" in parsed &&
          Array.isArray((parsed as { signatures: unknown }).signatures)
        ? (parsed as { signatures: unknown }).signatures
        : null;
    if (!candidate || !validSignatures(candidate)) {
      return {
        ok: false,
        error:
          "Format JSON profil kalibrasi tidak valid atau berada di luar rentang fisik.",
      };
    }
    return { ok: true, signatures: candidate };
  } catch {
    return { ok: false, error: "File JSON tidak dapat dibaca." };
  }
}

export function removeCalibratedMode(
  current: Signature[],
  applianceId: string,
  mode: string,
): Signature[] {
  const remaining = current.filter(
    (s) => !(s.applianceId === applianceId && s.mode === mode && s.calibrated),
  );
  const stillHasAppliance = remaining.some((s) => s.applianceId === applianceId);
  if (stillHasAppliance) return remaining;
  const defaults = DEFAULT_SIGNATURES.filter(
    (s) => s.applianceId === applianceId,
  );
  return [...remaining, ...defaults];
}
