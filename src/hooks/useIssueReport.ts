/**
 * useIssueReport Hook
 * Handles issue report submission with device info, logs, and Jira integration
 */

import { useState, useCallback, useMemo } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { createIssueReport } from "@/api/issue-report.api";
import { useAuth } from "./useAuth";
import { useTranslation } from "@/i18n";
import { getDeviceInfo, logCollector } from "@/utils";
import type {
  IssueCategory,
  IssuePriority,
  CreateIssueReportInput,
  UserContext,
  ScreenshotData,
} from "@/types/issue-report";

/** API error with response data */
type ApiError = Error & { response?: { data?: { message?: string } } };

interface UseIssueReportOptions {
  /** Current screen name for user context */
  currentScreen?: string;
  /** Callback on successful submission */
  onSuccess?: (data: { id: string; jira_ticket_key: string | null }) => void;
  /** Callback on error with parsed error message */
  onError?: (error: Error, message: string) => void;
}

interface IssueReportFormState {
  title: string;
  description: string;
  category: IssueCategory | null;
  priority: IssuePriority;
  /** Array of screenshots with base64 data */
  screenshots: ScreenshotData[];
}

interface UseIssueReportResult {
  /** Form state */
  formState: IssueReportFormState;
  /** Update title */
  setTitle: (title: string) => void;
  /** Update description */
  setDescription: (description: string) => void;
  /** Update category */
  setCategory: (category: IssueCategory) => void;
  /** Update priority */
  setPriority: (priority: IssuePriority) => void;
  /** Add a screenshot */
  addScreenshot: (screenshot: ScreenshotData) => void;
  /** Remove a screenshot by URI */
  removeScreenshot: (uri: string) => void;
  /** Clear all screenshots */
  clearScreenshots: () => void;
  /** Submit the issue report */
  submit: () => Promise<void>;
  /** Whether submission is in progress */
  isSubmitting: boolean;
  /** Validation errors */
  errors: string[];
  /** Validate form */
  validate: () => boolean;
  /** Reset form to initial state */
  reset: () => void;
  /** Device info for display */
  deviceInfo: ReturnType<typeof getDeviceInfo>;
  /** User context */
  userContext: UserContext | null;
  /** Maximum number of screenshots allowed */
  maxScreenshots: number;
}

const MAX_SCREENSHOTS = 5;

const initialFormState: IssueReportFormState = {
  title: "",
  description: "",
  category: null,
  priority: "MEDIUM",
  screenshots: [],
};

/**
 * Hook to manage issue report submission
 * Automatically collects device info, logs, and user context
 */
