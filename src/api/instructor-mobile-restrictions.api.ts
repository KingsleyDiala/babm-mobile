/**
 * Instructor Mobile Restrictions API
 * Fetches feature restrictions for the current instructor
 */

import { apiClient } from "./client";

export interface MobileRestrictions {
  availability_self_edit: boolean;
  student_contact_visible: boolean;
  lesson_management_mode: "FULL" | "READ_ONLY";
  document_access_enabled: boolean;
  offline_caching_enabled: boolean;
}

/**
 * Get mobile restrictions for the current instructor
 */
export async function getMobileRestrictions(instructorId: string): Promise<MobileRestrictions> {
  const response = await apiClient.get<{ success: boolean; data: MobileRestrictions }>(
    `/fahrschule/instructors/${instructorId}/mobile-restrictions`
  );
  return response.data.data;
}

export const mobileRestrictionsApi = {
  getRestrictions: getMobileRestrictions,
};
