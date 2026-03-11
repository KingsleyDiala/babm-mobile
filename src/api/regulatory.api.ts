/**
 * Regulatory API
 * Endpoints for German driving school regulatory validation (FahrschAusbO, FeV)
 *
 * @module api/regulatory
 */

import { apiClient } from "./client";
import type { ApiResponse } from "./types";

// ============================================
// TYPES
// ============================================

export interface GrundstoffStatus {
  completedTopics: number[];
  completedCount: number;
  requiredCount: number;
  isComplete: boolean;
  missingTopics: Array<{ topicNumber: number; name: string }>;
}

export interface TheoryEligibility {
  eligible: boolean;
  reasons: string[];
  grundstoffComplete: boolean;
  zusatzstoffComplete: boolean;
  grundstoffProgress: { completed: number; required: number };
  zusatzstoffProgress: { completed: number; required: number };
}

export interface PracticalEligibility {
  eligible: boolean;
  reasons: string[];
  theoryComplete: boolean;
  practicalComplete: boolean;
  specialDrivesComplete: boolean;
  progress: Record<string, { completed: number; required: number }>;
}

export interface RegulatoryStatus {
  grundstoff: GrundstoffStatus;
  theoryEligibility: TheoryEligibility;
  practicalEligibility: PracticalEligibility;
}

export interface ClassInclusions {
  className: string;
  includes: string[];
  includedBy: string[];
}

export interface B197Status {
  manualTransmissionComplete: boolean;
  competencyTestComplete: boolean;
  schaltkompetenzComplete: boolean;
  manualTransmissionProgress: { completed: number; required: number };
  competencyTestProgress: { completed: number; required: number };
  canTakeCompetencyTest: boolean;
  reasons: string[];
}

export interface DClassRequirements {
  prerequisiteClass: string | null;
  theory: { grundstoff: number; zusatzstoff: number };
  specialDrives: { rural: number; highway: number; night: number };
}

export interface TrainingCompletion {
  allComplete: boolean;
  theoryComplete: boolean;
  practicalComplete: boolean;
  specialDrivesComplete: boolean;
  b197Complete: boolean | null;
  className: string | null;
}

// ============================================
// API FUNCTIONS
// ============================================

/**
 * Get Grundstoff completion status for a student's class
 */
export const getGrundstoffStatus = (studentId: string, classId: string) =>
  apiClient.get<ApiResponse<GrundstoffStatus>>(
    `/fahrschule/regulatory/students/${studentId}/classes/${classId}/grundstoff-status`
  );

/**
 * Check theory exam eligibility
 */
export const getTheoryEligibility = (studentId: string, classId: string) =>
  apiClient.get<ApiResponse<TheoryEligibility>>(
    `/fahrschule/regulatory/students/${studentId}/classes/${classId}/theory-eligibility`
  );

/**
 * Check practical exam eligibility
 */
export const getPracticalEligibility = (studentId: string, classId: string) =>
  apiClient.get<ApiResponse<PracticalEligibility>>(
    `/fahrschule/regulatory/students/${studentId}/classes/${classId}/practical-eligibility`
  );

/**
 * Get consolidated regulatory status
 */
export const getRegulatoryStatus = (studentId: string, classId: string) =>
  apiClient.get<ApiResponse<RegulatoryStatus>>(
    `/fahrschule/regulatory/students/${studentId}/classes/${classId}/regulatory-status`
  );

/**
 * Get class inclusion rules per §6 FeV
 */
export const getClassInclusions = (className: string) =>
  apiClient.get<ApiResponse<ClassInclusions>>(
    `/fahrschule/regulatory/classes/${className}/inclusions`
  );

/**
 * Get B197 manual transmission (Schaltkompetenz) status
 */
export const getB197Status = (studentId: string, classId: string) =>
  apiClient.get<ApiResponse<B197Status>>(
    `/fahrschule/regulatory/students/${studentId}/classes/${classId}/b197-status`
  );

/**
 * Get dynamic D-class requirements based on prerequisite license
 */
export const getDClassRequirements = (studentId: string, className: string) =>
  apiClient.get<ApiResponse<DClassRequirements>>(
    `/fahrschule/regulatory/students/${studentId}/classes/${className}/d-class-requirements`
  );

/**
 * Check if all training requirements are complete
 */
export const getTrainingCompletion = (studentId: string, classId: string) =>
  apiClient.get<ApiResponse<TrainingCompletion>>(
    `/fahrschule/regulatory/students/${studentId}/classes/${classId}/training-completion`
  );
