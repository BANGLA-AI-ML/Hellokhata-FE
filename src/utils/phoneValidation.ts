/**
 * Bangladeshi 11-digit mobile phone validation utilities.
 * Valid local numbers follow the format `01[3-9]XXXXXXXX` (11 digits),
 * optionally prefixed with `+88` or `88`.
 */

const BD_PHONE_LOCAL_REGEX = /^01[3-9]\d{8}$/;

/**
 * Strips whitespace, dashes, parentheses, and an optional `+88` / `88` country prefix,
 * returning the 11-digit local Bangladeshi number (e.g. `01712345678`) when applicable.
 */
export function normalizeBangladeshiPhone(phone: string): string {
  const cleaned = (phone || "").trim().replace(/[\s\-()]/g, "");
  if (cleaned.startsWith("+8801")) {
    return cleaned.slice(3);
  }
  if (cleaned.startsWith("8801")) {
    return cleaned.slice(2);
  }
  return cleaned;
}

/**
 * Returns true if the given phone number is a valid 11-digit Bangladeshi mobile number.
 */
export function isValidBangladeshiPhone(phone: string): boolean {
  const normalized = normalizeBangladeshiPhone(phone);
  return BD_PHONE_LOCAL_REGEX.test(normalized);
}
