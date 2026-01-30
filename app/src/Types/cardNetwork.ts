/**
 * Card Network Types
 * Used for client-side card network detection and SA compatibility checking
 */

export type SASupportLevel = 
  | 'excellent'      // Universally accepted (Visa, MasterCard)
  | 'limited'        // Accepted at many merchants but not all (Amex, Diners)
  | 'growing'        // Expanding acceptance (UnionPay)
  | 'poor'           // Rarely accepted (Discover)
  | 'very_limited'   // Minimal acceptance (JCB)
  | 'not_supported'; // Not accepted in SA

export interface CardNetwork {
  id: string;
  name: string;
  patterns: RegExp[];
  lengths: number[];
  cvvLength: number;
  saSupport: SASupportLevel;
  saMessage: string;
}

export interface CardNetworkInfo {
  id: string;
  name: string;
  saSupport: SASupportLevel;
  saMessage: string;
  willWorkInSA: boolean;
  isLuhnValid?: boolean;
}

export interface CardValidationResult {
  network: CardNetworkInfo | null;
  isValid: boolean;
  error?: string;
}
