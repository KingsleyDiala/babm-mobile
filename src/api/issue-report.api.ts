/**
 * Issue Report API
 * Handles submission and retrieval of issue reports
 */

import { apiClient } from "./client";
import type {
  CreateIssueReportInput,
  CreateIssueReportResponse,
  GetIssueReportResponse,
  GetIssueReportsResponse,
  IssueReportWithScreenshot,
} from "@/types/issue-report";

/**
 * Submit a new issue report
 * Creates local record and optionally syncs to Jira
 * @param input - Issue report data
 * @returns Created report with Jira ticket info (if available)
 */
export const createIssueReport = async (
  input: CreateIssueReportInput
): Promise<CreateIssueReportResponse["data"]> => {
  const response = await apiClient.post<CreateIssueReportResponse>("/issue-reports", input);
  return response.data.data;
};

/**
 * Get a single issue report by ID
 * @param reportId - Report ID
 * @returns Issue report with screenshot details
 */
export const getIssueReport = async (reportId: string): Promise<IssueReportWithScreenshot> => {
  const response = await apiClient.get<GetIssueReportResponse>(`/issue-reports/${reportId}`);
  return response.data.data;
};

/**
 * Get list of user's issue reports
 * @param params - Optional pagination params
 * @returns List of reports with total count
 */
export const getIssueReports = async (params?: {
  limit?: number;
  offset?: number;
}): Promise<GetIssueReportsResponse["data"]> => {
  const response = await apiClient.get<GetIssueReportsResponse>("/issue-reports", {
    params,
  });
  return response.data.data;
};

/**
 * Issue Report API endpoints object
 */
export const issueReportApi = {
  createIssueReport,
  getIssueReport,
  getIssueReports,
};

export default issueReportApi;
