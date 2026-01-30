'use client';

import { useState, useCallback } from 'react';
import { detectCardNetwork, getSupportBadgeColor, getSupportLevelLabel } from '@/lib/cardNetworks';
import { validateLuhn, formatCardNumber } from '@/lib/luhn';
import type { CardNetworkInfo } from '@/Types/cardNetwork';

/**
 * Card Verification Component
 * 
 * Detects payment networks from card numbers and shows South Africa compatibility.
 * All processing happens client-side - no card data is sent over the network.
 */
export default function VerifyCard() {
  const [cardNumber, setCardNumber] = useState('');
  const [networkInfo, setNetworkInfo] = useState<CardNetworkInfo | null>(null);
  const [isLuhnValid, setIsLuhnValid] = useState<boolean | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [showResult, setShowResult] = useState(false);

  const handleCardNumberChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/\D/g, '').slice(0, 19);
    const detected = detectCardNetwork(rawValue);
    
    // Format based on detected network
    const formatted = formatCardNumber(rawValue, detected?.id);
    setCardNumber(formatted);
    
    // Update network detection (needs at least 4 digits)
    if (rawValue.length >= 4) {
      setNetworkInfo(detected);
    } else {
      setNetworkInfo(null);
    }

    // Update Luhn validation (needs at least 8 digits for meaningful check)
    if (rawValue.length >= 8) {
      setIsLuhnValid(validateLuhn(rawValue));
    } else {
      setIsLuhnValid(null);
    }

    // Reset result view when card changes
    setShowResult(false);
  }, []);

  const handleVerify = useCallback(() => {
    if (networkInfo && acknowledged) {
      setShowResult(true);
    }
  }, [networkInfo, acknowledged]);

  const handleReset = useCallback(() => {
    setCardNumber('');
    setNetworkInfo(null);
    setIsLuhnValid(null);
    setAcknowledged(false);
    setShowResult(false);
  }, []);

  const canVerify = cardNumber.replace(/\s/g, '').length >= 6 && acknowledged;
  const badgeColors = networkInfo ? getSupportBadgeColor(networkInfo.saSupport) : null;
  
  return (
    <div className="relative bg-gradient-to-br from-blue-50 to-white pt-32 pb-20 overflow-hidden">
      <h1 id="verify" className="text-3xl font-bold text-center mb-2">
        Verify Your Card
      </h1>
      <p className="text-center text-gray-600 mb-8 max-w-md mx-auto">
        Check if your bank card will work in South Africa. Your card details never leave this device.
      </p>

      <div className="max-w-md mx-auto p-6 bg-white rounded-lg shadow-md space-y-6">
        {!showResult ? (
          <>
            {/* Card Number Input */}
            <div>
              <label htmlFor="cardNumber" className="block text-sm font-medium text-gray-700">
                Card Number
              </label>
              <div className="relative mt-1">
                <input
                  id="cardNumber"
                  type="text"
                  inputMode="numeric"
                  autoComplete="cc-number"
                  value={cardNumber}
                  onChange={handleCardNumberChange}
                  placeholder="Enter your card number"
                  className="block w-full px-3 py-3 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-lg tracking-wider"
                  aria-describedby="cardNumber-help"
                />
                {networkInfo && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <span className="text-sm font-medium text-gray-600">
                      {networkInfo.name}
                    </span>
                  </div>
                )}
              </div>
              <p id="cardNumber-help" className="mt-1 text-xs text-gray-500">
                Enter at least 6 digits to detect your card network
              </p>
            </div>

            {/* Real-time Network Detection Preview */}
            {networkInfo && (
              <div className={`p-4 rounded-lg border ${badgeColors?.border} ${badgeColors?.bg}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-gray-900">{networkInfo.name}</span>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${badgeColors?.bg} ${badgeColors?.text} border ${badgeColors?.border}`}>
                    {getSupportLevelLabel(networkInfo.saSupport)}
                  </span>
                </div>
                
                {/* Luhn Validation Status */}
                {isLuhnValid !== null && (
                  <div className="flex items-center gap-2 text-sm mb-2">
                    {isLuhnValid ? (
                      <>
                        <svg className="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        <span className="text-green-700">Valid card number format</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                        </svg>
                        <span className="text-red-700">Invalid card number</span>
                      </>
                    )}
                  </div>
                )}

                {/* SA Compatibility Indicator */}
                <div className="flex items-center gap-2">
                  {networkInfo.willWorkInSA ? (
                    <svg className="w-5 h-5 text-green-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5 text-orange-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  )}
                  <span className={`text-sm ${networkInfo.willWorkInSA ? 'text-green-700' : 'text-orange-700'}`}>
                    {networkInfo.willWorkInSA 
                      ? 'This card will work in South Africa' 
                      : 'Limited acceptance in South Africa'}
                  </span>
                </div>
              </div>
            )}

            {/* Privacy Acknowledgement */}
            <div className="flex items-start gap-3">
              <input
                id="acknowledged"
                type="checkbox"
                checked={acknowledged}
                onChange={(e) => setAcknowledged(e.target.checked)}
                className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label htmlFor="acknowledged" className="text-sm text-gray-700">
                I understand my card details never leave this device. All verification is performed locally in my browser.
              </label>
            </div>

            {/* Trust Signals */}
            <div className="flex justify-center gap-6 py-2">
              <span className="text-xs text-gray-500 flex items-center gap-1">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                100% Client-Side
              </span>
              <span className="text-xs text-gray-500 flex items-center gap-1">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                No Data Transmission
              </span>
            </div>

            {/* Verify Button */}
            <button
              type="button"
              onClick={handleVerify}
              disabled={!canVerify}
              className="w-full py-3 px-4 bg-blue-600 text-white font-bold text-lg rounded-md shadow hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Check SA Compatibility
            </button>
          </>
        ) : (
          /* Results View */
          <div className="space-y-6">
            <div className={`p-6 rounded-lg border-2 ${badgeColors?.border} ${badgeColors?.bg}`}>
              {/* Network Name & Badge */}
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-gray-900">{networkInfo?.name}</h2>
                <span className={`px-3 py-1 text-sm font-semibold rounded-full ${badgeColors?.bg} ${badgeColors?.text} border ${badgeColors?.border}`}>
                  {networkInfo && getSupportLevelLabel(networkInfo.saSupport)}
                </span>
              </div>

              {/* Main Result Icon */}
              <div className="flex justify-center my-6">
                {networkInfo?.willWorkInSA ? (
                  <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center">
                    <svg className="w-12 h-12 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                ) : (
                  <div className="w-20 h-20 rounded-full bg-orange-100 flex items-center justify-center">
                    <svg className="w-12 h-12 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                )}
              </div>

              {/* Result Message */}
              <h3 className={`text-xl font-semibold text-center mb-2 ${networkInfo?.willWorkInSA ? 'text-green-800' : 'text-orange-800'}`}>
                {networkInfo?.willWorkInSA 
                  ? 'Your card will work in South Africa!' 
                  : 'Limited acceptance in South Africa'}
              </h3>

              {/* Luhn Status */}
              {isLuhnValid !== null && (
                <p className={`text-center text-sm mb-4 ${isLuhnValid ? 'text-green-700' : 'text-red-600'}`}>
                  {isLuhnValid ? '✓ Valid card number format' : '✗ Card number appears to be invalid'}
                </p>
              )}

              {/* Detailed Message */}
              <p className="text-gray-700 text-center leading-relaxed">
                {networkInfo?.saMessage}
              </p>
            </div>

            {/* Recommendations for limited support */}
            {networkInfo && !networkInfo.willWorkInSA && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-semibold text-blue-900 mb-2">💡 Recommendation</h4>
                <p className="text-blue-800 text-sm">
                  For the best experience in South Africa, we recommend obtaining a Visa or MasterCard as your primary payment method. These networks are accepted at virtually all merchants.
                </p>
              </div>
            )}

            {/* Check Another Card Button */}
            <button
              type="button"
              onClick={handleReset}
              className="w-full py-3 px-4 bg-gray-100 text-gray-700 font-semibold text-lg rounded-md shadow hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2 transition-colors"
            >
              Check Another Card
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
