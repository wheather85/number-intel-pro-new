import { LookupResult } from '../types/lookup';

// Mock data to demonstrate the application functionality
export const getMockLookupData = (phoneNumber: string): LookupResult => {
  const mockScenarios: Record<string, LookupResult> = {
    // HOT AirDial candidate - CenturyLink landline
    '+16125551234': {
      inputE164: '+16125551234',
      currentCarrier: 'CenturyLink',
      previousCarrier: 'CenturyLink',
      lineType: 'landline',
      lrn: '6125551000',
      rateCenter: 'MINNEAPOLIS',
      cityState: 'Minneapolis, MN',
      ported: false,
      raw: { provider: 'Data24-7', confidence: 'high' }
    },
    
    // WARM SIP opportunity - Level 3 fixed VoIP
    '+13125559876': {
      inputE164: '+13125559876',
      currentCarrier: 'Level 3 Communications',
      previousCarrier: 'AT&T',
      lineType: 'fixed_voip',
      lrn: '3125551000',
      rateCenter: 'CHICAGO',
      cityState: 'Chicago, IL',
      ported: true,
      raw: { provider: 'Data24-7', confidence: 'high' }
    },
    
    // LOW priority - RingCentral hosted
    '+14155554321': {
      inputE164: '+14155554321',
      currentCarrier: 'RingCentral',
      previousCarrier: 'Pacific Bell',
      lineType: 'voip',
      lrn: '4155551000',
      rateCenter: 'SAN FRANCISCO',
      cityState: 'San Francisco, CA',
      ported: true,
      raw: { provider: 'Data24-7', confidence: 'medium' }
    },
    
    // Wireless - typically low priority
    '+17135557890': {
      inputE164: '+17135557890',
      currentCarrier: 'T-Mobile',
      previousCarrier: 'T-Mobile',
      lineType: 'wireless',
      lrn: '7135557890',
      rateCenter: 'HOUSTON',
      cityState: 'Houston, TX',
      ported: false,
      raw: { provider: 'Data24-7', confidence: 'high' }
    }
  };
  
  // Return specific mock data if available, otherwise generate generic
  if (mockScenarios[phoneNumber]) {
    return mockScenarios[phoneNumber];
  }
  
  // Generic mock for any other number
  const areaCode = phoneNumber.slice(2, 5);
  return {
    inputE164: phoneNumber,
    currentCarrier: 'Frontier Communications',
    previousCarrier: 'Frontier Communications',
    lineType: 'landline',
    lrn: `${areaCode}5551000`,
    rateCenter: 'ANYTOWN',
    cityState: 'Anytown, State',
    ported: false,
    raw: { provider: 'Data24-7', confidence: 'medium' }
  };
};