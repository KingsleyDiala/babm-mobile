/**
 * Company Settings Hook
 * Fetches company information from the database
 */

import { useQuery } from "@tanstack/react-query";
import { companySettingsApi, type CompanySettings } from "@/api/company-settings.api";

// Query keys for company settings
export const companySettingsQueryKeys = {
  all: ["companySettings"] as const,
  settings: () => [...companySettingsQueryKeys.all, "settings"] as const,
};

export interface UseCompanySettingsReturn {
  /** Company settings data */
  companySettings: CompanySettings | null;
  /** Whether the data is currently loading */
  isLoading: boolean;
  /** Whether there was an error fetching data */
  isError: boolean;
  /** Error object if any */
  error: Error | null;
  /** Refetch the company settings */
  refetch: () => void;
}

/**
 * Hook to fetch company settings
 * Data is cached and shared across all components
 */
export function useCompanySettings(): UseCompanySettingsReturn {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: companySettingsQueryKeys.settings(),
    queryFn: companySettingsApi.get,
    staleTime: 1000 * 60 * 60, // 1 hour - company info doesn't change often
    gcTime: 1000 * 60 * 60 * 24, // 24 hours cache
  });

  return {
    companySettings: data ?? null,
    isLoading,
    isError,
    error: error as Error | null,
    refetch,
  };
}
