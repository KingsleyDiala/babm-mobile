/**
 * Lesson Detail Constants & Helpers
 * Shared constants, color maps, and utility functions
 */

// Lesson type colors
export const LESSON_TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  highway: { bg: "#16A085", text: "#FFFFFF" },
  parking: { bg: "#3498DB", text: "#FFFFFF" },
  first: { bg: "#16A085", text: "#FFFFFF" },
  normal: { bg: "#003D82", text: "#FFFFFF" },
  night: { bg: "#2C3E50", text: "#FFFFFF" },
  city: { bg: "#003D82", text: "#FFFFFF" },
  exam: { bg: "#C0392B", text: "#FFFFFF" },
  basic: { bg: "#8E44AD", text: "#FFFFFF" },
};

// Time slots for reschedule
export const TIME_SLOTS = [
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
];

// Helper to get lesson type label
export function getLessonTypeLabel(type: string, t?: (key: string) => string): string {
  if (t) {
    const key = `instructor.lessons.types.${type.toLowerCase()}`;
    const translated = t(key);
    // If the translation key returns itself (not found), fall back to the map
    if (translated !== key) return translated;
  }
  const typeLabels: Record<string, string> = {
    NORMAL: "Normale Fahrstunde",
    HIGHWAY: "Autobahnfahrt",
    OVERLAND: "Überlandfahrt",
    NIGHT: "Nachtfahrt",
    SPECIAL: "Sonderfahrt",
    EXAM: "Prüfungsvorbereitung",
    FIRST: "Erste Fahrstunde",
    PARKING: "Einparken",
    CITY: "Stadtfahrt",
    BASIC: "Grundfahrübungen",
  };
  return typeLabels[type.toUpperCase()] || type;
}

// Helper to format duration
export function formatDuration(
  minutes: number,
  t?: (key: string, opts?: Record<string, string | number>) => string
): string {
  if (minutes < 60) {
    return t ? t("instructor.lessons.duration.minutes", { count: minutes }) : `${minutes} Min`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (remainingMinutes === 0) {
    return t
      ? t("instructor.lessons.duration.hours", { count: hours })
      : `${hours} ${hours === 1 ? "Stunde" : "Stunden"}`;
  }
  return t
    ? t("instructor.lessons.duration.hoursMinutes", { hours, minutes: remainingMinutes })
    : `${hours},${remainingMinutes} Stunden`;
}
