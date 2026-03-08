/**
 * Instructor TypeScript types for mobile app
 * Based on backend DrivingInstructor model and API responses
 */

// ============================================
// ENUMS
// ============================================

/**
 * Days of the week for availability
 */
export enum Day {
  MONDAY = "MONDAY",
  TUESDAY = "TUESDAY",
  WEDNESDAY = "WEDNESDAY",
  THURSDAY = "THURSDAY",
  FRIDAY = "FRIDAY",
  SATURDAY = "SATURDAY",
  SUNDAY = "SUNDAY",
}

/**
 * Instructor status
 */
export type InstructorStatus = "ACTIVE" | "ARCHIVED";

/**
 * Vehicle status
 */
export type VehicleStatus = "ACTIVE" | "IN_MAINTENANCE" | "ARCHIVED";

/**
 * Training appointment status
 */
export type TrainingAppointmentStatus =
  | "PLANNED"
  | "COMPLETED"
  | "CANCELLED"
  | "PENDING"
  | "PASSED"
  | "FAILED";

// ============================================
// FILE TYPE
// ============================================

/**
 * File upload/storage information
 */
export interface File {
  id: string;
  bucket: string;
  file_name: string;
  original_name: string;
  size: number;
  type: string;
  url: string;
  created_at: string;
  updated_at?: string;
}

// ============================================
// AVAILABILITY
// ============================================

/**
 * Instructor availability schedule
 */
export interface Availability {
  id: string;
  day: Day;
  from_time: string; // Format: "HH:mm"
  till_time: string; // Format: "HH:mm"
  is_available: boolean;
  instructor_id: string;
  user_id?: string;
  created_at: string;
  updated_at?: string;
  deleted_at?: string;
}

/**
 * Availability creation/update payload
 */
export interface AvailabilityInput {
  /** ID for updates (optional for creation) */
  id?: string;
  day?: Day;
  from_time: string;
  till_time: string;
  is_available?: boolean;
}

// ============================================
// VEHICLE
// ============================================

/**
 * Vehicle information
 */
export interface Vehicle {
  id: string;
  name: string;
  license_plate: string;
  chassis_no: string;
  transmission: string;
  brand?: string;
  model?: string;
  year?: string;
  color?: string;
  fuel_type?: string;
  current_millage?: string;
  vehicle_type?: string;
  vin?: string;
  seats?: number;
  status: VehicleStatus;
  purchase_date?: string;
  purchase_price?: number;
  registration_date?: string;
  insurance_expiry?: string;
  next_inspection_date?: string;
  maintenance_notes?: string;
  image_id?: string;
  created_at: string;
  updated_at?: string;
  deleted_at?: string;
  archived_at?: string;
}

/**
 * Simplified vehicle for lists
 */
export interface VehicleSummary {
  id: string;
  name: string;
  license_plate: string;
  transmission: string;
  brand?: string;
  model?: string;
  year?: string;
  color?: string;
  status: VehicleStatus;
}

// ============================================
// CLASS
// ============================================

/**
 * Driving license class
 */
export interface Class {
  id: string;
  name: string;
  description?: string;
  category: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
  deleted_at?: string;
  archived_at?: string;
}

/**
 * Simplified class for lists
 */
export interface ClassSummary {
  id: string;
  name: string;
  description?: string;
  category: string;
  is_active: boolean;
}

// ============================================
// STUDENT
// ============================================

/**
 * Student information (subset used in instructor context)
 */
export interface Student {
  id: string;
  first_name: string;
  last_name: string;
  middle_name?: string;
  email: string;
  telephone: string;
  gender: string;
  image_id?: string;
  image?: File;
  status?: string;
  classes?: ClassSummary[];
  /** Student's branch with address info (for default pickup location) */
  branch?: {
    id: string;
    name: string;
    address?: string;
    city?: string;
    postcode?: string;
  } | null;
  /** Date of birth */
  birthday?: string;
  /** Street address */
  address?: string;
  /** City */
  city?: string;
  /** Postal code */
  postcode?: string;
  /** Country */
  country?: string;
  /** Registration date */
  registered_at?: string;
  /** Alternative registration date field */
  registration_date?: string;
  created_at?: string;
  updated_at?: string;
}

