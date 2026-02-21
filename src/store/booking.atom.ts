/**
 * Booking Wizard State Atoms
 * Jotai atoms for managing the booking flow
 */

import { atom } from "jotai";
import type { LessonType, SelectedProduct } from "@/types";

// Booking step
export type BookingStep = "lesson-type" | "instructor" | "datetime" | "confirm" | "success";

// Selected instructor data
export interface SelectedInstructor {
  id: string;
  firstName: string;
  lastName: string;
  profileImage?: string;
  rating?: number;
}

// Individual time slot data
export interface TimeSlot {
  time: string; // HH:mm start time
  endTime: string; // HH:mm end time
  durationMins: number;
}

// Selected slot data (combined from multiple consecutive slots)
export interface SelectedSlot {
  id: string;
  date: string; // ISO date string
  startTime: string; // HH:mm - earliest start time
  endTime: string; // HH:mm - latest end time
  durationMins: number; // Total combined duration
  selectedTimes: string[]; // Array of individual slot start times selected
}

// Booking wizard state
export interface BookingState {
  step: BookingStep;
  product: SelectedProduct | null; // NEW: Selected product from price list (includes product_id)
  lessonType: LessonType | null; // Kept for backwards compatibility / display
  instructor: SelectedInstructor | null;
  slot: SelectedSlot | null;
  pickupLocation: string;
  notes: string;
  price: number | null;
}

// Initial booking state
const initialBookingState: BookingState = {
  step: "lesson-type",
  product: null,
  lessonType: null,
  instructor: null,
  slot: null,
  pickupLocation: "",
  notes: "",
  price: null,
};

// Core booking state atom
export const bookingStateAtom = atom<BookingState>(initialBookingState);

// Derived atoms for accessing individual state properties
export const bookingStepAtom = atom((get) => get(bookingStateAtom).step);
export const selectedProductAtom = atom((get) => get(bookingStateAtom).product);
export const selectedLessonTypeAtom = atom((get) => get(bookingStateAtom).lessonType);
export const selectedInstructorAtom = atom((get) => get(bookingStateAtom).instructor);
export const selectedSlotAtom = atom((get) => get(bookingStateAtom).slot);

// Check if all required booking fields are filled
export const isBookingCompleteAtom = atom((get) => {
  const { product, instructor, slot } = get(bookingStateAtom);
  return product !== null && instructor !== null && slot !== null;
});

// Action atoms for updating booking state
export const setBookingStepAtom = atom(null, (get, set, step: BookingStep) => {
  set(bookingStateAtom, { ...get(bookingStateAtom), step });
});

// Set product (preferred - includes product_id for direct price lookup)
export const setProductAtom = atom(null, (get, set, product: SelectedProduct) => {
  // Map category to LessonType for backwards compatibility
  const categoryToLessonType: Record<string, LessonType> = {
    PRACTICE: "NORMAL",
    SPECIAL_TRIP: "SPECIAL",
    THEORY: "THEORY",
    EXAM: "EXAM",
  };
  const lessonType = categoryToLessonType[product.category] || "NORMAL";

  set(bookingStateAtom, {
    ...get(bookingStateAtom),
    product,
    lessonType,
    step: "instructor",
  });
});

// Legacy: Set lesson type only (deprecated - use setProductAtom instead)
export const setLessonTypeAtom = atom(null, (get, set, lessonType: LessonType) => {
  set(bookingStateAtom, {
    ...get(bookingStateAtom),
    lessonType,
    step: "instructor",
  });
});

export const setInstructorAtom = atom(null, (get, set, instructor: SelectedInstructor) => {
  set(bookingStateAtom, {
    ...get(bookingStateAtom),
    instructor,
    step: "datetime",
  });
});

// Set slot without auto-advancing (for multi-slot selection)
export const setSlotAtom = atom(null, (get, set, slot: SelectedSlot | null) => {
  set(bookingStateAtom, { ...get(bookingStateAtom), slot });
});

// Confirm slot selection and advance to confirm step
export const confirmSlotSelectionAtom = atom(null, (get, set) => {
  const currentState = get(bookingStateAtom);
  if (currentState.slot) {
    set(bookingStateAtom, { ...currentState, step: "confirm" });
  }
});

export const setBookingDetailsAtom = atom(
  null,
  (get, set, details: { pickupLocation?: string; notes?: string; price?: number }) => {
    set(bookingStateAtom, { ...get(bookingStateAtom), ...details });
  }
);

export const resetBookingAtom = atom(null, (_, set) => {
  set(bookingStateAtom, initialBookingState);
});

// Clear just the product selection (for class change in student booking)
export const clearProductAtom = atom(null, (get, set) => {
  set(bookingStateAtom, {
    ...get(bookingStateAtom),
    product: null,
    lessonType: null,
  });
});

// Pre-fill booking from past lesson (for "Book Again" feature)
export const prefillBookingAtom = atom(
  null,
  (
    _,
    set,
    data: {
      product?: SelectedProduct;
      lessonType: LessonType;
      instructor: SelectedInstructor;
      pickupLocation?: string;
    }
  ) => {
    set(bookingStateAtom, {
      ...initialBookingState,
      product: data.product || null,
      lessonType: data.lessonType,
      instructor: data.instructor,
      pickupLocation: data.pickupLocation || "",
      step: "datetime",
    });
  }
);
