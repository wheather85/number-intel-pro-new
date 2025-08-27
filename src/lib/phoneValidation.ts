// Phone number validation and formatting utilities
export function formatPhoneNumber(input: string): string {
  // Remove all non-digits
  const digits = input.replace(/\D/g, '');
  
  // Handle US numbers (10 or 11 digits)
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  } else if (digits.length === 11 && digits[0] === '1') {
    return `+1 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  
  return input; // Return original if not valid
}

export function toE164(input: string): string | null {
  const digits = input.replace(/\D/g, '');
  
  if (digits.length === 10) {
    return `+1${digits}`;
  } else if (digits.length === 11 && digits[0] === '1') {
    return `+${digits}`;
  }
  
  return null;
}

export function isValidUSPhone(input: string): boolean {
  const digits = input.replace(/\D/g, '');
  
  if (digits.length === 10) {
    // Check NPA (area code) and NXX validity
    const npa = parseInt(digits.slice(0, 3));
    const nxx = parseInt(digits.slice(3, 6));
    return npa >= 200 && npa <= 999 && nxx >= 200 && nxx <= 999;
  } else if (digits.length === 11 && digits[0] === '1') {
    const npa = parseInt(digits.slice(1, 4));
    const nxx = parseInt(digits.slice(4, 7));
    return npa >= 200 && npa <= 999 && nxx >= 200 && nxx <= 999;
  }
  
  return false;
}