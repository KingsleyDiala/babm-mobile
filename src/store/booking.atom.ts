/**
 * Booking Wizard State Atoms
 * Jotai atoms for managing the booking flow
 */

import { atom } from "jotai";
import type { LessonType } from "@/types";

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

// Selected slot data
export interface SelectedSlot {
  id: string;
  date: string; // ISO date string
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMins: number;
}

// Booking wizard state
export interface BookingState {
  step: BookingStep;
  lessonType: LessonType | null;
  instructor: SelectedInstructor | null;
  slot: SelectedSlot | null;
  pickupLocation: string;
  notes: string;
  price: number | null;
}

// Initial booking state
const initialBookingState: BookingState = {
  step: "lesson-type",
  lessonType: null,
  instructor: null,
  slot: null,
  pickupLocation: "",
  notes: "",
  price: null,
};

// Core booking state atom
export const bookingStateAtom = atom<BookingState>(initialBookingState);

// Derived atoms
export const bookingStepAtom = atom((get) => get(bookingStateAtom).step);
export const selectedLessonTypeAtom = atom((get) => get(bookingStateAtom).lessonType);
export const selectedInstructorAtom = atom((get) => get(bookingStateAtom).instructor);
export const selectedSlotAtom = atom((get) => get(bookingStateAtom).slot);

// Check if booking is complete
export const isBookingCompleteAtom = atom((get) => {
  const state = get(bookingStateAtom);
  return state.lessonType !== null && state.instructor !== null && state.slot !== null;
});

// Action atoms
export const setBookingStepAtom = atom(null, (get, set, step: BookingStep) => {
  const currentState = get(bookingStateAtom);
  set(bookingStateAtom, { ...currentState, step });
});

export const setLessonTypeAtom = atom(null, (get, set, lessonType: LessonType) => {
  const currentState = get(bookingStateAtom);
  set(bookingStateAtom, {
    ...currentState,
    lessonType,
    step: "instructor",
  });
});

export const setInstructorAtom = atom(null, (get, set, instructor: SelectedInstructor) => {
  const currentState = get(bookingStateAtom);
  set(bookingStateAtom, {
    ...currentState,
    instructor,
    step: "datetime",
  });
});

export const setSlotAtom = atom(null, (get, set, slot: SelectedSlot) => {
  const currentState = get(bookingStateAtom);
  set(bookingStateAtom, {
    ...currentState,
    slot,
    step: "confirm",
  });
});

export const setBookingDetailsAtom = atom(
  null,
  (get, set, details: { pickupLocation?: string; notes?: string; price?: number }) => {
    const currentState = get(bookingStateAtom);
    set(bookingStateAtom, {
      ...currentState,
      ...details,
    });
  }
);

export const resetBookingAtom = atom(null, (_, set) => {
  set(bookingStateAtom, initialBookingState);
});

// Pre-fill booking from past lesson (for "Book Again" feature)
export const prefillBookingAtom = atom(
  null,
  (
    _,
    set,
    data: {
      lessonType: LessonType;
      instructor: SelectedInstructor;
      pickupLocation?: string;
    }
  ) => {
    set(bookingStateAtom, {
      ...initialBookingState,
      lessonType: data.lessonType,
      instructor: data.instructor,
      pickupLocation: data.pickupLocation || "",
      step: "datetime",
    });
  }
);
