/**
 * Card Network Detection Module
 * 
 * Detects payment networks from card numbers using BIN (Bank Identification Number) patterns.
 * All processing happens client-side - no card data is sent over the network.
 * 
 * South Africa Compatibility:
 * - Visa & MasterCard: Universally accepted
 * - American Express: Limited (~60% of merchants)
 * - Diners Club: Legacy support, declining
 * - UnionPay: Growing (tourist areas)
 * - Discover: Rarely accepted
 * - JCB: Minimal acceptance
 * - Maestro: Being phased out
 */

import { CardNetwork, CardNetworkInfo, SASupportLevel } from '@/Types/cardNetwork';

export const CARD_NETWORKS: Record<string, CardNetwork> = {
  visa: {
    id: 'visa',
    name: 'Visa',
    patterns: [/^4/],
    lengths: [13, 16, 19],
    cvvLength: 3,
    saSupport: 'excellent',
    saMessage: 'Visa is universally accepted across South Africa. You can use this card at virtually any merchant that accepts card payments.',
  },
  mastercard: {
    id: 'mastercard',
    name: 'MasterCard',
    patterns: [
      /^5[1-5]/,           // Traditional MC range: 51-55
      /^2(?:2[2-9][1-9]|2[3-9]|[3-6]|7[0-1]|720)/, // New MC range: 2221-2720
    ],
    lengths: [16],
    cvvLength: 3,
    saSupport: 'excellent',
    saMessage: 'MasterCard is universally accepted across South Africa. You can use this card at virtually any merchant that accepts card payments.',
  },
  amex: {
    id: 'amex',
    name: 'American Express',
    patterns: [/^3[47]/],
    lengths: [15],
    cvvLength: 4,
    saSupport: 'limited',
    saMessage: 'American Express is accepted at approximately 60% of merchants in South Africa. We recommend carrying a backup Visa or MasterCard for wider acceptance.',
  },
  discover: {
    id: 'discover',
    name: 'Discover',
    patterns: [
      /^6011/,             // 6011
      /^64[4-9]/,          // 644-649
      /^65/,               // 65
      /^622(?:12[6-9]|1[3-9]\d|[2-8]\d{2}|9[01]\d|92[0-5])/, // 622126-622925 (China UnionPay co-branded)
    ],
    lengths: [16, 17, 18, 19],
    cvvLength: 3,
    saSupport: 'poor',
    saMessage: 'Discover has very limited acceptance in South Africa. This card is not recommended for use in SA. Please bring a Visa or MasterCard instead.',
  },
  dinersclub: {
    id: 'dinersclub',
    name: 'Diners Club',
    patterns: [
      /^30[0-5]/,          // 300-305
      /^3095/,             // 3095
      /^3[689]/,           // 36, 38, 39
    ],
    lengths: [14, 16, 19],
    cvvLength: 3,
    saSupport: 'limited',
    saMessage: 'Diners Club has declining acceptance in South Africa. While some merchants still accept it, we recommend carrying a backup Visa or MasterCard.',
  },
  jcb: {
    id: 'jcb',
    name: 'JCB',
    patterns: [/^35(?:2[89]|[3-8]\d)/], // 3528-3589
    lengths: [16, 17, 18, 19],
    cvvLength: 3,
    saSupport: 'very_limited',
    saMessage: 'JCB has minimal acceptance in South Africa. This card is not recommended as your primary payment method. Please bring a Visa or MasterCard.',
  },
  unionpay: {
    id: 'unionpay',
    name: 'UnionPay',
    patterns: [
      /^62/,               // Primary UnionPay range
      /^81/,               // New UnionPay range
    ],
    lengths: [16, 17, 18, 19],
    cvvLength: 3,
    saSupport: 'growing',
    saMessage: 'UnionPay acceptance is growing in South Africa, especially in tourist areas and major retail chains. Consider carrying a backup Visa or MasterCard for smaller merchants.',
  },
  maestro: {
    id: 'maestro',
    name: 'Maestro',
    patterns: [
      /^5018/,
      /^5020/,
      /^5038/,
      /^5893/,
      /^6304/,
      /^6759/,
      /^676[1-3]/,
    ],
    lengths: [12, 13, 14, 15, 16, 17, 18, 19],
    cvvLength: 3,
    saSupport: 'limited',
    saMessage: 'Maestro is being phased out globally and has limited acceptance in South Africa. Consider upgrading to a MasterCard debit card for better compatibility.',
  },
};

/**
 * Detects the card network from a card number
 * @param cardNumber - The card number (can include spaces/dashes)
 * @returns CardNetworkInfo or null if not detected
 */
export function detectCardNetwork(cardNumber: string): CardNetworkInfo | null {
  const cleanNumber = cardNumber.replace(/\D/g, '');
  
  // Need at least 4 digits to detect network
  if (cleanNumber.length < 4) {
    return null;
  }

  // Check each network's patterns
  for (const network of Object.values(CARD_NETWORKS)) {
    for (const pattern of network.patterns) {
      if (pattern.test(cleanNumber)) {
        return {
          id: network.id,
          name: network.name,
          saSupport: network.saSupport,
          saMessage: network.saMessage,
          willWorkInSA: ['excellent', 'growing'].includes(network.saSupport),
        };
      }
    }
  }

  // Unknown network
  return {
    id: 'unknown',
    name: 'Unknown Network',
    saSupport: 'not_supported',
    saMessage: 'This card network could not be identified. Please contact your bank to verify if your card will work in South Africa, or use a Visa or MasterCard for guaranteed acceptance.',
    willWorkInSA: false,
  };
}

/**
 * Gets the support level badge color for UI display
 */
export function getSupportBadgeColor(support: SASupportLevel): { bg: string; text: string; border: string } {
  switch (support) {
    case 'excellent':
      return { bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-300' };
    case 'growing':
      return { bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-300' };
    case 'limited':
      return { bg: 'bg-yellow-100', text: 'text-yellow-800', border: 'border-yellow-300' };
    case 'poor':
    case 'very_limited':
      return { bg: 'bg-orange-100', text: 'text-orange-800', border: 'border-orange-300' };
    case 'not_supported':
    default:
      return { bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-300' };
  }
}

/**
 * Gets a human-readable support level label
 */
export function getSupportLevelLabel(support: SASupportLevel): string {
  switch (support) {
    case 'excellent':
      return 'Excellent Support';
    case 'growing':
      return 'Growing Support';
    case 'limited':
      return 'Limited Support';
    case 'poor':
      return 'Poor Support';
    case 'very_limited':
      return 'Very Limited Support';
    case 'not_supported':
      return 'Not Supported';
    default:
      return 'Unknown';
  }
}
