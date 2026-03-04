/**
 * Leave Request Types
 * Types and query keys for the vacation/leave request system
 */

// ============================================================
// Enums
// ============================================================

export type LeaveRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

export type BlockReason = "VACATION" | "SICK_LEAVE" | "PERSONAL_DAY" | "TRAINING" | "OTHER";

// ============================================================
// Interfaces
// ============================================================

export interface LeaveRequest {
  id: string;
  instructor_id: string;
  leave_type: BlockReason;
  start_date: string;
  end_date: string;
  total_days: number;
  notes: string | null;
  status: LeaveRequestStatus;
  reviewer_id: string | null;
  reviewer_notes: string | null;
  responded_at: string | null;
  created_at: string;
  updated_at: string;
  reviewer?: {
    id: string;
    name: string;
  } | null;
}

export interface LeaveBalance {
  annual_vacation_days: number;
  used_days: number;
  pending_days: number;
  remaining_days: number;
  year: number;
}

export interface CreateLeaveRequestInput {
  leave_type: BlockReason;
  start_date: string;
  end_date: string;
  notes?: string;
}

export interface UpdateLeaveRequestInput {
  leave_type?: BlockReason;
  start_date?: string;
  end_date?: string;
  notes?: string | null;
}

// ============================================================
// Status Badge Mapping
// ============================================================

export type BadgeStatus = "pending" | "approved" | "rejected" | "cancelled";

export const LEAVE_STATUS_MAP: Record<string, BadgeStatus> = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
  CANCELLED: "cancelled",
};

// ============================================================
// Leave Type Options
// ============================================================

export interface LeaveTypeOption {
  value: BlockReason;
  labelKey: string;
}

export const LEAVE_TYPE_OPTIONS: LeaveTypeOption[] = [
  { value: "VACATION", labelKey: "instructor.vacation.types.vacation" },
  { value: "SICK_LEAVE", labelKey: "instructor.vacation.types.sick_leave" },
  { value: "PERSONAL_DAY", labelKey: "instructor.vacation.types.personal_day" },
  { value: "TRAINING", labelKey: "instructor.vacation.types.training" },
  { value: "OTHER", labelKey: "instructor.vacation.types.other" },
];

// ============================================================
// Query Keys
// ============================================================

export const leaveRequestQueryKeys = {
  all: ["leaveRequests"] as const,
  list: (status?: LeaveRequestStatus) => [...leaveRequestQueryKeys.all, "list", status] as const,
  balance: (year?: number) => [...leaveRequestQueryKeys.all, "balance", year] as const,
  detail: (id: string) => [...leaveRequestQueryKeys.all, "detail", id] as const,
};
