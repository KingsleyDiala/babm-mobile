/**
 * String Utility Functions
 * Helpers for string manipulation and formatting
 */

/**
 * Get initials from a name (e.g., "John Doe" -> "JD")
 */
export function getInitials(name: string, maxLength: number = 2): string {
  if (!name) return "";

  return name
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase())
    .slice(0, maxLength)
    .join("");
}

/**
 * Capitalize the first letter of a string
 */
export function capitalize(str: string): string {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

/**
 * Capitalize each word in a string
 */
export function capitalizeWords(str: string): string {
  if (!str) return "";
  return str.split(" ").map(capitalize).join(" ");
}

/**
 * Truncate a string to a maximum length with ellipsis
 */
export function truncate(str: string, maxLength: number, suffix: string = "..."): string {
  if (!str || str.length <= maxLength) return str;
  return str.slice(0, maxLength - suffix.length) + suffix;
}

/**
 * Format a phone number (German format)
 * e.g., "+49 123 4567890" or "0123 4567890"
 */
export function formatPhoneNumber(phone: string): string {
  if (!phone) return "";

  // Remove all non-digit characters except +
  const cleaned = phone.replace(/[^\d+]/g, "");

  // German mobile numbers
  if (cleaned.startsWith("+49")) {
    const number = cleaned.slice(3);
    if (number.length === 10) {
      return `+49 ${number.slice(0, 3)} ${number.slice(3)}`;
    }
  }

  // Local format
  if (cleaned.startsWith("0")) {
    const areaCode = cleaned.slice(0, 4);
    const number = cleaned.slice(4);
    return `${areaCode} ${number}`;
  }

  return phone;
}

/**
 * Format a name as "Last, First"
 */
export function formatNameLastFirst(firstName: string, lastName: string): string {
  if (!lastName && !firstName) return "";
  if (!lastName) return firstName;
  if (!firstName) return lastName;
  return `${lastName}, ${firstName}`;
}

/**
 * Format a full name
 */
export function formatFullName(firstName?: string, lastName?: string): string {
  return [firstName, lastName].filter(Boolean).join(" ");
}

/**
 * Create a slug from a string
 */
export function slugify(str: string): string {
  return str
    .toLowerCase()
    .replace(/[äöüß]/g, (match) => {
      const replacements: Record<string, string> = {
        ä: "ae",
        ö: "oe",
        ü: "ue",
        ß: "ss",
      };
      return replacements[match] || match;
    })
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/**
 * Check if a string is empty or only whitespace
 */
export function isEmpty(str: string | null | undefined): boolean {
  return !str || str.trim().length === 0;
}

/**
 * Pluralize a word based on count (simple version)
 * For complex German pluralization, use i18n with count
 */
export function pluralize(count: number, singular: string, plural: string): string {
  return count === 1 ? singular : plural;
}

/**
 * Format a file size in bytes to human-readable format
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";

  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const size = bytes / Math.pow(1024, i);

  return `${size.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

/**
 * Extract file extension from filename
 */
export function getFileExtension(filename: string): string {
  const parts = filename.split(".");
  return parts.length > 1 ? parts.pop()?.toLowerCase() || "" : "";
}

/**
 * Mask sensitive data (e.g., email, phone)
 */
export function maskEmail(email: string): string {
  const parts = email.split("@");
  const local = parts[0];
  const domain = parts[1];
  if (!local || !domain) return email;

  const maskedLocal =
    local.length > 2 ? local.charAt(0) + "***" + local.charAt(local.length - 1) : "***";

  return `${maskedLocal}@${domain}`;
}

/**
 * Generate a random ID
 */
export function generateId(length: number = 8): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Format an address from components
 * @param address - Street address
 * @param city - City name
 * @param postcode - Postal code
 * @param fallback - Fallback value if all components are empty
 * @returns Formatted address string
 */
export function formatAddress(
  address?: string | null,
  city?: string | null,
  postcode?: string | null,
  fallback: string = "-"
): string {
  if (!address) return fallback;

  const parts = [address];
  if (city) parts.push(city);
  if (postcode) parts.push(postcode);

  return parts.join(", ");
}

/**
 * Strip HTML tags from a string and convert to plain text
 * Handles common HTML elements and entities
 * @param html - HTML string or plain text
 * @returns Plain text with HTML removed
 */
export function stripHtml(html: string | null | undefined): string {
  if (!html) return "";

  return (
    html
      // Replace line breaks and paragraphs with newlines
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n\n")
      .replace(/<\/div>/gi, "\n")
      .replace(/<\/li>/gi, "\n")
      // Remove all remaining HTML tags
      .replace(/<[^>]*>/g, "")
      // Decode common HTML entities
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&ouml;/g, "ö")
      .replace(/&auml;/g, "ä")
      .replace(/&uuml;/g, "ü")
      .replace(/&Ouml;/g, "Ö")
      .replace(/&Auml;/g, "Ä")
      .replace(/&Uuml;/g, "Ü")
      .replace(/&szlig;/g, "ß")
      // Clean up extra whitespace
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  );
}

/**
 * Check if a string contains HTML tags
 * @param str - String to check
 * @returns True if string contains HTML
 */
export function containsHtml(str: string | null | undefined): boolean {
  if (!str) return false;
  return /<[^>]*>/.test(str);
}
