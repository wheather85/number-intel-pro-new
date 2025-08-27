// /lib/providers/telnyx.ts
type TelnyxLRNRaw = {
  // Adjust to your Telnyx response. Common fields:
  lrn?: string;               // "6125550000"
  ocn?: string;               // Operating Company Number
  spid?: string;              // Service Provider ID (sometimes same as OCN)
  carrier_name?: string;      // LRN owner (routing carrier)
  country_code?: string;
  npa?: string;
  nxx?: string;
  // ... any other fields your Telnyx account returns
  [k: string]: any;
};

export type TelnyxLRN = {
  lrn?: string | null;
  lrnOwnerName?: string | null;
  ocn?: string | null;
  spid?: string | null;
  raw: any;
};

export async function lookupLRNWithTelnyx(e164: string): Promise<TelnyxLRN> {
  const url = process.env.TELNYX_LRN_URL!;           // e.g. "https://api.telnyx.com/v2/number_lookup"
  const key = process.env.TELNYX_API_KEY!;
  const qs = new URLSearchParams({ phone_number: e164 });

  const res = await fetch(`${url}?${qs.toString()}`, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${key}`,
      "Accept": "application/json"
    }
  });

  if (!res.ok) throw new Error(`Telnyx LRN HTTP ${res.status}`);
  const raw = await res.json() as TelnyxLRNRaw | any;

  // Map defensively to our normalized shape
  const lrn = (raw?.lrn ?? raw?.data?.lrn ?? null) as string | null;
  const ocn = (raw?.ocn ?? raw?.data?.ocn ?? raw?.data?.spid ?? null) as string | null;
  const spid = (raw?.spid ?? raw?.data?.spid ?? null) as string | null;
  const lrnOwnerName = (raw?.carrier_name ?? raw?.data?.carrier_name ?? null) as string | null;

  return { lrn, ocn, spid, lrnOwnerName, raw };
}