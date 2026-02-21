/**
 * Validation Utility Functions
 * Common validation helpers for forms and data
 */

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate German phone number format
 * Accepts: +49..., 0049..., 0...
 */
export function isValidGermanPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-()]/g, "");
  const germanPhoneRegex = /^(\+49|0049|0)[1-9]\d{6,13}$/;
  return germanPhoneRegex.test(cleaned);
}

/**
 * Validate German postal code (5 digits)
 */
export function isValidPostalCode(postalCode: string): boolean {
  return /^\d{5}$/.test(postalCode);
}

/**
 * Validate password strength
 * Returns an object with validation details
 */
export interface PasswordValidation {
  isValid: boolean;
  hasMinLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecialChar: boolean;
}

export function validatePassword(password: string, minLength: number = 8): PasswordValidation {
  return {
    isValid:
      password.length >= minLength &&
      /[A-Z]/.test(password) &&
      /[a-z]/.test(password) &&
      /\d/.test(password),
    hasMinLength: password.length >= minLength,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecialChar: /[!@#$%^&*()\-_+=,.?":{}|<>[\]\\;'`~]/.test(password),
  };
}

/**
 * Validate German license plate format
 * Format: 1-3 letters - 1-2 letters - 1-4 digits (optional E/H)
 * e.g., "B-AB-1234", "M-X-1", "HH-AB-1234E"
 */
export function isValidLicensePlate(plate: string): boolean {
  const cleaned = plate.toUpperCase().replace(/\s/g, "");
  const plateRegex = /^[A-ZÄÖÜ]{1,3}-[A-Z]{1,2}-\d{1,4}[EH]?$/;
  return plateRegex.test(cleaned);
}

/**
 * Validate German date format (DD.MM.YYYY)
 */
export function isValidGermanDate(dateStr: string): boolean {
  const dateRegex = /^(0[1-9]|[12]\d|3[01])\.(0[1-9]|1[012])\.(\d{4})$/;
  if (!dateRegex.test(dateStr)) return false;

  const parts = dateStr.split(".").map(Number);
  const day = parts[0];
  const month = parts[1];
  const year = parts[2];
  if (day === undefined || month === undefined || year === undefined) return false;

  const date = new Date(year, month - 1, day);

  return date.getDate() === day && date.getMonth() === month - 1 && date.getFullYear() === year;
}

/**
 * Validate minimum age (for driving school)
 */
export function isMinimumAge(birthDate: Date | string, minAge: number = 16): boolean {
  const birth = typeof birthDate === "string" ? new Date(birthDate) : birthDate;
  const today = new Date();

  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }

  return age >= minAge;
}

/**
 * Validate URL format
 */
export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Check if value is within a number range
 */
export function isInRange(value: number, min: number, max: number): boolean {
  return value >= min && value <= max;
}

/**
 * Validate required field
 */
export function isRequired(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

/**
 * Validate max length
 */
export function isMaxLength(value: string, max: number): boolean {
  return value.length <= max;
}

/**
 * Validate min length
 */
export function isMinLength(value: string, min: number): boolean {
  return value.length >= min;
}

/**
 * Validate German IBAN format
 */
export function isValidIBAN(iban: string): boolean {
  const cleaned = iban.replace(/\s/g, "").toUpperCase();
  // German IBAN: DE + 2 check digits + 8 bank code + 10 account number = 22 chars
  const ibanRegex = /^DE\d{20}$/;
  return ibanRegex.test(cleaned);
}

/**
 * Sanitize string input (basic XSS prevention)
 */
export function sanitizeInput(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Sanitize and validate mileage input
 * Ensures only numeric values are accepted
 */
export function sanitizeMileage(input: string): string {
  // Remove any non-numeric characters
  return input.replace(/[^0-9]/g, "");
}

/**
 * Validate mileage value is within reasonable range
 */
export function isValidMileage(mileage: string): boolean {
  const value = parseInt(mileage, 10);
  // Mileage should be positive and less than 1 million km
  return !isNaN(value) && value >= 0 && value < 1000000;
}

/**
 * Sanitize text input for remarks/notes
 * Removes potentially dangerous characters while allowing normal text
 */
export function sanitizeTextInput(input: string): string {
  // Remove null bytes and control characters except newlines (\x0A) and tabs (\x09)
  // eslint-disable-next-line no-control-regex
  return input.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "").trim();
}

/**
 * Validate SVG path data
 * Ensures path contains only valid SVG path commands
 */
export function isValidSvgPath(path: string): boolean {
  if (!path || typeof path !== "string") return false;

  // SVG path commands: M, L, H, V, C, S, Q, T, A, Z (uppercase = absolute, lowercase = relative)
  // Followed by numbers (including decimals and negatives) and whitespace
  const validPathRegex = /^[MLHVCSQTAZmlhvcsqtaz0-9.,\s-]+$/;
  return validPathRegex.test(path);
}

/**
 * Sanitize SVG path data
 * Removes any characters that aren't valid SVG path commands
 */
export function sanitizeSvgPath(path: string): string {
  if (!path || typeof path !== "string") return "";

  // Only keep valid SVG path characters
  return path.replace(/[^MLHVCSQTAZmlhvcsqtaz0-9.,\s-]/g, "");
}
