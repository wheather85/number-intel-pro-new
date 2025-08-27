// Lightweight, opinionated groupings for sales logic.
// Extend as you encounter more carriers.

export const CLOUD_PROVIDERS = new Set([
  "RingCentral","Zoom","8x8","Vonage","Ooma","Nextiva","GoToConnect","Dialpad",
  "Microsoft","Mitel Networks","Intermedia","Grasshopper","Aircall","Fusion Connect",
  "Jive","Net2Phone"
]);

export const SIP_WHOLESALERS = new Set([
  "Bandwidth","Onvoy","Inteliquent","Level 3","L3","Lumen VoIP","XO","XO Communications",
  "Windstream VoIP","Flowroute","TelePacific","TPx","Broadvox","Intelepeer","Peerless Network",
  "IDT","CenturyLink SIP","Verizon Business VoIP","Comcast Business VoIP","Spectrum VoIP","Charter VoIP"
]);

export const TRADITIONAL_LECS = new Set([
  "AT&T","CenturyLink","Lumen","Frontier","Consolidated","Windstream","TDS","Verizon",
  "Cincinnati Bell","Hawaiian Telcom","FairPoint"
]);

export function normalizeCarrier(name?: string | null): string | undefined {
  if (!name) return undefined;
  const n = name.trim()
    .replace(/\bcommunications?\b/gi,"")
    .replace(/\binc\.?\b/gi,"")
    .replace(/\bcorp(oration)?\.?\b/gi,"")
    .replace(/\s+/g," ")
    .trim();
  if (/^level\s*3$/i.test(n)) return "Level 3";
  if (/^lumen$/i.test(n)) return "Lumen";
  if (/^centurylink/i.test(n)) return "CenturyLink";
  if (/^spectrum/i.test(n)) return "Spectrum VoIP";
  if (/^comcast/i.test(n)) return "Comcast Business VoIP";
  if (/^charter/i.test(n)) return "Spectrum VoIP";
  if (/^microsoft/i.test(n)) return "Microsoft";
  return n;
}

export function classifyCarrier(name?: string | null):
  "cloud" | "sip_wholesaler" | "lec" | "unknown" {
  const c = normalizeCarrier(name);
  if (!c) return "unknown";
  if (CLOUD_PROVIDERS.has(c)) return "cloud";
  if (SIP_WHOLESALERS.has(c)) return "sip_wholesaler";
  if (TRADITIONAL_LECS.has(c)) return "lec";
  return "unknown";
}