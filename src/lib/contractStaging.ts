export type ContractStage =
  | "Recently Switched"
  | "Mid-Contract"
  | "Renewal Window"
  | "Legacy Opportunity"
  | "Legacy Copper / PRI"
  | "Unknown";

export function getContractStage({
  ported,
  portedDate,
  carrierClass
}: {
  ported: boolean | null;
  portedDate?: string | null;
  carrierClass: "lec" | "sip_wholesaler" | "cloud" | "mixed" | "unknown";
}): { stage: ContractStage; monthsSincePort: number | null; insights: string[] } {
  const insights: string[] = [];
  let monthsSincePort: number | null = null;

  // Calculate port age if available
  if (portedDate) {
    const now = Date.now();
    monthsSincePort = Math.floor(
      (now - new Date(portedDate).getTime()) / (1000 * 60 * 60 * 24 * 30)
    );
  }

  // Never ported → likely on copper PRI or POTS
  if (ported === false) {
    insights.push("Number has never been ported → likely PRI or POTS.");
    return {
      stage: "Legacy Copper / PRI",
      monthsSincePort,
      insights
    };
  }

  // If ported but we don't know when
  if (ported === true && !portedDate) {
    insights.push("Ported, but no date available — verify invoice.");
    return {
      stage: "Unknown",
      monthsSincePort,
      insights
    };
  }

  // Recently switched (< 6 months)
  if (monthsSincePort !== null && monthsSincePort <= 6) {
    insights.push("Recently switched providers — deprioritize SIP/AirDial pitches.");
    return {
      stage: "Recently Switched",
      monthsSincePort,
      insights
    };
  }

  // Mid-contract (6 to 24 months)
  if (monthsSincePort !== null && monthsSincePort <= 24) {
    insights.push("Likely mid-contract — educate & nurture until renewal window.");
    return {
      stage: "Mid-Contract",
      monthsSincePort,
      insights
    };
  }

  // Renewal window (24 to 36 months)
  if (monthsSincePort !== null && monthsSincePort <= 36) {
    insights.push("Approaching renewal window — RFP conversations often start now.");
    return {
      stage: "Renewal Window",
      monthsSincePort,
      insights
    };
  }

  // Legacy opportunity (36+ months)
  if (monthsSincePort !== null && monthsSincePort > 36) {
    insights.push("Likely out-of-contract or month-to-month — high conversion likelihood.");
    return {
      stage: "Legacy Opportunity",
      monthsSincePort,
      insights
    };
  }

  return { stage: "Unknown", monthsSincePort, insights };
}