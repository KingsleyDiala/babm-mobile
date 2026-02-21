/**
 * Instructor Student Note TypeScript types for mobile app
 * Based on backend InstructorStudentNote model and API responses
 */

// ============================================
// CORE TYPES
// ============================================

/**
 * Instructor info included with notes
 */
export interface NoteInstructor {
  id: string;
  first_name: string;
  last_name: string;
  image: { url: string } | null;
}

/**
 * Instructor student note
 */
export interface InstructorStudentNote {
  id: string;
  student_id: string;
  instructor_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  instructor: NoteInstructor;
}

// ============================================
// INPUT TYPES
// ============================================

/**
 * Create note input
 */
export interface CreateNoteInput {
  content: string;
}

/**
 * Update note input
 */
export interface UpdateNoteInput {
  content: string;
}

// ============================================
// API RESPONSES
// ============================================

/**
 * Get student notes response
 */
export interface GetStudentNotesResponse {
  success: boolean;
  data: InstructorStudentNote[];
}

/**
 * Get student notes count response
 */
export interface GetStudentNotesCountResponse {
  success: boolean;
  data: {
    count: number;
  };
}

/**
 * Get single note response
 */
export interface GetNoteResponse {
  success: boolean;
  data: InstructorStudentNote;
}

/**
 * Create note response
 */
export interface CreateNoteResponse {
  success: boolean;
  message: string;
  data: InstructorStudentNote;
}

/**
 * Update note response
 */
export interface UpdateNoteResponse {
  success: boolean;
  message: string;
  data: InstructorStudentNote;
}

/**
 * Delete note response
 */
export interface DeleteNoteResponse {
  success: boolean;
  message: string;
}

// ============================================
// QUERY KEYS
// ============================================

/**
 * React Query keys for instructor student notes
 */
export const instructorNoteQueryKeys = {
  all: ["instructor-notes"] as const,
  studentNotes: (studentId: string) =>
    [...instructorNoteQueryKeys.all, "student", studentId] as const,
  studentNotesCount: (studentId: string) =>
    [...instructorNoteQueryKeys.all, "count", studentId] as const,
  note: (noteId: string) => [...instructorNoteQueryKeys.all, "detail", noteId] as const,
};

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Get instructor full name from note
 */
export const getNoteInstructorName = (note: InstructorStudentNote): string => {
  return `${note.instructor.first_name} ${note.instructor.last_name}`;
};

/**
 * Check if current user can edit/delete the note
 */
export const canModifyNote = (
  note: InstructorStudentNote,
  currentInstructorId: string
): boolean => {
  return note.instructor_id === currentInstructorId;
};
