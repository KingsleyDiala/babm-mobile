/**
 * Base TypeScript types for the mobile app
 *
 * This file contains foundational types and patterns that are reused
 * across multiple domain-specific type files. Extract common patterns
 * here to maintain DRY principles and consistency.
 *
 * @module types/base
 */

// ============================================
// TIMESTAMP MIXINS
// ============================================

/**
 * Standard timestamp fields for entities with creation tracking
 * Used by most database entities
 */
export interface WithCreatedAt {
  /** ISO datetime when the entity was created */
  created_at: string;
}

/**
 * Standard timestamp fields for entities with update tracking
 */
export interface WithUpdatedAt {
  /** ISO datetime when the entity was last updated */
  updated_at?: string;
}

/**
 * Standard soft-delete timestamp field
 * Entities with this field support soft deletion
 */
export interface WithDeletedAt {
  /** ISO datetime when the entity was soft-deleted (null if active) */
  deleted_at?: string;
}

/**
 * Standard archive timestamp field
 * Entities with this field support archival
 */
export interface WithArchivedAt {
  /** ISO datetime when the entity was archived */
  archived_at?: string;
}

/**
 * Combined timestamp fields for full entity lifecycle tracking
 * Most database entities extend this interface
 */
export interface WithTimestamps extends WithCreatedAt, WithUpdatedAt, WithDeletedAt {}

/**
 * Extended timestamp fields including archival
 */
export interface WithFullTimestamps extends WithTimestamps, WithArchivedAt {}

// ============================================
// ENTITY MIXINS
// ============================================

/**
 * Base entity with ID
 * All database entities have a string UUID
 */
export interface WithId {
  /** Unique identifier (UUID) */
  id: string;
}

/**
 * Entity with associated image
 */
export interface WithImage {
  /** Foreign key to image file */
  image_id?: string;
  /** Populated image file data */
  image?: {
    id: string;
    url: string;
  };
}

/**
 * Entity with associated branch
 */
export interface WithBranch {
  /** Foreign key to branch */
  branch_id?: string;
  /** Populated branch data */
  branch?: {
    id: string;
    name: string;
    address?: string;
    city?: string;
    postcode?: string;
  };
}

// ============================================
// PERSON TYPES
// ============================================

/**
 * Basic person identification fields
 * Shared across Student, Instructor, User, etc.
 */
export interface PersonBasic {
  /** First name */
  first_name: string;
  /** Last name */
  last_name: string;
  /** Middle name (optional) */
  middle_name?: string;
}

/**
 * Extended person fields with contact info
 */
export interface PersonWithContact extends PersonBasic {
  /** Email address */
  email: string;
  /** Phone number */
  telephone?: string;
}

/**
 * Person with image for display
 */
export interface PersonWithImage extends PersonBasic {
  /** Profile image */
  image?: {
    id?: string;
    url: string;
  } | null;
}

/**
 * Complete person display info
 * Commonly used in cards and list items
 */
export interface PersonSummary extends PersonWithContact, PersonWithImage, WithId {}

// ============================================
// API RESPONSE PATTERNS
// ============================================

/**
 * Standard API success response wrapper
 * @template T - The data type contained in the response
 */
export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

/**
 * Standard API error response
 */
export interface ApiErrorResponse {
  success: false;
  message: string;
  error?: string;
  errors?: Array<{
    field: string;
    message: string;
  }>;
}

/**
 * Generic API response (success or error)
 * @template T - The data type for successful responses
 */
export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

/**
 * Paginated list response
 * @template T - The type of items in the list
 */
export interface PaginatedListResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

/**
 * Simple list response with counts
 * @template T - The type of items in the list
 */
export interface ListWithCountResponse<T> {
  success: boolean;
  data: T[];
  count: number;
}

/**
 * Mutation response (create/update/delete)
 * @template T - The type of the mutated entity
 */
export interface MutationResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

/**
 * Delete response (no data returned)
 */
export interface DeleteResponse {
  success: boolean;
  message: string;
}

// ============================================
// QUERY KEY FACTORY PATTERN
// ============================================

/**
 * Type for React Query key arrays
 * Ensures type safety for query key factories
 */
export type QueryKey = readonly unknown[];

/**
 * Creates a query key factory for a domain
 * Usage pattern for consistent query key management
 *
 * @example
 * const studentKeys = {
 *   all: ['student'] as const,
 *   lists: () => [...studentKeys.all, 'list'] as const,
 *   detail: (id: string) => [...studentKeys.all, 'detail', id] as const,
 * };
 */
