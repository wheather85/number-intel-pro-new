type Classif = "lec" | "sip_wholesaler" | "cloud" | "mixed" | "unknown";
type Confidence = "high" | "medium" | "low";

export type SummaryInput = {
  // Ground truth routing
  lrnOwner?: string | null;
  lrnOwnerClass?: Classif;

  // Porting & dates
  ported: boolean | null;
  portedDate?: string | null; // ISO
  contractStage?: { stage: string; monthsSincePort: number | null };

  // Carriers (human-facing)
  currentCarrier?: string | null;
  previousCarrier?: string | null;
  carrierConfidence?: Confidence;

  // Line type
  lineType?: "landline" | "fixed_voip" | "voip" | "wireless" | "unknown" | null;
  lineTypeConfidence?: Confidence;

  // Sales plays snapshot (optional, used to echo priority)
  salesPriority?: "HOT" | "WARM" | "LOW";
};