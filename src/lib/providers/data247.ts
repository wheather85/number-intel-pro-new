// Data24-7 API response structure (based on CU service)
type Data247Raw = {
  phone?: string;
  carrier_name?: string;
  carrier_id?: number;
  wless?: "y" | "n";
  type?: "M" | "L" | "V";  // Mobile/Landline/VoIP
  lrn?: string;
  city?: string;
  state?: string;
  ratecenter?: string;
  last_port_date?: string;
  orig_carrier?: string;
  sms_address?: string;
  mms_address?: string;
};

type Data247Response = {
  response: {
    status: string;
    results?: Data247Raw[];
    error?: string;
  };
};

type LineType = "landline" | "wireless" | "fixed_voip" | "voip" | "unknown";

function mapLineType(wless?: string, type?: string): LineType {
  if (wless === "y") return "wireless";
  
  switch ((type || "").toUpperCase()) {
    case "L": return "landline";
    case "M": return "wireless";
    case "V": return "voip";
    default: return wless === "n" ? "landline" : "unknown";
  }
}

// This provider interface is for documentation and type checking
// The actual implementation is in the Supabase Edge Function
export interface Data247ProviderResponse {
  currentCarrier?: string | null;
  originalCarrier?: string | null;
  lineType?: LineType;
  lrn?: string | null;
  rateCenter?: string | null;
  cityState?: string | null;
  ported?: boolean | null;
  raw: any;
}

// Example function signature for reference
// The actual implementation is in supabase/functions/phone-lookup/index.ts
export async function lookupWithData247(phoneNumber: string): Promise<Data247ProviderResponse> {
  throw new Error('This function should only be called from the Supabase Edge Function context');
}

// Helper function for mapping responses (for reference)
export function mapData247Response(json: Data247Response): Data247ProviderResponse {
  const result = json.response?.results?.[0];
  if (!result) {
    throw new Error('No results returned from Data24-7 API');
  }

  const lineType = mapLineType(result.wless, result.type);
  const cityState = [result.city, result.state].filter(Boolean).join(", ") || null;
  const ported = result.last_port_date ? true : false;

  return {
    currentCarrier: result.carrier_name || null,
    originalCarrier: result.orig_carrier || null,
    lineType,
    lrn: result.lrn || null,
    rateCenter: result.ratecenter || null,
    cityState,
    ported,
    raw: json,
  };
}