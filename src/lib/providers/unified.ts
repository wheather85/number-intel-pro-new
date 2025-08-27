import type { LookupResult } from "../../types/lookup";
import { normalizeCarrier, classifyCarrier } from "../carrierTaxonomy";

type RawTelnyx = { lrn?: string|null; lrnOwnerName?: string|null; ocn?: string|null; spid?: string|null; raw?: any; };
type RawA = { carrier?: string|null; originalCarrier?: string|null; lineType?: string|null; lrn?: string|null; city?: string|null; state?: string|null; ported?: boolean|null; raw?: any; };
type RawB = { carrierName?: string|null; carrierType?: string|null; portedDate?: string|null; raw?: any; };

function mapLineType(x?: string|null): LookupResult["lineType"] {
  if (!x) return "unknown";
  const v = x.toLowerCase();
  if (["l","landline"].includes(v)) return "landline";
  if (["w","wireless","mobile","cell"].includes(v)) return "wireless";
  if (["fixed_voip","fixedvoip"].includes(v)) return "fixed_voip";
  if (v.includes("voip")) return "voip";
  return "unknown";
}

function npanxx(num?: string|null): string|null {
  if (!num) return null;
  const d = num.replace(/\D/g, "");
  return d.length >= 6 ? d.slice(0,6) : null;
}

export function unify(data247: RawA, twilio: RawB|undefined, telnyx: RawTelnyx|undefined, inputE164: string): LookupResult {
  // --- Start with Telnyx routing truth ---
  const telLrn = telnyx?.lrn ?? data247.lrn ?? null;
  const lrnOwnerName = normalizeCarrier(telnyx?.lrnOwnerName || undefined) || null;
  const lrnOwnerClass = classifyCarrier(lrnOwnerName);
  const tnNpaNxx = npanxx(inputE164);
  const lrnNpaNxx = npanxx(telLrn);

  // Derive ported from LRN if possible
  let ported: boolean | null = data247.ported ?? null;
  if (ported === null && lrnNpaNxx && tnNpaNxx) {
    ported = (lrnNpaNxx !== tnNpaNxx);
  }

  // --- Carriers ---
  const blockHolder = normalizeCarrier(data247.originalCarrier || data247.carrier || undefined) || null;

  // Prefer Twilio's current carrier if we need destination clarity
  let currentCarrier: string|null = normalizeCarrier(data247.carrier || undefined) || null;
  let previousCarrier: string|null = null;

  if (ported === true) {
    if (twilio?.carrierName) {
      previousCarrier = blockHolder;
      currentCarrier = normalizeCarrier(twilio.carrierName) || null;
    } else {
      // destination unknown → rely on Telnyx only for lrnOwner, not "currentCarrier"
      previousCarrier = blockHolder;
      currentCarrier = null;
    }
  }

  // --- Line Type: trust Twilio when available ---
  let lineType: LookupResult["lineType"] =
    twilio?.carrierType ? mapLineType(twilio.carrierType) : mapLineType(data247.lineType);

  // Confidence flags
  let carrierConfidence: LookupResult["carrierConfidence"] = "medium";
  if (ported === false && currentCarrier) carrierConfidence = "high";
  else if (ported === true && !!twilio?.carrierName) carrierConfidence = "high";
  else if (ported === true && !currentCarrier) carrierConfidence = "low";

  let lineTypeConfidence: LookupResult["lineTypeConfidence"] = "medium";
  if (ported === true && !currentCarrier && !twilio?.carrierType) {
    lineType = null;
    lineTypeConfidence = "low";
  } else if (twilio?.carrierType) lineTypeConfidence = "high";
  else if (ported === false && lineType && lineType !== "unknown") lineTypeConfidence = "high";

  const cityState = [data247.city, data247.state].filter(Boolean).join(", ") || null;

  return {
    inputE164,
    currentCarrier,
    previousCarrier,
    lineType,
    lrn: telLrn,
    // NEW: expose LRN owner info explicitly
    lrnOwner: lrnOwnerName ?? undefined,
    lrnOwnerClass,
    rateCenter: null,
    cityState,
    ported,
    carrierConfidence,
    lineTypeConfidence,
    provenance: ["telnyx", "data247", ...(twilio ? ["twilio" as const] : [])],
    portedDate: twilio?.portedDate ?? null,
    twilioCarrierType: twilio?.carrierType ?? null,
    raw: { telnyx: telnyx?.raw, data247: data247.raw, twilio: twilio?.raw },
  };
}
