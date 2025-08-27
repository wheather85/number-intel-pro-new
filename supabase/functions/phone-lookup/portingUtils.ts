export type LookupResult = {
  inputE164: string;
  currentCarrier?: string | null;
  previousCarrier?: string | null;
  lineType?: "landline"|"wireless"|"fixed_voip"|"voip"|"unknown"|null;
  lrn?: string | null;
  rateCenter?: string | null;
  cityState?: string | null;
  ported?: boolean | null;

  // NEW: confidence & provenance
  carrierConfidence?: "high"|"medium"|"low";
  lineTypeConfidence?: "high"|"medium"|"low";
  provenance?: ("data247"|"twilio"|"phonevalidator")[];

  // Optional enrichment
  portedDate?: string | null;
  twilioCarrierType?: string | null;

  raw?: any;
};

// Compare NPA-NXX (first 6 digits) to infer porting if LRN is present
function inferFromLRN(result: LookupResult): boolean | null {
  const { lrn, inputE164 } = result;
  if (!lrn) return null;
  const num = (result.inputE164 || "").replace(/\D/g, "");
  if (num.length < 6 || lrn.length < 6) return null;
  return num.slice(0, 6) === lrn.slice(0, 6) ? false : true;
}

export function resolvePorted(result: LookupResult): {
  value: boolean | null; 
  source: "provider" | "lrn" | "unknown";
} {
  if (typeof result.ported === "boolean") {
    return { value: result.ported, source: "provider" };
  }
  const inferred = inferFromLRN(result);
  if (inferred !== null) return { value: inferred, source: "lrn" };
  return { value: null, source: "unknown" };
}