/**
 * Simplified student for lists
 */
export interface StudentSummary {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  image?: File;
}

// ============================================
// BRANCH
// ============================================

/**
 * Branch information
 */
export interface Branch {
  id: string;
  name: string;
  address: string;
  city: string;
  postcode: string;
  country: string;
  email?: string;
  phone?: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
  deleted_at?: string;
  archived_at?: string;
}

// ============================================
// USER
// ============================================

/**
 * User account information
 */
export interface User {
  id: string;
  first_name: string;
  last_name: string;
  middle_name?: string;
  email?: string;
  phone?: string;
  image_id?: string;
  image?: File;
  status?: string;
  created_at: string;
  updated_at?: string;
}

// ============================================
// TRAINING APPOINTMENT
// ============================================

/**
 * Payment details for a completed payment
 */
export interface PaymentDetails {
  payment_type: "TAP_TO_PAY" | "ONLINE" | "CARD" | "SEPA" | string;
  payment_intent_id: string;
  paid_at: string | null;
  amount_paid: number | string;
}

/**
 * Training appointment
 */
export interface TrainingAppointment {
  id: string;
  type: string;
  start: string;
  end: string;
  student_id: string;
  instructor_id?: string;
  vehicle_id?: string;
  class_id: string;
  class?: Class;
  status: TrainingAppointmentStatus;
  price?: number;
  units?: number;
  notes?: string;
  instructor_notes?: string;
  vehicle_mileage?: string;
  is_paid: boolean;
  is_payment_refunded?: boolean;
  signature_id?: string;
  signed_at?: string;
  progress_counted: boolean;
  created_at: string;
  updated_at?: string;
  deleted_at?: string;
  archived_at?: string;
  /** Payment details if paid via Stripe (Tap to Pay, online, etc.) */
  payment_details?: PaymentDetails | null;
}

/**
 * Simplified appointment for lists
 */
export interface AppointmentSummary {
  id: string;
  type: string;
  start: string;
  end: string;
  student_id: string;
  class: ClassSummary;
  status: TrainingAppointmentStatus;
}

// ============================================
// INSTRUCTOR
// ============================================

/**
 * Full DrivingInstructor type with all relations
 */
export interface DrivingInstructor {
  // Basic information
  id: string;
  first_name: string;
  last_name: string;
  middle_name?: string;
  salutation?: string;
  gender: string;
  birthday: string;

  // Contact information
  email: string;
  telephone: string;
  address?: string;
  city?: string;
  postcode?: string;
  country?: string;

  // Languages spoken
  languages?: string[];

  // Professional information
  training_classes: string[]; // Array of class IDs
  status: InstructorStatus;
  active_since?: string;
  active_till?: string;
  also_active_at?: string;
  additional_info?: string;

  // Relations
  image_id?: string;
  branch_Id?: string;
  user_id?: string;

  // Timestamps
  created_at: string;
  updated_at?: string;
  deleted_at?: string;
  archived_at?: string;

  // Nested relations (populated by backend)
  classes?: Class[];
  vehicles?: Vehicle[];
  image?: File;
  availability?: Availability[];
  students?: Student[];
  training_appointments?: TrainingAppointment[];
  branches?: Branch[];
  user?: User;
}

/**
 * Alias for DrivingInstructor (shorter name)
 */
export type Instructor = DrivingInstructor;

/**
 * Simplified instructor for lists and cards
 */
export interface InstructorSummary {
  id: string;
  first_name: string;
  last_name: string;
  middle_name?: string;
  email: string;
  telephone: string;
  gender: string;
  status: InstructorStatus;
  image?: File;
  classes?: ClassSummary[];
  branches?: {
    id: string;
    name: string;
  }[];
}

/**
 * Instructor profile (for profile view)
 */
export interface InstructorProfile extends DrivingInstructor {
  // All DrivingInstructor fields plus computed/additional fields
  full_name: string;
  active_students_count?: number;
  upcoming_appointments_count?: number;
}

// ============================================
// CREATE/UPDATE PAYLOADS
// ============================================

/**
 * Create instructor payload
 */