export type QueryKeyFactory<T extends Record<string, (...args: unknown[]) => QueryKey>> = T;

// ============================================
// STATUS PATTERNS
// ============================================

/**
 * Generic active/inactive status
 * Used for simple boolean status tracking
 */
export type ActiveStatus = "ACTIVE" | "INACTIVE";

/**
 * Entity lifecycle status with archival
 */
export type EntityStatus = "ACTIVE" | "INACTIVE" | "ARCHIVED";

/**
 * Request/approval workflow status
 */
export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";

/**
 * Extended approval status with expiration and cancellation
 */
export type BookingApprovalStatus = "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED" | "CANCELLED";

// ============================================
// DATE/TIME PATTERNS
// ============================================

/**
 * ISO date string (YYYY-MM-DD format)
 * @example "2024-01-15"
 */
export type ISODateString = string;

/**
 * ISO datetime string (full ISO 8601)
 * @example "2024-01-15T10:30:00.000Z"
 */
export type ISODateTimeString = string;

/**
 * Time string in 24-hour format (HH:mm)
 * @example "09:30"
 */
export type TimeString = string;

/**
 * Time range with start and end
 */
export interface TimeRange {
  /** Start time in HH:mm format */
  from_time: TimeString;
  /** End time in HH:mm format */
  till_time: TimeString;
}

/**
 * Date range for filtering
 */
export interface DateRange {
  /** Start date (ISO format) */
  startDate: ISODateString;
  /** End date (ISO format) */
  endDate: ISODateString;
}

// ============================================
// CLASS/LESSON REFERENCES
// ============================================

/**
 * Reference to a driving class
 * Commonly embedded in lessons and appointments
 */
export interface ClassReference {
  id: string;
  name: string;
}

/**
 * Reference to a vehicle
 * Commonly embedded in lessons and appointments
 */
export interface VehicleReference {
  id: string;
  name: string;
  license_plate?: string | null;
  make?: string;
  model?: string;
  brand?: string;
  transmission?: string;
  color?: string;
}

/**
 * Reference to an instructor (embedded in student views)
 */
export interface InstructorReference extends PersonBasic, WithId {
  email: string;
  telephone: string | null;
  image?: {
    id: string;
    url: string;
  } | null;
}

/**
 * Reference to a student (embedded in instructor views)
 */
export interface StudentReference extends PersonBasic, WithId {
  email: string;
  telephone?: string;
  image?: {
    id?: string;
    url: string;
  } | null;
}

// ============================================
// UTILITY TYPES
// ============================================

/**
 * Make all properties in T optional except those in K
 * @template T - The base type
 * @template K - Keys that should remain required
 */
export type PartialExcept<T, K extends keyof T> = Partial<Omit<T, K>> & Pick<T, K>;

/**
 * Make specific properties in T required
 * @template T - The base type
 * @template K - Keys that should be required
 */
export type RequiredKeys<T, K extends keyof T> = T & Required<Pick<T, K>>;

/**
 * Extract nullable properties from a type
 */
export type Nullable<T> = T | null;

/**
 * Make all properties nullable
 */
export type DeepNullable<T> = {
  [P in keyof T]: T[P] | null;
};

// ============================================
// TYPE GUARDS
// ============================================

/**
 * Check if a value is defined (not null or undefined)
 * @param value - The value to check
 * @returns True if the value is defined
 */
export function isDefined<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}

/**
 * Check if a string is not empty
 * @param value - The string to check
 * @returns True if the string has content
 */
export function isNonEmptyString(value: string | null | undefined): value is string {
  return isDefined(value) && value.trim().length > 0;
}

/**
 * Check if an array has items
 * @param arr - The array to check
 * @returns True if the array is defined and has at least one item
 */
export function hasItems<T>(arr: T[] | null | undefined): arr is T[] {
  return isDefined(arr) && arr.length > 0;
}

/**
 * Check if an entity is soft-deleted
 * @param entity - Entity with optional deleted_at field
 * @returns True if the entity has a deleted_at timestamp
 */
export function isDeleted(entity: WithDeletedAt): boolean {
  return isDefined(entity.deleted_at);
}

/**
 * Check if an entity is active (not deleted)
 * @param entity - Entity with optional deleted_at field
 * @returns True if the entity is not deleted
 */
export function isActive(entity: WithDeletedAt): boolean {
  return !isDeleted(entity);
}
