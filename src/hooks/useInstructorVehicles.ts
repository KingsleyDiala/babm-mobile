/**
 * useInstructorVehicles Hook
 * Fetches and manages instructor's assigned vehicles
 */

import { useCallback, useMemo, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { format, parseISO, isAfter } from "date-fns";
import { de, enUS } from "date-fns/locale";

import {
  vehicleApi,
  type VehicleWithAppointments,
  type VehicleAppointment,
  type VehicleAvailabilityResponse,
} from "@/api/vehicle.api";
import type { Vehicle, VehicleStatus } from "@/types/instructor";
import { useAuth } from "./useAuth";
import { getCurrentLocale } from "@/i18n";

// ============================================================================
// Query Keys
// ============================================================================

export const vehicleQueryKeys = {
  all: ["vehicles"] as const,
  lists: () => [...vehicleQueryKeys.all, "list"] as const,
  list: (instructorId: string) => [...vehicleQueryKeys.lists(), instructorId] as const,
  details: () => [...vehicleQueryKeys.all, "detail"] as const,
  detail: (vehicleId: string) => [...vehicleQueryKeys.details(), vehicleId] as const,
  appointments: (vehicleId: string) =>
    [...vehicleQueryKeys.all, "appointments", vehicleId] as const,
  availability: (vehicleId: string, start: string, end: string) =>
    [...vehicleQueryKeys.all, "availability", vehicleId, start, end] as const,
};

// ============================================================================
// Types
// ============================================================================

interface UseInstructorVehiclesOptions {
  /** Whether to enable the query */
  enabled?: boolean;
}

interface UseInstructorVehiclesResult {
  /** All assigned vehicles */
  vehicles: Vehicle[];
  /** Active vehicles only */
  activeVehicles: Vehicle[];
  /** Vehicles in maintenance */
  maintenanceVehicles: Vehicle[];
  /** Total count */
  total: number;
  /** Active count */
  activeCount: number;
  /** Whether loading */
  isLoading: boolean;
  /** Whether fetching */
  isFetching: boolean;
  /** Whether refetching (background) */
  isRefetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch function */
  refetch: () => void;
  /** Get status color */
  getStatusColor: (status: VehicleStatus) => string;
  /** Get status label */
  getStatusLabel: (status: VehicleStatus) => string;
  /** Format mileage for display */
  formatMileage: (mileage?: string | number) => string;
}

interface UseVehicleDetailOptions {
  /** Vehicle ID to fetch */
  vehicleId: string;
  /** Whether to enable the query */
  enabled?: boolean;
}

interface UseVehicleDetailResult {
  /** Vehicle data */
  vehicle: VehicleWithAppointments | undefined;
  /** Upcoming appointments for this vehicle */
  upcomingAppointments: VehicleAppointment[];
  /** Alias for upcomingAppointments */
  appointments: VehicleAppointment[];
  /** Whether loading */
  isLoading: boolean;
  /** Whether fetching */
  isFetching: boolean;
  /** Whether refetching (background) */
  isRefetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch function */
  refetch: () => void;
  /** Format date for display */
  formatDate: (dateString: string) => string;
  /** Format time for display */
  formatTime: (dateString: string) => string;
}

interface UseVehicleAvailabilityOptions {
  /** Vehicle ID to check */
  vehicleId: string;
}

interface UseVehicleAvailabilityResult {
  /** Check availability for a time slot (accepts object with start/end) */
  checkAvailability: (params: { start: string; end: string }) => void;
  /** Whether currently checking */
  isChecking: boolean;
  /** Last check result */
  result: VehicleAvailabilityResponse | null;
  /** Error if any */
  error: Error | null;
  /** Clear/reset the result */
  reset: () => void;
}

// ============================================================================
// Hooks
// ============================================================================

/**
 * Hook to fetch instructor's assigned vehicles
 */
export function useInstructorVehicles(
  options: UseInstructorVehiclesOptions = {}
): UseInstructorVehiclesResult {
  const { user } = useAuth();
  const instructorId = user?.entityId || "";
  const { enabled = true } = options;

  // Fetch vehicles
  const query = useQuery({
    queryKey: vehicleQueryKeys.list(instructorId),
    queryFn: () => vehicleApi.getInstructorVehicles(instructorId),
    enabled: enabled && !!instructorId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Memoized vehicle lists
  const vehicles = useMemo(() => query.data || [], [query.data]);

  const activeVehicles = useMemo(() => vehicles.filter((v) => v.status === "ACTIVE"), [vehicles]);

  const maintenanceVehicles = useMemo(
    () => vehicles.filter((v) => v.status === "IN_MAINTENANCE"),
    [vehicles]
  );

  // Helper functions
  const getStatusColor = useCallback((status: VehicleStatus): string => {
    switch (status) {
      case "ACTIVE":
        return "#22C55E"; // green
      case "IN_MAINTENANCE":
        return "#F59E0B"; // amber
      case "ARCHIVED":
        return "#6B7280"; // gray
      default:
        return "#6B7280";
    }
  }, []);

  const getStatusLabel = useCallback((status: VehicleStatus): string => {
    switch (status) {
      case "ACTIVE":
        return "Aktiv";
      case "IN_MAINTENANCE":
        return "In Wartung";
      case "ARCHIVED":
        return "Archiviert";
      default:
        return status;
    }
  }, []);

  const formatMileage = useCallback((mileage?: string | number): string => {
    if (mileage === undefined || mileage === null) return "-";
    const num = typeof mileage === "string" ? parseInt(mileage, 10) : mileage;
    if (isNaN(num)) return "-";
    return `${num.toLocaleString("de-DE")} km`;
  }, []);

  return {
    vehicles,
    activeVehicles,
    maintenanceVehicles,
    total: vehicles.length,
    activeCount: activeVehicles.length,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isRefetching: query.isFetching && !query.isLoading,
    error: query.error as Error | null,
    refetch: query.refetch,
    getStatusColor,
    getStatusLabel,
    formatMileage,
  };
}

/**
 * Hook to fetch a single vehicle with appointments
 */
export function useVehicleDetail(options: UseVehicleDetailOptions): UseVehicleDetailResult {
  const { vehicleId, enabled = true } = options;
  const locale = getCurrentLocale();
  const dateLocale = locale === "de" ? de : enUS;

  // Fetch vehicle details
  const vehicleQuery = useQuery({
    queryKey: vehicleQueryKeys.detail(vehicleId),
    queryFn: () => vehicleApi.getVehicleById(vehicleId),
    enabled: enabled && !!vehicleId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  // Fetch upcoming appointments
  const appointmentsQuery = useQuery({
    queryKey: vehicleQueryKeys.appointments(vehicleId),
    queryFn: () =>
      vehicleApi.getVehicleAppointments(vehicleId, {
        start_date: new Date().toISOString(),
      }),
    enabled: enabled && !!vehicleId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  // Filter to upcoming only
  const upcomingAppointments = useMemo(() => {
    const appointments = appointmentsQuery.data || [];
    const now = new Date();
    return appointments
      .filter((apt) => isAfter(parseISO(apt.start), now))
      .sort((a, b) => parseISO(a.start).getTime() - parseISO(b.start).getTime());
  }, [appointmentsQuery.data]);

  // Format helpers
  const formatDate = useCallback(
    (dateString: string): string => {
      try {
        return format(parseISO(dateString), "EEEE, dd. MMMM", { locale: dateLocale });
      } catch {
        return dateString;
      }
    },
    [dateLocale]
  );

  const formatTime = useCallback((dateString: string): string => {
    try {
      return format(parseISO(dateString), "HH:mm");
    } catch {
      return dateString;
    }
  }, []);

  const isFetching = vehicleQuery.isFetching || appointmentsQuery.isFetching;
  const isLoading = vehicleQuery.isLoading || appointmentsQuery.isLoading;

  return {
    vehicle: vehicleQuery.data,
    upcomingAppointments,
    appointments: upcomingAppointments, // Alias
    isLoading,
    isFetching,
    isRefetching: isFetching && !isLoading,
    error: (vehicleQuery.error || appointmentsQuery.error) as Error | null,
    refetch: () => {
      vehicleQuery.refetch();
      appointmentsQuery.refetch();
    },
    formatDate,
    formatTime,
  };
}

/**
 * Hook to check vehicle availability
 */
export function useVehicleAvailability(
  options: UseVehicleAvailabilityOptions
): UseVehicleAvailabilityResult {
  const { vehicleId } = options;
  const [result, setResult] = useState<VehicleAvailabilityResponse | null>(null);

  const mutation = useMutation({
    mutationFn: ({ start, end }: { start: string; end: string }) =>
      vehicleApi.checkVehicleAvailability(vehicleId, start, end),
    onSuccess: (data) => {
      setResult(data);
    },
  });

  const checkAvailability = useCallback(
    (params: { start: string; end: string }) => {
      mutation.mutate(params);
    },
    [mutation]
  );

  const reset = useCallback(() => {
    setResult(null);
    mutation.reset();
  }, [mutation]);

  return {
    checkAvailability,
    isChecking: mutation.isPending,
    result,
    error: mutation.error as Error | null,
    reset,
  };
}

// Export types
export type {
  UseInstructorVehiclesOptions,
  UseInstructorVehiclesResult,
  UseVehicleDetailOptions,
  UseVehicleDetailResult,
  UseVehicleAvailabilityOptions,
  UseVehicleAvailabilityResult,
};
