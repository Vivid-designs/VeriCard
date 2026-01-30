/**
 * Luhn Algorithm Validation
 * 
 * Validates credit/debit card numbers using the Luhn algorithm (MOD 10).
 * This is a checksum formula used to validate card numbers without network calls.
 * 
 * All processing happens client-side - no card data is sent over the network.
 */

/**
 * Validates a card number using the Luhn algorithm
 * @param cardNumber - The card number to validate (can include spaces/dashes)
 * @returns true if the card number passes the Luhn check
 */
export function validateLuhn(cardNumber: string): boolean {
  // Remove all non-digit characters
  const cleanNumber = cardNumber.replace(/\D/g, '');
  
  // Card number must be at least 8 digits (some very old cards) and at most 19 digits
  if (cleanNumber.length < 8 || cleanNumber.length > 19) {
    return false;
  }

  let sum = 0;
  let isEven = false;

  // Loop through digits from right to left
  for (let i = cleanNumber.length - 1; i >= 0; i--) {
    let digit = parseInt(cleanNumber[i], 10);

    if (isEven) {
      digit *= 2;
      // If doubling results in a number > 9, subtract 9 (equivalent to adding digits)
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    isEven = !isEven;
  }

  // Valid if sum is divisible by 10
  return sum % 10 === 0;
}

/**
 * Formats a card number with spaces for display
 * @param cardNumber - The raw card number
 * @param networkId - Optional network ID for specific formatting (e.g., Amex uses 4-6-5)
 * @returns Formatted card number with spaces
 */
export function formatCardNumber(cardNumber: string, networkId?: string): string {
  const cleanNumber = cardNumber.replace(/\D/g, '');
  
  // American Express uses 4-6-5 format
  if (networkId === 'amex') {
    const parts = [
      cleanNumber.slice(0, 4),
      cleanNumber.slice(4, 10),
      cleanNumber.slice(10, 15),
    ].filter(Boolean);
    return parts.join(' ');
  }
  
  // Default: groups of 4
  return cleanNumber.replace(/(.{4})/g, '$1 ').trim();
}

/**
 * Masks a card number for display (shows first 6 and last 4 digits)
 * @param cardNumber - The card number to mask
 * @returns Masked card number (e.g., "4111 11** **** 1111")
 */
export function maskCardNumber(cardNumber: string): string {
  const cleanNumber = cardNumber.replace(/\D/g, '');
  
  if (cleanNumber.length < 10) {
    return cleanNumber;
  }
  
  const first6 = cleanNumber.slice(0, 6);
  const last4 = cleanNumber.slice(-4);
  const maskedMiddle = '*'.repeat(cleanNumber.length - 10);
  
  return formatCardNumber(first6 + maskedMiddle + last4);
}
