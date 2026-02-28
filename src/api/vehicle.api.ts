/**
 * Vehicle API
 * Handles all vehicle-related API calls for instructors
 */

import { apiClient } from "./client";
import type { Vehicle } from "@/types/instructor";

/**
 * Vehicle with extended appointment data for detail view
 */
export interface VehicleWithAppointments extends Vehicle {
  appointments?: VehicleAppointment[];
  classes?: Array<{ id: string; name: string }>;
  driving_instructors?: Array<{
    id: string;
    first_name: string;
    last_name: string;
  }>;
}

/**
 * Vehicle appointment (lesson scheduled with this vehicle)
 */
export interface VehicleAppointment {
  id: string;
  type: string;
  start: string;
  end: string;
  status: string;
  student_id: string;
  instructor_id: string;
  vehicle_id: string;
  class_id: string;
  pickup_location?: string;
  notes?: string;
  student?: {
    id: string;
    first_name: string;
    last_name: string;
    email?: string;
    telephone?: string;
  };
  instructor?: {
    id: string;
    first_name: string;
    last_name: string;
  };
  class?: {
    id: string;
    name: string;
  };
}

/**
 * Availability check response
 */
export interface VehicleAvailabilityResponse {
  available: boolean;
  conflicting_appointment?: VehicleAppointment;
}

/**
 * Query parameters for vehicle appointments
 */
export interface VehicleAppointmentsParams {
  start_date?: string;
  end_date?: string;
  instructor_id?: string;
  student_id?: string;
  class_id?: string;
  limit?: number;
}

/**
 * Get all vehicles assigned to an instructor
 * @param instructorId - Instructor ID
 * @returns List of vehicles assigned to the instructor
 */
export const getInstructorVehicles = async (instructorId: string): Promise<Vehicle[]> => {
  const response = await apiClient.get<{ vehicles: Vehicle[] }>(
    `/fahrschule/instructors/${instructorId}`
  );
  return response.data.vehicles || [];
};

/**
 * Get a single vehicle by ID
 * @param vehicleId - Vehicle ID
 * @returns Vehicle with full details
 */
export const getVehicleById = async (vehicleId: string): Promise<VehicleWithAppointments> => {
  const response = await apiClient.get<VehicleWithAppointments>(
    `/fahrschule/vehicles/${vehicleId}`
  );
  return response.data;
};

/**
 * Get appointments for a vehicle
 * @param vehicleId - Vehicle ID
 * @param params - Optional query parameters
 * @returns List of appointments for the vehicle
 */
export const getVehicleAppointments = async (
  vehicleId: string,
  params?: VehicleAppointmentsParams
): Promise<VehicleAppointment[]> => {
  const response = await apiClient.get<VehicleAppointment[]>(
    `/fahrschule/vehicles/${vehicleId}/appointments`,
    { params }
  );
  return response.data;
};

/**
 * Backend response for availability check
 */
interface BackendAvailabilityResponse {
  isAvailable: boolean;
}

/**
 * Check vehicle availability for a time slot
 * @param vehicleId - Vehicle ID
 * @param start - Start datetime (ISO string)
 * @param end - End datetime (ISO string)
 * @returns Availability result with conflict info if unavailable
 */
export const checkVehicleAvailability = async (
  vehicleId: string,
  start: string,
  end: string
): Promise<VehicleAvailabilityResponse> => {
  const response = await apiClient.get<BackendAvailabilityResponse>(
    `/fahrschule/vehicles/availability/${vehicleId}`,
    { params: { start, end } }
  );

  // Transform backend response to app format
  return {
    available: response.data.isAvailable,
  };
};

/**
 * Availability exception (blocked period)
 */
export interface VehicleAvailabilityException {
  id: string;
  vehicle_id: string;
  start: string;
  end: string;
  reason: string;
  created_by: string;
  created_at: string;
  creator?: {
    id: string;
    email: string;
    entity_type: string;
    entity_id: string;
  };
}

/**
 * Vehicle issue report
 */
export interface VehicleIssueReport {
  id: string;
  vehicle_id: string;
  reporter_id: string;
  category: string;
  description: string;
  severity: string;
  status: string;
  resolved_at?: string;
  resolution_notes?: string;
  created_at: string;
  reporter?: {
    id: string;
    email: string;
    entity_type: string;
    entity_id: string;
  };
}

/**
 * Get availability exceptions (blocked periods) for a vehicle
 */
