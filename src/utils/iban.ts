/**
 * IBAN Validation and Formatting Utilities
 * Supports German IBAN format (DE + 20 digits)
 */

/**
 * Remove all non-alphanumeric characters from IBAN
 */
export const cleanIban = (iban: string): string => {
  return iban.replace(/[^A-Z0-9]/gi, "").toUpperCase();
};

/**
 * Format IBAN with spaces for readability (DE89 3704 0044 0532 0130 00)
 */
export const formatIban = (iban: string): string => {
  const cleaned = cleanIban(iban);
  return cleaned.replace(/(.{4})/g, "$1 ").trim();
};

/**
 * Get IBAN without spaces (for API submission)
 */
export const unformatIban = (iban: string): string => {
  return cleanIban(iban);
};

/**
 * Validate IBAN using MOD 97-10 algorithm (ISO 13616)
 * Returns true if IBAN is valid
 */
export const validateIban = (iban: string): boolean => {
  const cleaned = cleanIban(iban);

  // Must be at least 15 characters (shortest IBAN) and max 34
  if (cleaned.length < 15 || cleaned.length > 34) {
    return false;
  }

  // Must start with 2 letters (country code)
  if (!/^[A-Z]{2}/.test(cleaned)) {
    return false;
  }

  // Check digits must be 2 digits
  if (!/^[A-Z]{2}[0-9]{2}/.test(cleaned)) {
    return false;
  }

  // MOD 97-10 validation
  // Move first 4 characters to end
  const rearranged = cleaned.slice(4) + cleaned.slice(0, 4);

  // Convert letters to numbers (A=10, B=11, ..., Z=35)
  let numericString = "";
  for (const char of rearranged) {
    if (/[A-Z]/.test(char)) {
      numericString += (char.charCodeAt(0) - 55).toString();
    } else {
      numericString += char;
    }
  }

  // Calculate MOD 97 using big number arithmetic (split into chunks)
  let remainder = 0;
  for (let i = 0; i < numericString.length; i += 7) {
    const chunk = remainder.toString() + numericString.slice(i, i + 7);
    remainder = parseInt(chunk, 10) % 97;
  }

  return remainder === 1;
};

/**
 * Check if IBAN is a German IBAN (starts with DE)
 */
export const isGermanIban = (iban: string): boolean => {
  const cleaned = cleanIban(iban);
  return cleaned.startsWith("DE") && cleaned.length === 22;
};

/**
 * Get country code from IBAN
 */
export const getIbanCountryCode = (iban: string): string => {
  const cleaned = cleanIban(iban);
  return cleaned.slice(0, 2);
};

/**
 * Get bank code (BLZ) from German IBAN
 * German IBAN format: DE[check digits][8-digit BLZ][10-digit account]
 */
export const getBankCodeFromGermanIban = (iban: string): string | null => {
  const cleaned = cleanIban(iban);
  if (!isGermanIban(cleaned)) return null;
  return cleaned.slice(4, 12);
};

/**
 * Mask IBAN for display (show first 4 and last 4 characters)
 * Example: DE89 **** **** **** **** 00
 */
export const maskIban = (iban: string): string => {
  const cleaned = cleanIban(iban);
  if (cleaned.length < 8) return cleaned;

  const first4 = cleaned.slice(0, 4);
  const last4 = cleaned.slice(-4);
  const middleLength = cleaned.length - 8;
  const masked = "*".repeat(middleLength);

  // Format with spaces
  return formatIban(first4 + masked + last4);
};

/**
 * Validation result with error message
 */
export interface IbanValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Validate IBAN with detailed error messages
 */
export const validateIbanWithMessage = (
  iban: string,
  t: (key: string) => string
): IbanValidationResult => {
  const cleaned = cleanIban(iban);

  if (!cleaned) {
    return { isValid: false, error: t("payments.sepa.ibanRequired") };
  }

  if (cleaned.length < 15) {
    return { isValid: false, error: t("payments.sepa.ibanTooShort") };
  }

  if (cleaned.length > 34) {
    return { isValid: false, error: t("payments.sepa.ibanTooLong") };
  }

  if (!/^[A-Z]{2}/.test(cleaned)) {
    return { isValid: false, error: t("payments.sepa.ibanInvalidCountry") };
  }

  if (!validateIban(cleaned)) {
    return { isValid: false, error: t("payments.sepa.ibanInvalid") };
  }

  return { isValid: true };
};
