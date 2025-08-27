import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
// Force redeploy 2025-08-27 17:14 - fresh secret pickup

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function lookupLRNWithTelnyx(e164: string) {
  // Use ONLY the most reliable secret name that was working
  const url = Deno.env.get('TELNYX_URL'); // This one exists and works
  const key = Deno.env.get('TELNYX_API_KEY'); // Let's switch back to this one
  
  console.log('=== TELNYX SECRET CHECK ===');
  console.log('TELNYX_URL:', Deno.env.get('TELNYX_URL') ? 'EXISTS' : 'MISSING');
  console.log('TELNYX_BASE_URL:', Deno.env.get('TELNYX_BASE_URL') ? 'EXISTS' : 'MISSING');  
  console.log('TELNYX_LRN_URL:', Deno.env.get('TELNYX_LRN_URL') ? 'EXISTS' : 'MISSING');
  console.log('TELNYX_KEY:', Deno.env.get('TELNYX_KEY') ? `EXISTS (${Deno.env.get('TELNYX_KEY')?.length} chars)` : 'MISSING');
  console.log('TELNYX_API_KEY:', Deno.env.get('TELNYX_API_KEY') ? `EXISTS (${Deno.env.get('TELNYX_API_KEY')?.length} chars)` : 'MISSING');
  console.log('Final URL chosen:', url || 'NONE');
  console.log('Final KEY chosen:', key ? `EXISTS (${key.length} chars)` : 'NONE');
  
  if (!url || !key) {
    console.log('❌ Missing Telnyx credentials');
    return { lrn: null, lrnOwnerName: null, ocn: null, spid: null, raw: { error: `Missing: URL=${!url}, KEY=${!key}` } };
  }

  const cleanNumber = e164.replace(/\D/g, "");
  const formattedNumber = `+${cleanNumber}`;
  const fullUrl = `${url}/${formattedNumber}?type=carrier&type=caller-name`;
  
  console.log(`✅ Making Telnyx API call to: ${fullUrl}`);

  try {
    const res = await fetch(fullUrl, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${key}`,
        "Accept": "application/json"
      }
    });

    console.log(`Telnyx HTTP status: ${res.status}`);
    
    if (!res.ok) {
      const errorText = await res.text();
      console.log(`❌ Telnyx API error ${res.status}: ${errorText}`);
      return { lrn: null, lrnOwnerName: null, ocn: null, spid: null, raw: { error: `HTTP ${res.status}: ${errorText}` } };
    }
    
    const raw = await res.json();
    console.log('✅ Telnyx raw response:', JSON.stringify(raw, null, 2));

    // Map Telnyx response structure properly
    const data = raw?.data || raw;
    const portability = data?.portability || {};
    const carrier = data?.carrier || {};
    
    const lrn = portability?.lrn || null;
    const ocn = portability?.ocn || null;
    const spid = portability?.spid || null;
    const lrnOwnerName = carrier?.name || null;

    console.log('✅ Parsed Telnyx LRN data:', { lrn, ocn, spid, lrnOwnerName });
    return { lrn, ocn, spid, lrnOwnerName, raw };
  } catch (error) {
    console.error('❌ Telnyx API call failed:', error);
    return { lrn: null, lrnOwnerName: null, ocn: null, spid: null, raw: { error: `Network error: ${error.message}` } };
  }
}

async function lookupWithData247(phoneNumber: string) {
  const apiKey = Deno.env.get('DATA24_7_API_KEY');
  if (!apiKey) {
    throw new Error('DATA24_7_API_KEY not configured');
  }

  const cleanNumber = phoneNumber.replace(/\D/g, "");
  const url = `https://api.data247.com/v3.0?key=${apiKey}&api=CU&phone=${cleanNumber}&out=json&addfields=type,last_port_date,city,state,orig_carrier`;
  
  console.log(`Trying Data247 API...`);

  const response = await fetch(url);
  const json = await response.json();

  if (json.response?.status !== "OK") {
    throw new Error(`Data247 error: ${json.response?.error || 'API failed'}`);
  }

  const result = json.response?.results?.[0];
  if (!result) {
    throw new Error('No results from Data247');
  }

  // Map line type
  let lineType = "unknown";
  if (result.wless === "y") {
    lineType = "wireless";
  } else if (result.type) {
    const type = result.type.toLowerCase();
    if (["l","landline"].includes(type)) lineType = "landline";
    else if (["m","wireless","mobile","cell"].includes(type)) lineType = "wireless";
    else if (["v","voip"].includes(type)) lineType = "voip";
    else if (["fixed_voip","fixedvoip"].includes(type)) lineType = "fixed_voip";
  }

  return {
    source: "data247",
    currentCarrier: result.carrier_name || null,
    previousCarrier: result.orig_carrier || null,
    lineType,
    lrn: result.lrn || null,
    ported: !!result.last_port_date,
    portedDate: result.last_port_date || null,
    cityState: [result.city, result.state].filter(Boolean).join(", ") || null,
    confidence: "high",
    raw: json,
  };
}

async function lookupWithTwilio(phoneNumber: string) {
  const accountSid = Deno.env.get('TWILIO_ACCOUNT_SID');
  const authToken = Deno.env.get('TWILIO_AUTH_TOKEN');
  
  if (!accountSid || !authToken) {
    throw new Error('Twilio credentials not configured');
  }

  console.log(`Falling back to Twilio API...`);

  const url = `https://lookups.twilio.com/v2/PhoneNumbers/${encodeURIComponent(phoneNumber)}?Fields=line_type_intelligence`;
  const auth = btoa(`${accountSid}:${authToken}`);
  
  const response = await fetch(url, {
    headers: {
      'Authorization': `Basic ${auth}`,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Twilio API error (${response.status}): ${errorText}`);
  }

  const json = await response.json();
  
  // Map line type
  let lineType = "unknown";
  const type = json.line_type_intelligence?.type?.toLowerCase();
  if (type) {
    if (["mobile", "wireless"].includes(type)) lineType = "wireless";
    else if (["landline"].includes(type)) lineType = "landline";
    else if (["voip"].includes(type)) lineType = "voip";
  }

  return {
    source: "twilio",
    currentCarrier: json.line_type_intelligence?.carrier_name || "Unknown",
    previousCarrier: null,
    lineType,
    lrn: null,
    ported: null,
    cityState: "United States",
    confidence: "medium",
    raw: json,
  };
}

// Contract stage calculation logic
function getContractStage(ported: boolean | null, portedDate: string | null, carrierClass: string) {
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

// Carrier classification logic
function classifyCarrier(carrierName: string | null): "lec" | "sip_wholesaler" | "cloud" | "mixed" | "unknown" {
  if (!carrierName) return "unknown";
  
  const name = carrierName.toLowerCase();
  
  // LEC carriers
  const lecIndicators = ["at&t", "centurylink", "lumen", "frontier", "consolidated", "windstream", "tds", "verizon"];
  if (lecIndicators.some(indicator => name.includes(indicator))) {
    return "lec";
  }
  
  // Cloud providers
  const cloudIndicators = ["8x8", "ringcentral", "microsoft", "zoom", "google", "cisco", "mitel"];
  if (cloudIndicators.some(indicator => name.includes(indicator))) {
    return "cloud";
  }
  
  // SIP wholesalers
  const sipIndicators = ["bandwidth", "inteliquent", "level3", "tw telecom"];
  if (sipIndicators.some(indicator => name.includes(indicator))) {
    return "sip_wholesaler";
  }
  
  return "unknown";
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { phoneNumber } = await req.json();
    
    if (!phoneNumber) {
      return new Response(
        JSON.stringify({ success: false, error: 'Phone number is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Looking up phone number: ${phoneNumber}`);

    let lookupResult;
    let usedFallback = false;
    let errors = [];

    // Try Telnyx LRN lookup first
    let telnyxResult;
    try {
      console.log('About to call Telnyx LRN lookup...');
      telnyxResult = await lookupLRNWithTelnyx(phoneNumber);
      console.log(`✅ Telnyx LRN lookup completed. Result:`, JSON.stringify(telnyxResult, null, 2));
    } catch (telnyxError: any) {
      console.log(`❌ Telnyx LRN failed: ${telnyxError.message}`);
      telnyxResult = { lrn: null, lrnOwnerName: null, ocn: null, spid: null, raw: null };
    }

    // Try Data247 next
    try {
      lookupResult = await lookupWithData247(phoneNumber);
      console.log(`✅ Data247 successful`);
    } catch (data247Error: any) {
      console.log(`❌ Data247 failed: ${data247Error.message}`);
      errors.push(`Data247: ${data247Error.message}`);
      usedFallback = true;
      
      // Fallback to Twilio
      try {
        lookupResult = await lookupWithTwilio(phoneNumber);
        console.log(`✅ Twilio fallback successful`);
      } catch (twilioError: any) {
        console.log(`❌ Twilio fallback failed: ${twilioError.message}`);
        errors.push(`Twilio: ${twilioError.message}`);
        throw new Error(`Both providers failed. ${errors.join('; ')}`);
      }
    }

    // Generate proper assessment using the same logic as salesScoring.ts
    const reasons = [`Lookup via ${lookupResult.source.toUpperCase()}`];
    if (usedFallback) {
      reasons.push("⚠️ Data247 unavailable - using Twilio fallback");
    }

    // Classify LRN owner if available
    function classifyLRNOwner(carrierName: string | null): "lec" | "sip_wholesaler" | "cloud" | "mixed" | "unknown" {
      if (!carrierName) return "unknown";
      
      const name = carrierName.toLowerCase();
      
      // LEC carriers
      const lecIndicators = ["at&t", "centurylink", "lumen", "frontier", "consolidated", "windstream", "tds", "verizon"];
      if (lecIndicators.some(indicator => name.includes(indicator))) {
        return "lec";
      }
      
      // SIP wholesalers
      const sipIndicators = ["bandwidth", "inteliquent", "level3", "tw telecom", "peerless"];
      if (sipIndicators.some(indicator => name.includes(indicator))) {
        return "sip_wholesaler";
      }
      
      // Cloud providers
      const cloudIndicators = ["8x8", "ringcentral", "microsoft", "zoom", "google", "cisco", "mitel"];
      if (cloudIndicators.some(indicator => name.includes(indicator))) {
        return "cloud";
      }
      
      return "unknown";
    }

    // Build a proper LookupResult for assessment
    const lookupForAssessment = {
      inputE164: phoneNumber,
      currentCarrier: lookupResult.currentCarrier,
      previousCarrier: lookupResult.previousCarrier,
      lineType: lookupResult.lineType,
      lrn: telnyxResult.lrn || lookupResult.lrn,
      lrnOwner: telnyxResult.lrnOwnerName,
      lrnOwnerClass: classifyLRNOwner(telnyxResult.lrnOwnerName),
      rateCenter: null,
      cityState: lookupResult.cityState,
      ported: lookupResult.ported,
      portedDate: lookupResult.portedDate,
      carrierConfidence: lookupResult.confidence,
      lineTypeConfidence: lookupResult.confidence,
      provenance: [lookupResult.source, ...(telnyxResult.lrn ? ['telnyx'] : [])],
      raw: { ...lookupResult.raw, telnyx: telnyxResult.raw },
    };

    // Simple assessment logic (since we can't import salesScoring.ts)
    const opportunities = { sipTrunking: false, phoneSystemRefresh: false, airDialPOTSReplacement: false };
    
    const line = lookupResult.lineType;
    const ported = lookupResult.ported;
    const currentCarrier = lookupResult.currentCarrier;
    
    // LEC carriers (simplified list)
    const lecCarriers = ["AT&T", "CenturyLink", "Lumen", "Frontier", "Consolidated", "Windstream", "TDS", "Verizon"];
    const isLEC = currentCarrier && lecCarriers.some(lec => currentCarrier.includes(lec));
    
    // Enhanced AirDial detection using LRN owner class
    if (line === "landline" && ported === false) {
      opportunities.airDialPOTSReplacement = true;
      reasons.push("Landline not ported → copper POTS/PRI likely active (AirDial candidate)");
    }

    // Boost PRI/POTS likelihood if never ported and LEC
    if (ported === false && (isLEC || lookupForAssessment.lrnOwnerClass === "lec") && line === "landline") {
      opportunities.airDialPOTSReplacement = true;
      reasons.push("LEC landline with no porting → copper PRI/POTS likely");
    }
    
    // SIP Trunking: landline/fixed_voip AND (LEC or not ported OR ported with unknown destination)
    const isLandOrFixed = (line === "landline" || line === "fixed_voip");
    const lecOrNotPorted = (isLEC || ported === false);
    const destinationUnknown = ported === true && !currentCarrier;
    
    if (isLandOrFixed && (lecOrNotPorted || destinationUnknown)) {
      opportunities.sipTrunking = true;
      if (destinationUnknown) {
        reasons.push("Ported but current carrier unknown → SIP swap possible; verify before prioritizing");
      } else {
        reasons.push("Eligible for SIP (landline/fixed VoIP with LEC or not ported)");
      }
    }
    
    // Phone System Refresh: if ported (indicates active telecom usage)
    if (ported === true) {
      opportunities.phoneSystemRefresh = true;
      reasons.push("Ported number signals active telecom usage → evaluate phone system refresh");
    }

    // Boost SIP likelihood if routing via SIP wholesaler
    if (lookupForAssessment.lrnOwnerClass === "sip_wholesaler") {
      opportunities.phoneSystemRefresh = true;
      reasons.push("LRN owner is a SIP wholesaler → on-prem PBX using SIP likely");
    }
    
    // Priority logic with port age analysis
    let priority = "LOW";
    const hotSIP = isLandOrFixed && lecOrNotPorted && !destinationUnknown;
    
    // Calculate port age for contract renewal timing
    let portAgeMonths = lookupResult.portedDate
      ? Math.floor((Date.now() - new Date(lookupResult.portedDate).getTime()) / (1000*60*60*24*30))
      : null;
    
    let renewalWindow = portAgeMonths !== null && portAgeMonths >= 24;
    let recentSwitch = portAgeMonths !== null && portAgeMonths <= 6;
    
    // Enhanced priority logic based on port timing
    if (ported === false) {
      priority = "HOT"; // Legacy PRI/POTS likely
      reasons.push("Not ported → likely legacy PRI/POTS infrastructure");
    } else if (renewalWindow) {
      priority = "HOT"; // Target contract renewals proactively
      reasons.push(`Ported ${portAgeMonths} months ago → contract renewal window (24+ months)`);
    } else if (recentSwitch) {
      priority = "LOW"; // Just switched → deprioritize
      reasons.push(`Recently ported (${portAgeMonths} months ago) → likely under new contract`);
    } else if (ported === true) {
      priority = "WARM"; // Mid-contract nurturing
      reasons.push(`Ported ${portAgeMonths || '?'} months ago → mid-contract nurturing opportunity`);
    }
    
    // Classify carrier and get contract stage
    const carrierClass = classifyCarrier(lookupResult.currentCarrier);
    const contractStage = getContractStage(
      lookupResult.ported,
      lookupResult.portedDate,
      carrierClass
    );

    // Add contract stage insights to reasons
    reasons.push(...contractStage.insights);

    // Override for premium opportunities
    if (opportunities.airDialPOTSReplacement || hotSIP) {
      if (priority !== "HOT") {
        priority = "HOT";
        reasons.push("Premium opportunity: AirDial/POTS replacement or high-confidence SIP prospect");
      }
    }

    return new Response(
      JSON.stringify({
        result: {
          ...lookupForAssessment,
          classification: carrierClass,
          contractStage: contractStage.stage
        },
        assessment: {
          priority,
          reasons,
          opportunities,
          contractStage: contractStage.stage
        },
        metadata: {
          portingSource: lookupResult.source,
          normalizedCarrier: lookupResult.currentCarrier,
          fallbackUsed: usedFallback,
          errors: errors.length > 0 ? errors : undefined,
          timestamp: new Date().toISOString(),
          contractAnalysis: {
            monthsSincePort: contractStage.monthsSincePort,
            insights: contractStage.insights
          },
          // Telnyx status with detailed error info
          telnyxStatus: telnyxResult.raw?.error ? `error: ${telnyxResult.raw.error}` : (telnyxResult.lrn ? "working" : "no_data")
        },
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );

  } catch (error: any) {
    console.error('All lookups failed:', error?.message || error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: 'All lookup providers failed',
        details: error?.message 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});