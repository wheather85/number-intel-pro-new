// Twilio Lookup API response structure
type TwilioCarrierInfo = {
  mobile_country_code?: string;
  mobile_network_code?: string;
  name?: string;
  type?: "mobile" | "landline" | "voip";
  error_code?: string;
};

type TwilioResponse = {
  carrier?: TwilioCarrierInfo;
  phone_number?: string;
  country_code?: string;
  national_format?: string;
  url?: string;
};

// This provider interface is for documentation and type checking
// The actual implementation is in the Supabase Edge Function
export interface TwilioProviderResponse {
  carrierName?: string | null;
  carrierType?: string | null;
  portedDate?: string | null;
  raw: any;
}

// Example function signature for reference
// The actual implementation is in supabase/functions/phone-lookup/index.ts
export async function lookupWithTwilio(phoneNumber: string): Promise<TwilioProviderResponse> {
  throw new Error('This function should only be called from the Supabase Edge Function context');
}

// Helper function for mapping responses (for reference)
export function mapTwilioResponse(json: TwilioResponse): TwilioProviderResponse {
  const carrier = json.carrier;
  if (!carrier) {
    throw new Error('No carrier information returned from Twilio API');
  }

  return {
    carrierName: carrier.name || null,
    carrierType: carrier.type || null,
    portedDate: null, // Twilio doesn't provide porting date directly
    raw: json,
  };
}