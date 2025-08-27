export type CircuitGuess = { 
  value: "PRI" | "SIP" | "Unknown"; 
  confidence: "high"|"medium"|"low"; 
  reasons: string[] 
};

export type LookupResult = {
  inputE164: string;
  currentCarrier?: string | null;
  previousCarrier?: string | null;
  lineType?: "landline"|"wireless"|"fixed_voip"|"voip"|"unknown"|null;
  lrn?: string | null;

  // NEW
  lrnOwner?: string; // routing carrier (Telnyx)
  lrnOwnerClass?: "cloud"|"sip_wholesaler"|"lec"|"mixed"|"unknown";

  rateCenter?: string | null;
  cityState?: string | null;
  ported?: boolean | null;

  carrierConfidence?: "high"|"medium"|"low";
  lineTypeConfidence?: "high"|"medium"|"low";
  provenance?: ("telnyx"|"data247"|"twilio"|"phonevalidator")[];

  portedDate?: string | null;
  twilioCarrierType?: string | null;
  classification?: "cloud"|"sip_wholesaler"|"lec"|"mixed"|"unknown";
  circuitGuess?: CircuitGuess;

  raw?: any;
};

export type SalesAssessment = {
  priority: "HOT" | "WARM" | "LOW";
  reasons: string[];
  contractStage: "Legacy Copper / PRI" | "Recently Switched" | "Mid-Contract" | "Renewal Window" | "Legacy Opportunity" | "Unknown";
  opportunities: {
    sipTrunking: boolean;
    phoneSystemRefresh: boolean;
    airDialPOTSReplacement: boolean;
  };
};

export type PhoneAnalysis = {
  lookup: LookupResult;
  assessment: SalesAssessment;
  timestamp: string;
};