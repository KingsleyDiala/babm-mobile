/**
 * Mobile Restrictions Hook
 * Fetches and provides instructor mobile feature restrictions.
 * Only active for instructor accounts — students get unrestricted defaults.
 */

import { useQuery } from "@tanstack/react-query";
import { useAtomValue } from "jotai";
import { authStateAtom } from "@/store/auth.atom";
import {
  mobileRestrictionsApi,
  type MobileRestrictions,
} from "@/api/instructor-mobile-restrictions.api";

export const mobileRestrictionsQueryKeys = {
  all: ["mobileRestrictions"] as const,
  restrictions: (entityId: string) => [...mobileRestrictionsQueryKeys.all, entityId] as const,
};

const UNRESTRICTED: MobileRestrictions = {
  availability_self_edit: true,
  student_contact_visible: true,
  lesson_management_mode: "FULL",
  document_access_enabled: true,
  offline_caching_enabled: true,
};

const RESTRICTED: MobileRestrictions = {
  availability_self_edit: false,
  student_contact_visible: false,
  lesson_management_mode: "READ_ONLY",
  document_access_enabled: false,
  offline_caching_enabled: false,
};

export function useMobileRestrictions() {
  const authState = useAtomValue(authStateAtom);
  const user = authState.user;
  const isInstructor = user?.userType === "instructor";
  const entityId = user?.entityId;

  const { data, isLoading, isError } = useQuery({
    queryKey: mobileRestrictionsQueryKeys.restrictions(entityId ?? ""),
    queryFn: () => mobileRestrictionsApi.getRestrictions(entityId as string),
    enabled: isInstructor && !!entityId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes cache
    refetchOnWindowFocus: true,
  });

  // Return unrestricted for non-instructors, restricted while loading/error for instructors
  const restrictions = isInstructor
    ? isLoading || isError
      ? RESTRICTED
      : (data ?? UNRESTRICTED)
    : UNRESTRICTED;

  return {
    canEditAvailability: restrictions.availability_self_edit,
    canSeeStudentContacts: restrictions.student_contact_visible,
    lessonManagementMode: restrictions.lesson_management_mode,
    canAccessDocuments: restrictions.document_access_enabled,
    offlineCachingEnabled: restrictions.offline_caching_enabled,
    isLoading,
    isError,
    isInstructor,
  };
}
