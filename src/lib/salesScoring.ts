import { classifyCarrier, normalizeCarrier } from "./carrierTaxonomy";
import { resolvePorted } from "./portingUtils";
import { getContractStage } from "./contractStaging";
import type { LookupResult, SalesAssessment } from "@/types/lookup";

const LEC_NAMES = new Set(["AT&T","CenturyLink","Lumen","Frontier","Consolidated","Windstream","TDS","Verizon"]);

export function scoreLead(result: LookupResult): SalesAssessment {
  const reasons: string[] = [];
  const opportunities = { sipTrunking: false, phoneSystemRefresh: false, airDialPOTSReplacement: false };

  const line = result.lineType ?? "unknown";
  const classif = classifyCarrier(result.currentCarrier);
  const { value: ported, source: portSource } = resolvePorted(result);
  const lrnOwnerClass = result.lrnOwnerClass; // "sip_wholesaler"|"lec"|"cloud"|"mixed"|"unknown"

  // Get contract stage using the new utility
  const { stage: contractStage, insights } = getContractStage({
    ported,
    portedDate: result.portedDate,
    carrierClass: classif
  });

  // Add contract stage insights to reasons
  reasons.push(...insights);

  // 1) AirDial: only when clearly on copper (landline + not ported)
  if (line === "landline" && ported === false) {
    opportunities.airDialPOTSReplacement = true;
    reasons.push("Landline and not ported → copper POTS/PRI likely active (AirDial candidate).");
  }

  // Boost PRI/POTS likelihood if never ported and LEC
  if (ported === false && (classif === "lec" || lrnOwnerClass === "lec") && line === "landline") {
    opportunities.airDialPOTSReplacement = true;
    reasons.push("LEC landline with no porting → copper PRI/POTS likely.");
  }

  // 2) SIP Trunking Assessment - Enhanced with LRN owner intelligence
  let sip: "hot" | "warm" | "low" = "low";
  const lrnOwner = result.lrnOwner;

  if (lrnOwnerClass === "lec" && ported === false && line === "landline") {
    sip = "hot";
    opportunities.sipTrunking = true;
    reasons.push(`${lrnOwner} is a traditional LEC landline, unported → ideal SIP migration target.`);
  }
  else if (lrnOwnerClass === "mixed") {
    sip = "warm";
    opportunities.sipTrunking = true;
    reasons.push(`${lrnOwner} offers PRI & SIP → verify bill, possible SIP upsell.`);
  }
  else if (lrnOwnerClass === "sip_wholesaler") {
    sip = "warm";
    opportunities.sipTrunking = true;
    reasons.push(`${lrnOwner} is a SIP wholesaler → likely already on SIP, compete at renewal only.`);
  }
  else if (lrnOwnerClass === "cloud") {
    sip = "low";
    reasons.push(`${lrnOwner} is cloud-hosted → SIP migration irrelevant.`);
  }
  else {
    // Fallback to original logic for unknown LRN owner class
    const isLandOrFixed = (line === "landline" || line === "fixed_voip");
    const lecOrNotPorted = (classif === "lec" || ported === false);
    const destinationUnknown = ported === true && (result.currentCarrier == null);

    if (isLandOrFixed && (lecOrNotPorted || destinationUnknown)) {
      sip = destinationUnknown ? "warm" : "hot";
      opportunities.sipTrunking = true;
      reasons.push(destinationUnknown
        ? "Ported but current carrier unknown → SIP swap possible; verify before prioritizing."
        : "Eligible for SIP (landline/fixed VoIP with LEC or not ported)."
      );
    } else {
      reasons.push("Insufficient signals — verify PRI vs SIP from invoice.");
    }
  }

  // 3) PBX refresh:
  //    - If on SIP wholesaler (classification would be set once we know current)
  //    - Or if ported (non-cloud) with non-VoIP line type hints on-prem PBX
  const currentClass = classif; // based on currentCarrier (may be unknown)
  if (currentClass === "sip_wholesaler" || (ported === true && currentClass !== "cloud" && line !== "voip")) {
    opportunities.phoneSystemRefresh = true;
    reasons.push("Signals point to on-prem PBX using SIP → evaluate refresh or move to cloud.");
  }

  // Boost SIP likelihood if routing via SIP wholesaler
  if (lrnOwnerClass === "sip_wholesaler") {
    opportunities.phoneSystemRefresh = true;
    reasons.push("LRN owner is a SIP wholesaler → on-prem PBX using SIP likely.");
  }

  // 4) Cloud tends to be lower urgency
  if (currentClass === "cloud" || line === "voip") {
    reasons.push("Cloud/hosted VoIP detected or implied → lower urgency unless dissatisfaction.");
  }

  // Priority calculation with contract stage consideration
  let priority: SalesAssessment["priority"] = "LOW";
  const hotSIP = sip === "hot";
  
  // Enhance priority based on contract stage
  if (opportunities.airDialPOTSReplacement || hotSIP) {
    priority = "HOT";
  } else if (opportunities.phoneSystemRefresh || opportunities.sipTrunking) {
    priority = "WARM";
  }

  // Boost priority for renewal window opportunities
  if (contractStage === "Renewal Window" && priority === "LOW") {
    priority = "WARM";
    reasons.push("In renewal window → timing favorable for engagement.");
  }

  // Add contract stage context to reasons
  if (contractStage !== "Unknown") {
    reasons.push(`Contract Stage: ${contractStage}.`);
  }

  // Porting transparency
  if (ported === true) reasons.unshift(`Porting Status: Ported (source: ${portSource}).`);
  else if (ported === false) reasons.unshift(`Porting Status: Not ported (source: ${portSource}).`);
  else reasons.unshift("Porting Status: Unknown (no provider flag and no LRN).");

  // Clean up empty reasons
  const dedup = Array.from(new Set(reasons.filter(Boolean)));
  return { priority, reasons: dedup, opportunities, contractStage };
}