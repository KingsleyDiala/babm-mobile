/**
 * Issue Report TypeScript types for mobile app
 * Based on backend IssueReport model and Jira integration
 */

// ============================================
// ENUMS & UNION TYPES
// ============================================

/**
 * Issue category options
 */
export type IssueCategory = "BUG" | "FEATURE_REQUEST" | "UI_UX" | "PERFORMANCE";

/**
 * Issue priority levels
 */
export type IssuePriority = "LOW" | "MEDIUM" | "HIGH";

// ============================================
// DEVICE & USER CONTEXT
// ============================================

/**
 * Device information collected automatically
 */
export interface DeviceInfo {
  model: string;
  osName: string;
  osVersion: string;
  appVersion: string;
  platform: "ios" | "android";
}

/**
 * User context for issue reports
 */
export interface UserContext {
  userId: string;
  email: string;
  userType: "student" | "instructor";
  userName?: string;
  currentScreen?: string;
}

// ============================================
// CORE TYPES
// ============================================

/**
 * Issue report entity
 */
export interface IssueReport {
  id: string;
  title: string;
  description: string;
  category: IssueCategory;
  priority: IssuePriority;
  screenshot_file_id: string | null;
  device_info: DeviceInfo;
  user_context: UserContext;
  recent_logs: string[];
  account_id: string;
  jira_ticket_key: string | null;
  jira_ticket_url: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Issue report with screenshot details
 */
export interface IssueReportWithScreenshot extends IssueReport {
  screenshot: {
    id: string;
    url: string;
  } | null;
}

// ============================================
// INPUT TYPES
// ============================================

/**
 * Screenshot data for issue reports
 */
export interface ScreenshotData {
  /** Base64 encoded image (data URL format: data:image/jpeg;base64,...) */
  base64: string;
  /** Original filename */
  filename: string;
  /** Local URI for preview */
  uri: string;
}

/**
 * Create issue report input
 */
export interface CreateIssueReportInput {
  title: string;
  description: string;
  category: IssueCategory;
  priority: IssuePriority;
  /** Array of base64 encoded screenshots */
  screenshots?: Array<{
    base64: string;
    filename: string;
  }>;
  device_info: DeviceInfo;
  user_context: UserContext;
  recent_logs?: string[];
}

// ============================================
// API RESPONSES
// ============================================

/**
 * Create issue report response
 */
export interface CreateIssueReportResponse {
  success: boolean;
  message: string;
  data: {
    id: string;
    jira_ticket_key: string | null;
    jira_ticket_url: string | null;
    created_at: string;
  };
}

/**
 * Get issue report response
 */
export interface GetIssueReportResponse {
  success: boolean;
  data: IssueReportWithScreenshot;
}

/**
 * Get issue reports list response
 */
export interface GetIssueReportsResponse {
  success: boolean;
  data: {
    reports: IssueReportWithScreenshot[];
    total: number;
  };
}

// ============================================
// QUERY KEYS
// ============================================

/**
 * React Query keys for issue reports
 */
export const issueReportQueryKeys = {
  all: ["issue-reports"] as const,
  list: () => [...issueReportQueryKeys.all, "list"] as const,
  detail: (reportId: string) => [...issueReportQueryKeys.all, "detail", reportId] as const,
};

// ============================================
// CONSTANTS
// ============================================

/**
 * Issue categories with German labels
 */
export const ISSUE_CATEGORIES: Array<{
  value: IssueCategory;
  labelKey: string;
  icon: string;
}> = [
  { value: "BUG", labelKey: "issueReport.categories.BUG", icon: "bug" },
  {
    value: "FEATURE_REQUEST",
    labelKey: "issueReport.categories.FEATURE_REQUEST",
    icon: "lightbulb",
  },
  { value: "UI_UX", labelKey: "issueReport.categories.UI_UX", icon: "palette" },
  { value: "PERFORMANCE", labelKey: "issueReport.categories.PERFORMANCE", icon: "zap" },
];

/**
 * Issue priorities with German labels and colors
 */
export const ISSUE_PRIORITIES: Array<{
  value: IssuePriority;
  labelKey: string;
  color: string;
}> = [
  { value: "LOW", labelKey: "issueReport.priorities.LOW", color: "#22c55e" },
  { value: "MEDIUM", labelKey: "issueReport.priorities.MEDIUM", color: "#f59e0b" },
  { value: "HIGH", labelKey: "issueReport.priorities.HIGH", color: "#ef4444" },
];

/**
 * Title max length
 */
export const ISSUE_TITLE_MAX_LENGTH = 200;

/**
 * Description max length
 */
export const ISSUE_DESCRIPTION_MAX_LENGTH = 5000;

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Get category info by value
 */
export const getCategoryInfo = (category: IssueCategory) => {
  return ISSUE_CATEGORIES.find((c) => c.value === category);
};

/**
 * Get priority info by value
 */
export const getPriorityInfo = (priority: IssuePriority) => {
  return ISSUE_PRIORITIES.find((p) => p.value === priority);
};

/**
 * Validate issue report input
 */
export const validateIssueReportInput = (
  input: Partial<CreateIssueReportInput>
): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];

  if (!input.title?.trim()) {
    errors.push("issueReport.validation.titleRequired");
  } else if (input.title.length > ISSUE_TITLE_MAX_LENGTH) {
    errors.push("issueReport.validation.titleTooLong");
  }

  if (!input.description?.trim()) {
    errors.push("issueReport.validation.descriptionRequired");
  }

  if (!input.category) {
    errors.push("issueReport.validation.categoryRequired");
  }

  if (!input.priority) {
    errors.push("issueReport.validation.priorityRequired");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};
