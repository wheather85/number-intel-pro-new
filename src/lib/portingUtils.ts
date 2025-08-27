import type { LookupResult } from "@/types/lookup";

function inferFromLRN(result: LookupResult): boolean | null {
  const { lrn, inputE164 } = result;
  if (!lrn) return null;
  const num = (inputE164 || "").replace(/\D/g, "");
  if (num.length < 6 || lrn.length < 6) return null;
  return num.slice(0,6) === lrn.slice(0,6) ? false : true;
}

export function resolvePorted(result: LookupResult): {
  value: boolean | null, source: "provider" | "lrn" | "unknown"
} {
  if (typeof result.ported === "boolean") return { value: result.ported, source: "provider" };
  const inferred = inferFromLRN(result);
  if (inferred !== null) return { value: inferred, source: "lrn" };
  return { value: null, source: "unknown" };
}