export interface CreateInstructorInput {
  first_name: string;
  last_name: string;
  middle_name?: string;
  salutation?: string;
  gender: string;
  birthday: string;
  email: string;
  telephone: string;
  address?: string;
  city?: string;
  postcode?: string;
  country?: string;
  languages?: string[];
  training_classes?: string[];
  status?: InstructorStatus;
  active_since?: string;
  active_till?: string;
  also_active_at?: string;
  additional_info?: string;
  branch_Id?: string;
  classes?: string[];
  vehicles?: string[];
  availability?: AvailabilityInput[];
}

/**
 * Update instructor payload
 */
export interface UpdateInstructorInput {
  first_name?: string;
  last_name?: string;
  middle_name?: string;
  salutation?: string;
  gender?: string;
  birthday?: string;
  email?: string;
  telephone?: string;
  address?: string;
  city?: string;
  postcode?: string;
  country?: string;
  languages?: string[];
  training_classes?: string[];
  status?: InstructorStatus;
  active_since?: string;
  active_till?: string;
  also_active_at?: string;
  additional_info?: string;
  branch_Id?: string;
  classes?: string[];
  vehicles?: string[];
  availability?: AvailabilityInput[];
}

// ============================================
// FILTERS & QUERIES
// ============================================

/**
 * Instructor list filters
 */
export interface InstructorFilters {
  status?: InstructorStatus;
  branch_id?: string;
  class_id?: string;
  search?: string; // Search by name or email
}

/**
 * Instructor availability filters
 */
export interface AvailabilityFilters {
  instructor_id: string;
  day?: Day;
  date?: string; // ISO date string
}

// ============================================
// API RESPONSES
// ============================================

/**
 * Get all instructors response
 */
export interface GetInstructorsResponse {
  success: boolean;
  data: DrivingInstructor[];
  message?: string;
}

/**
 * Get single instructor response
 */
export interface GetInstructorResponse {
  success: boolean;
  data: DrivingInstructor;
  message?: string;
}

/**
 * Create/Update instructor response
 */
export interface InstructorMutationResponse {
  success: boolean;
  data: DrivingInstructor;
  message?: string;
}

/**
 * Delete instructor response
 */
export interface DeleteInstructorResponse {
  success: boolean;
  message?: string;
}

// ============================================
// UTILITY TYPES
// ============================================

/**
 * Instructor with computed full name
 */
export type InstructorWithFullName = DrivingInstructor & {
  full_name: string;
};

/**
 * Partial instructor for updates
 */
export type PartialInstructor = Partial<DrivingInstructor>;

/**
 * Instructor availability slot
 */
export interface AvailabilitySlot {
  day: Day;
  from_time: string;
  till_time: string;
  is_available: boolean;
}

/**
 * Instructor statistics
 */
export interface InstructorStats {
  total_students: number;
  active_students: number;
  total_appointments: number;
  upcoming_appointments: number;
  completed_appointments: number;
  total_classes: number;
  total_vehicles: number;
}

// ============================================
// HELPER FUNCTIONS (type guards)
// ============================================

/**
 * Check if instructor is active
 */
export const isInstructorActive = (instructor: DrivingInstructor): boolean => {
  return instructor.status === "ACTIVE" && !instructor.deleted_at;
};

/**
 * Check if availability slot is available
 */
export const isAvailabilitySlotAvailable = (availability: Availability): boolean => {
  return availability.is_available && !availability.deleted_at;
};

/**
 * Check if vehicle is available
 */
export const isVehicleAvailable = (vehicle: Vehicle): boolean => {
  return vehicle.status === "ACTIVE" && !vehicle.deleted_at;
};

/**
 * Get instructor full name
 */
export const getInstructorFullName = (instructor: DrivingInstructor): string => {
  const parts = [
    instructor.salutation,
    instructor.first_name,
    instructor.middle_name,
    instructor.last_name,
  ].filter(Boolean);

  return parts.join(" ");
};

/**
 * Get instructor initials
 */
export const getInstructorInitials = (instructor: DrivingInstructor): string => {
  return `${instructor.first_name.charAt(0)}${instructor.last_name.charAt(0)}`.toUpperCase();
};