export const getVehicleAvailabilityExceptions = async (
  vehicleId: string
): Promise<VehicleAvailabilityException[]> => {
  const response = await apiClient.get<VehicleAvailabilityException[]>(
    `/fahrschule/vehicles/${vehicleId}/availability-exceptions`
  );
  return response.data;
};

/**
 * Get issue reports for a vehicle
 */
export const getVehicleIssueReports = async (vehicleId: string): Promise<VehicleIssueReport[]> => {
  const response = await apiClient.get<VehicleIssueReport[]>(
    `/fahrschule/vehicles/${vehicleId}/issues`
  );
  return response.data;
};

/**
 * Create a new issue report for a vehicle
 */
export const createVehicleIssueReport = async (
  vehicleId: string,
  data: {
    category: string;
    severity: string;
    description: string;
  }
): Promise<VehicleIssueReport> => {
  const response = await apiClient.post<{ data: VehicleIssueReport; message: string }>(
    `/fahrschule/vehicles/${vehicleId}/issues`,
    data
  );
  return response.data.data;
};

/**
 * Vehicle maintenance log
 */
export interface VehicleMaintenanceLog {
  id: string;
  vehicle_id: string;
  type: string;
  description: string;
  date: string;
  cost?: string;
  mileage_at_service?: string;
  next_due_date?: string;
  next_due_mileage?: string;
  performed_by?: string;
  notes?: string;
  created_by: string;
  created_at: string;
  creator?: {
    id: string;
    email: string;
    entity_type: string;
    entity_id: string;
  };
}

/**
 * Get maintenance logs for a vehicle
 */
export const getVehicleMaintenanceLogs = async (
  vehicleId: string
): Promise<VehicleMaintenanceLog[]> => {
  const response = await apiClient.get<VehicleMaintenanceLog[]>(
    `/fahrschule/vehicles/${vehicleId}/maintenance`
  );
  return response.data;
};

/**
 * Create a maintenance log for a vehicle
 */
export const createVehicleMaintenanceLog = async (
  vehicleId: string,
  data: {
    type: string;
    description: string;
    date: string;
    cost?: number;
    mileage_at_service?: string;
    performed_by?: string;
    next_due_date?: string;
    next_due_mileage?: string;
    notes?: string;
  }
): Promise<VehicleMaintenanceLog> => {
  const response = await apiClient.post<{ data: VehicleMaintenanceLog; message: string }>(
    `/fahrschule/vehicles/${vehicleId}/maintenance`,
    data
  );
  return response.data.data;
};

/**
 * Create an availability exception (block a vehicle for a period)
 */
export const createVehicleAvailabilityException = async (
  vehicleId: string,
  data: {
    start: string;
    end: string;
    reason: string;
  }
): Promise<VehicleAvailabilityException> => {
  const response = await apiClient.post<{ data: VehicleAvailabilityException; message: string }>(
    `/fahrschule/vehicles/${vehicleId}/availability-exceptions`,
    data
  );
  return response.data.data;
};

/**
 * Delete an availability exception (unblock a vehicle)
 */
export const deleteVehicleAvailabilityException = async (
  vehicleId: string,
  exceptionId: string
): Promise<{ message: string }> => {
  const response = await apiClient.delete<{ message: string }>(
    `/fahrschule/vehicles/${vehicleId}/availability-exceptions/${exceptionId}`
  );
  return response.data;
};

/**
 * Resolve a vehicle issue report
 */
export const resolveVehicleIssueReport = async (
  vehicleId: string,
  issueId: string,
  data: {
    resolution_notes: string;
  }
): Promise<VehicleIssueReport> => {
  const response = await apiClient.post<{ data: VehicleIssueReport; message: string }>(
    `/fahrschule/vehicles/${vehicleId}/issues/${issueId}/resolve`,
    data
  );
  return response.data.data;
};

/**
 * Get open issue count for a vehicle (derived from issue reports)
 */
export const getVehicleOpenIssueCount = async (vehicleId: string): Promise<number> => {
  const issues = await getVehicleIssueReports(vehicleId);
  return issues.filter((i) => i.status === "open" || i.status === "in_progress").length;
};

/**
 * Vehicle API object with all methods
 */
export const vehicleApi = {
  getInstructorVehicles,
  getVehicleById,
  getVehicleAppointments,
  checkVehicleAvailability,
  getVehicleAvailabilityExceptions,
  createVehicleAvailabilityException,
  getVehicleIssueReports,
  createVehicleIssueReport,
  resolveVehicleIssueReport,
  getVehicleOpenIssueCount,
  getVehicleMaintenanceLogs,
  createVehicleMaintenanceLog,
};

export default vehicleApi;
