# Utility Functions Documentation

This document covers the utility functions available in the BA Fahrschule mobile app.

## Table of Contents

- [Date Utilities](#date-utilities)
- [String Utilities](#string-utilities)
- [Validation Utilities](#validation-utilities)

---

## Date Utilities

Functions for date formatting and manipulation, optimized for German locale.

**Import:**

```tsx
import {
  formatDate,
  formatDateShort,
  formatTime,
  formatTimeRange,
  getRelativeTime,
  isToday,
  isPast,
  isFuture,
  startOfDay,
  endOfDay,
  addDays,
  getDurationMinutes,
  formatDuration,
} from "@/utils";
```

### formatDate

Format a date to German locale string.

```typescript
formatDate(date: Date | string, options?: Intl.DateTimeFormatOptions): string
```

**Examples:**

```tsx
formatDate(new Date()); // "23.12.2025"
formatDate("2025-12-25"); // "25.12.2025"
formatDate(new Date(), { weekday: "long", day: "numeric", month: "long" });
// "Dienstag, 23. Dezember"
```

---

### formatDateShort

Format a date to short format with weekday.

```typescript
formatDateShort(date: Date | string): string
```

**Examples:**

```tsx
formatDateShort(new Date()); // "Di, 23. Dez"
formatDateShort("2025-12-25"); // "Mi, 25. Dez"
```

---

### formatTime

Format time from a date.

```typescript
formatTime(date: Date | string): string
```

**Examples:**

```tsx
formatTime(new Date("2025-12-23T10:30:00")); // "10:30"
formatTime(new Date("2025-12-23T14:00:00")); // "14:00"
```

---

### formatTimeRange

Format a time range between two dates.

```typescript
formatTimeRange(start: Date | string, end: Date | string): string
```

**Examples:**

```tsx
const start = new Date("2025-12-23T10:00:00");
const end = new Date("2025-12-23T11:30:00");
formatTimeRange(start, end); // "10:00 - 11:30"
```

---

### getRelativeTime

Get relative time string (e.g., "in 2 hours", "yesterday").

```typescript
getRelativeTime(date: Date | string, locale?: string): string
```

**Examples:**

```tsx
const tomorrow = addDays(new Date(), 1);
getRelativeTime(tomorrow); // "morgen"
getRelativeTime(tomorrow, "en"); // "tomorrow"

const inTwoHours = new Date(Date.now() + 2 * 60 * 60 * 1000);
getRelativeTime(inTwoHours); // "in 2 Stunden"
```

---

### Date Checks

```typescript
isToday(date: Date | string): boolean
isPast(date: Date | string): boolean
isFuture(date: Date | string): boolean
```

**Examples:**

```tsx
isToday(new Date()); // true
isPast(new Date("2020-01-01")); // true
isFuture(new Date("2030-01-01")); // true
```

---

### Date Manipulation

```typescript
startOfDay(date: Date | string): Date
endOfDay(date: Date | string): Date
addDays(date: Date | string, days: number): Date
```

**Examples:**

```tsx
startOfDay(new Date()); // Today at 00:00:00.000
endOfDay(new Date()); // Today at 23:59:59.999
addDays(new Date(), 7); // One week from now
addDays(new Date(), -1); // Yesterday
```

---

### Duration Helpers

```typescript
getDurationMinutes(start: Date | string, end: Date | string): number
formatDuration(minutes: number): string
```

**Examples:**

```tsx
const start = new Date("2025-12-23T10:00:00");
const end = new Date("2025-12-23T11:30:00");

getDurationMinutes(start, end); // 90
formatDuration(90); // "1h 30min"
formatDuration(45); // "45min"
formatDuration(120); // "2h"
```

---

## String Utilities

Functions for string manipulation and formatting.

**Import:**

```tsx
import {
  getInitials,
  capitalize,
  capitalizeWords,
  truncate,
  formatPhoneNumber,
  formatNameLastFirst,
  formatFullName,
  slugify,
  isEmpty,
  pluralize,
  formatFileSize,
  getFileExtension,
  maskEmail,
  generateId,
} from "@/utils";
```

### getInitials

Get initials from a name.

```typescript
getInitials(name: string, maxLength?: number): string
```

**Examples:**

```tsx
getInitials("Hans Müller"); // "HM"
getInitials("Anna Maria Schmidt"); // "AM"
getInitials("Anna Maria Schmidt", 3); // "AMS"
```

---

### capitalize / capitalizeWords

Capitalize strings.

```typescript
capitalize(str: string): string
capitalizeWords(str: string): string
```

**Examples:**

```tsx
capitalize("hello world"); // "Hello world"
capitalizeWords("hello world"); // "Hello World"
```

---

### truncate

Truncate a string with ellipsis.

```typescript
truncate(str: string, maxLength: number, suffix?: string): string
```

**Examples:**

```tsx
truncate("This is a long text", 10); // "This is..."
truncate("This is a long text", 10, "→"); // "This is a→"
```

---

### formatPhoneNumber

Format phone number to German format.

```typescript
formatPhoneNumber(phone: string): string
```

**Examples:**

```tsx
formatPhoneNumber("+491234567890"); // "+49 123 4567890"
formatPhoneNumber("01234567890"); // "0123 4567890"
```

---

### Name Formatting

```typescript
formatNameLastFirst(firstName: string, lastName: string): string
formatFullName(firstName?: string, lastName?: string): string
```

**Examples:**

```tsx
formatNameLastFirst("Hans", "Müller"); // "Müller, Hans"
formatFullName("Hans", "Müller"); // "Hans Müller"
formatFullName("Hans"); // "Hans"
```

---

### slugify

Create URL-friendly slug from string.

```typescript
slugify(str: string): string
```

**Examples:**

```tsx
slugify("Hans Müller"); // "hans-mueller"
slugify("Führerschein Klasse B"); // "fuehrerschein-klasse-b"
```

---

### isEmpty

Check if string is empty or whitespace.

```typescript
isEmpty(str: string | null | undefined): boolean
```

**Examples:**

```tsx
isEmpty(""); // true
isEmpty("  "); // true
isEmpty(null); // true
isEmpty("hello"); // false
```

---

### File Helpers

```typescript
formatFileSize(bytes: number): string
getFileExtension(filename: string): string
```

**Examples:**

```tsx
formatFileSize(1024); // "1.0 KB"
formatFileSize(1536000); // "1.5 MB"

getFileExtension("document.pdf"); // "pdf"
getFileExtension("image.PNG"); // "png"
```

---

### maskEmail

Mask email for privacy.

```typescript
maskEmail(email: string): string
```

**Examples:**

```tsx
maskEmail("hans.mueller@example.com"); // "h***r@example.com"
```

---

### generateId

Generate random ID string.

```typescript
generateId(length?: number): string
```

**Examples:**

```tsx
generateId(); // "aB3cD4eF" (8 chars)
generateId(12); // "aB3cD4eF5gH6"
```

---

## Validation Utilities

Functions for form and data validation.

**Import:**

```tsx
import {
  isValidEmail,
  isValidGermanPhone,
  isValidPostalCode,
  validatePassword,
  isValidLicensePlate,
  isValidGermanDate,
  isMinimumAge,
  isValidUrl,
  isInRange,
  isRequired,
  isMaxLength,
  isMinLength,
  isValidIBAN,
  sanitizeInput,
} from "@/utils";
```

### isValidEmail

Validate email format.

```typescript
isValidEmail(email: string): boolean
```

**Examples:**

```tsx
isValidEmail("hans@example.com"); // true
isValidEmail("invalid-email"); // false
```

---

### isValidGermanPhone

Validate German phone number format.

```typescript
isValidGermanPhone(phone: string): boolean
```

**Examples:**

```tsx
isValidGermanPhone("+49 123 4567890"); // true
isValidGermanPhone("0123 4567890"); // true
isValidGermanPhone("123456"); // false
```

---

### isValidPostalCode

Validate German postal code (5 digits).

```typescript
isValidPostalCode(postalCode: string): boolean
```

**Examples:**

```tsx
isValidPostalCode("12345"); // true
isValidPostalCode("1234"); // false
```

---

### validatePassword

Comprehensive password validation.

```typescript
interface PasswordValidation {
  isValid: boolean;
  hasMinLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecialChar: boolean;
}

validatePassword(password: string, minLength?: number): PasswordValidation
```

**Examples:**

```tsx
const result = validatePassword("MyPass123");
// {
//   isValid: true,
//   hasMinLength: true,
//   hasUppercase: true,
//   hasLowercase: true,
//   hasNumber: true,
//   hasSpecialChar: false
// }

// Use in form validation
const validation = validatePassword(password);
if (!validation.hasMinLength) {
  setError("Password must be at least 8 characters");
}
```

---

### isValidLicensePlate

Validate German license plate format.

```typescript
isValidLicensePlate(plate: string): boolean
```

**Examples:**

```tsx
isValidLicensePlate("B-AB-1234"); // true
isValidLicensePlate("M-X-1"); // true
isValidLicensePlate("HH-AB-1234E"); // true (electric)
isValidLicensePlate("INVALID"); // false
```

---

### isValidGermanDate

Validate German date format (DD.MM.YYYY).

```typescript
isValidGermanDate(dateStr: string): boolean
```

**Examples:**

```tsx
isValidGermanDate("25.12.2025"); // true
isValidGermanDate("31.02.2025"); // false (invalid date)
isValidGermanDate("2025-12-25"); // false (wrong format)
```

---

### isMinimumAge

Check if birth date meets minimum age requirement.

```typescript
isMinimumAge(birthDate: Date | string, minAge?: number): boolean
```

**Examples:**

```tsx
// Default minimum age is 16 (for driving school)
isMinimumAge("2005-06-15"); // true (if over 16)
isMinimumAge("2015-06-15"); // false (under 16)

// Custom minimum age
isMinimumAge("2007-06-15", 18); // depends on current date
```

---

### Basic Validators

```typescript
isValidUrl(url: string): boolean
isInRange(value: number, min: number, max: number): boolean
isRequired(value: unknown): boolean
isMaxLength(value: string, max: number): boolean
isMinLength(value: string, min: number): boolean
```

**Examples:**

```tsx
isValidUrl("https://example.com"); // true
isInRange(5, 1, 10); // true
isRequired("hello"); // true
isRequired(""); // false
isMaxLength("hello", 10); // true
isMinLength("hello", 3); // true
```

---

### isValidIBAN

Validate German IBAN format.

```typescript
isValidIBAN(iban: string): boolean
```

**Examples:**

```tsx
isValidIBAN("DE89370400440532013000"); // true
isValidIBAN("DE89 3704 0044 0532 0130 00"); // true (with spaces)
isValidIBAN("INVALID"); // false
```

---

### sanitizeInput

Basic XSS prevention for user input.

```typescript
sanitizeInput(input: string): string
```

**Examples:**

```tsx
sanitizeInput("<script>alert('xss')</script>");
// "&lt;script&gt;alert(&#039;xss&#039;)&lt;/script&gt;"
```

---

## Usage in Forms

### Complete Form Validation Example

```tsx
import { isValidEmail, isValidGermanPhone, validatePassword, isRequired } from "@/utils";

function RegistrationForm() {
  const { t } = useTranslation();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};

    // Required fields
    if (!isRequired(firstName)) {
      newErrors.firstName = t("validation.required");
    }

    // Email validation
    if (!isRequired(email)) {
      newErrors.email = t("validation.required");
    } else if (!isValidEmail(email)) {
      newErrors.email = t("validation.email");
    }

    // Phone validation
    if (phone && !isValidGermanPhone(phone)) {
      newErrors.phone = t("validation.phone");
    }

    // Password validation
    const passwordCheck = validatePassword(password);
    if (!passwordCheck.isValid) {
      if (!passwordCheck.hasMinLength) {
        newErrors.password = t("validation.password.minLength");
      } else if (!passwordCheck.hasUppercase || !passwordCheck.hasLowercase) {
        newErrors.password = t("validation.password.case");
      } else if (!passwordCheck.hasNumber) {
        newErrors.password = t("validation.password.number");
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ... rest of form
}
```
