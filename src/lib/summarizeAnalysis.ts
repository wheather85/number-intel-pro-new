// /lib/summarizeAnalysis.ts
import { SummaryInput } from "./summarizeAnalysis.types";

export function summarizeSalesPriority(input: SummaryInput): string {
  const reasons: string[] = [];

  // 1) Always lead with LRN owner if we have it
  if (input.lrnOwnerClass && input.lrnOwner) {
    if (input.lrnOwnerClass === "lec") {
      reasons.push(`LRN owner ${input.lrnOwner} indicates legacy LEC routing`);
    } else if (input.lrnOwnerClass === "sip_wholesaler") {
      reasons.push(`LRN owner ${input.lrnOwner} indicates active SIP routing`);
    } else if (input.lrnOwnerClass === "cloud") {
      reasons.push(`LRN owner ${input.lrnOwner} indicates hosted/cloud voice`);
    } else if (input.lrnOwnerClass === "mixed") {
      reasons.push(`${input.lrnOwner} sells both PRI and SIP (mixed routing)`);
    } else {
      reasons.push(`LRN owner ${input.lrnOwner} detected`);
    }
  }

  // 2) Porting context
  if (input.ported === false) {
    reasons.push("number has never been ported");
  } else if (input.ported === true && input.previousCarrier) {
    reasons.push(`ported from ${input.previousCarrier}`);
  } else if (input.ported === true) {
    reasons.push("number has been ported");
  }

  // 3) Add contract stage if available
  if (input.contractStage?.stage) {
    const months = input.contractStage.monthsSincePort;
    reasons.push(
      `${input.contractStage.stage.toLowerCase()}${
        months !== null ? ` (${months} months since port)` : ""
      }`
    );
  }

  // 4) Include line type, but only if high/medium confidence
  if (
    input.lineType &&
    input.lineType !== "unknown" &&
    input.lineTypeConfidence !== "low"
  ) {
    reasons.push(`line type ${input.lineType}`);
  }

  // 5) Include carrier info only if confidence is high and LRN owner missing
  if (!input.lrnOwner && input.currentCarrier) {
    if (input.carrierConfidence === "high") {
      reasons.push(`current carrier ${input.currentCarrier} (verified)`);
    } else if (input.carrierConfidence === "medium") {
      reasons.push(`current carrier ${input.currentCarrier} (likely)`);
    } else {
      reasons.push(`current carrier ${input.currentCarrier} (low confidence)`);
    }
  }

  // Remove duplicates, keep strongest 3
  const uniq = Array.from(new Set(reasons)).filter(Boolean);
  const core = uniq.slice(0, 3).join("; ");

  // Add sales priority if known
  const priority = input.salesPriority
    ? `Sales priority: ${input.salesPriority}. `
    : "";

  return core
    ? `${priority}Because ${core}, this account is prioritized accordingly.`
    : `${priority}Insufficient data to assess — verify via invoice.`;
}