export function useIssueReport(options: UseIssueReportOptions = {}): UseIssueReportResult {
  const { currentScreen, onSuccess, onError } = options;
  const { t } = useTranslation();
  const { user, userType } = useAuth();
  const queryClient = useQueryClient();

  // Form state
  const [formState, setFormState] = useState<IssueReportFormState>(initialFormState);
  const [errors, setErrors] = useState<string[]>([]);

  // Collect device info once
  const deviceInfo = useMemo(() => getDeviceInfo(), []);

  // Build user context
  const userContext: UserContext | null = useMemo(() => {
    if (!user) return null;
    return {
      userId: user.id,
      email: user.email,
      userType: userType === "instructor" ? "instructor" : "student",
      userName: `${user.firstName} ${user.lastName}`.trim() || undefined,
      currentScreen: currentScreen || undefined,
    };
  }, [user, userType, currentScreen]);

  // Form field setters
  const setTitle = useCallback((title: string) => {
    setFormState((prev) => ({ ...prev, title }));
    setErrors([]);
  }, []);

  const setDescription = useCallback((description: string) => {
    setFormState((prev) => ({ ...prev, description }));
    setErrors([]);
  }, []);

  const setCategory = useCallback((category: IssueCategory) => {
    setFormState((prev) => ({ ...prev, category }));
    setErrors([]);
  }, []);

  const setPriority = useCallback((priority: IssuePriority) => {
    setFormState((prev) => ({ ...prev, priority }));
  }, []);

  const addScreenshot = useCallback((screenshot: ScreenshotData) => {
    setFormState((prev) => {
      if (prev.screenshots.length >= MAX_SCREENSHOTS) {
        return prev;
      }
      return { ...prev, screenshots: [...prev.screenshots, screenshot] };
    });
  }, []);

  const removeScreenshot = useCallback((uri: string) => {
    setFormState((prev) => ({
      ...prev,
      screenshots: prev.screenshots.filter((s) => s.uri !== uri),
    }));
  }, []);

  const clearScreenshots = useCallback(() => {
    setFormState((prev) => ({ ...prev, screenshots: [] }));
  }, []);

  // Validate form
  const validate = useCallback((): boolean => {
    const newErrors: string[] = [];

    if (!formState.title.trim()) {
      newErrors.push(t("issueReport.validation.titleRequired"));
    } else if (formState.title.trim().length < 5) {
      newErrors.push(t("issueReport.validation.titleTooShort"));
    } else if (formState.title.length > 100) {
      newErrors.push(t("issueReport.validation.titleTooLong"));
    }

    if (!formState.description.trim()) {
      newErrors.push(t("issueReport.validation.descriptionRequired"));
    } else if (formState.description.trim().length < 20) {
      newErrors.push(t("issueReport.validation.descriptionTooShort"));
    }

    if (!formState.category) {
      newErrors.push(t("issueReport.validation.categoryRequired"));
    }

    setErrors(newErrors);
    return newErrors.length === 0;
  }, [formState, t]);

  // Reset form
  const reset = useCallback(() => {
    setFormState(initialFormState);
    setErrors([]);
  }, []);

  // Submit mutation
  const submitMutation = useMutation({
    mutationFn: (input: CreateIssueReportInput) => createIssueReport(input),
    onSuccess: (data) => {
      // Invalidate any issue report queries
      queryClient.invalidateQueries({
        queryKey: ["issue-reports"],
      });

      // Reset form
      reset();

      // Call success callback - let the component handle feedback UI
      onSuccess?.(data);
    },
    onError: (error: ApiError) => {
      const message =
        error.response?.data?.message || error.message || t("issueReport.error.submissionFailed");
      // Call error callback - let the component handle feedback UI
      onError?.(error, message);
    },
  });

  // Submit handler
  const submit = useCallback(async () => {
    // Validate form
    if (!validate()) {
      // Validation errors are already set - let the component display them
      return;
    }

    // Ensure user context is available
    if (!userContext) {
      return;
    }

    // Ensure category is selected (validate() should catch this, but just in case)
    if (!formState.category) {
      return;
    }

    // Collect recent error logs
    const recentLogs = logCollector.getErrorLogs(20);

    // Build input
    const input: CreateIssueReportInput = {
      title: formState.title.trim(),
      description: formState.description.trim(),
      category: formState.category,
      priority: formState.priority,
      screenshots:
        formState.screenshots.length > 0
          ? formState.screenshots.map((s) => ({ base64: s.base64, filename: s.filename }))
          : undefined,
      device_info: deviceInfo,
      user_context: userContext,
      recent_logs: recentLogs.length > 0 ? recentLogs : undefined,
    };

    try {
      await submitMutation.mutateAsync(input);
    } catch {
      // Error handled by mutation onError
    }
  }, [formState, validate, userContext, deviceInfo, submitMutation]);

  return {
    formState,
    setTitle,
    setDescription,
    setCategory,
    setPriority,
    addScreenshot,
    removeScreenshot,
    clearScreenshots,
    submit,
    isSubmitting: submitMutation.isPending,
    errors,
    validate,
    reset,
    deviceInfo,
    userContext,
    maxScreenshots: MAX_SCREENSHOTS,
  };
}

export default useIssueReport;
