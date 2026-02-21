/**
 * useInstructorStudentNotes Hook
 * Manages instructor notes on students
 *
 * Features:
 * - Fetches notes for a specific student
 * - Provides notes count for badge display
 * - Create, update, delete mutations
 * - Cache invalidation on mutations
 */

import { useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import {
  getStudentNotes,
  getStudentNotesCount,
  createStudentNote,
  updateStudentNote,
  deleteStudentNote,
} from "@/api/instructor.api";
import {
  instructorNoteQueryKeys,
  type InstructorStudentNote,
  type CreateNoteInput,
  type UpdateNoteInput,
} from "@/types";
import { useAuth } from "./useAuth";

// ============================================================
// Types
// ============================================================

/** Options for the hook */
export interface UseInstructorStudentNotesOptions {
  /** Student ID to fetch notes for */
  studentId: string;
  /** Whether to enable the query (defaults to true if studentId provided) */
  enabled?: boolean;
}

/** Return type with notes management capabilities */
export interface UseInstructorStudentNotesReturn {
  /** List of notes for the student */
  notes: InstructorStudentNote[];
  /** Count of notes (for badge display) */
  count: number;
  /** Whether loading initial data */
  isLoading: boolean;
  /** Whether fetching data (includes background refetch) */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch notes */
  refetch: () => Promise<void>;
  /** Create a new note */
  createNote: (content: string) => Promise<string>;
  /** Whether create mutation is in progress */
  isCreating: boolean;
  /** Update an existing note */
  updateNote: (noteId: string, content: string) => Promise<string>;
  /** Whether update mutation is in progress */
  isUpdating: boolean;
  /** The ID of the note being updated (for UI loading state) */
  updatingNoteId: string | null;
  /** Delete a note */
  deleteNote: (noteId: string) => Promise<string>;
  /** Whether delete mutation is in progress */
  isDeleting: boolean;
  /** The ID of the note being deleted (for UI loading state) */
  deletingNoteId: string | null;
  /** Whether current instructor can modify a note */
  canModify: (note: InstructorStudentNote) => boolean;
}

// ============================================================
// Constants
// ============================================================

/** Stale time for queries (30 seconds) */
const STALE_TIME = 30_000;

/** Garbage collection time (5 minutes) */
const GC_TIME = 5 * 60 * 1000;

// ============================================================
// Hook
// ============================================================

/**
 * Hook for managing instructor student notes
 *
 * @example
 * ```tsx
 * const {
 *   notes,
 *   count,
 *   createNote,
 *   updateNote,
 *   deleteNote,
 *   isCreating,
 *   canModify,
 * } = useInstructorStudentNotes({ studentId: '123' });
 *
 * // Display notes count in tab badge
 * <Tab badge={count > 0 ? count : undefined}>Notes</Tab>
 *
 * // Create a new note
 * await createNote('Student needs extra practice with parking');
 *
 * // Edit/delete only if canModify returns true
 * {canModify(note) && <EditButton />}
 * ```
 */
export function useInstructorStudentNotes({
  studentId,
  enabled = true,
}: UseInstructorStudentNotesOptions): UseInstructorStudentNotesReturn {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const instructorId = user?.entityId ?? "";
  // Check if user has instructor role (entityId will be set for instructors)
  const isInstructor = !!user?.entityId && user?.role !== "STUDENT";

  // Whether queries should be enabled
  const queryEnabled = enabled && !!studentId && !!instructorId && isInstructor;

  // Fetch notes for student
  const notesQuery = useQuery({
    queryKey: instructorNoteQueryKeys.studentNotes(studentId),
    queryFn: () => getStudentNotes(instructorId, studentId),
    enabled: queryEnabled,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
  });

  // Fetch notes count (separate query for efficient badge updates)
  const countQuery = useQuery({
    queryKey: instructorNoteQueryKeys.studentNotesCount(studentId),
    queryFn: () => getStudentNotesCount(instructorId, studentId),
    enabled: queryEnabled,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
    placeholderData: 0,
  });

  // Create note mutation
  const createMutation = useMutation({
    mutationFn: (data: CreateNoteInput) => createStudentNote(instructorId, studentId, data),
    onSuccess: () => {
      // Invalidate both notes list and count
      queryClient.invalidateQueries({
        queryKey: instructorNoteQueryKeys.studentNotes(studentId),
      });
      queryClient.invalidateQueries({
        queryKey: instructorNoteQueryKeys.studentNotesCount(studentId),
      });
    },
  });

  // Update note mutation
  const updateMutation = useMutation({
    mutationFn: ({ noteId, data }: { noteId: string; data: UpdateNoteInput }) =>
      updateStudentNote(instructorId, studentId, noteId, data),
    onSuccess: () => {
      // Invalidate notes list (count stays the same)
      queryClient.invalidateQueries({
        queryKey: instructorNoteQueryKeys.studentNotes(studentId),
      });
    },
  });

  // Delete note mutation
  const deleteMutation = useMutation({
    mutationFn: (noteId: string) => deleteStudentNote(instructorId, studentId, noteId),
    onSuccess: () => {
      // Invalidate both notes list and count
      queryClient.invalidateQueries({
        queryKey: instructorNoteQueryKeys.studentNotes(studentId),
      });
      queryClient.invalidateQueries({
        queryKey: instructorNoteQueryKeys.studentNotesCount(studentId),
      });
    },
  });

  // Extract notes with stable reference
  const notes = useMemo(() => notesQuery.data ?? [], [notesQuery.data]);

  // Get count (fallback to notes length if count query not ready)
  const count = countQuery.data ?? notes.length;

  // Stable refetch function
  const refetch = useCallback(async () => {
    await Promise.all([notesQuery.refetch(), countQuery.refetch()]);
  }, [notesQuery, countQuery]);

  // Stable create function
  const handleCreateNote = useCallback(
    async (content: string): Promise<string> => {
      const result = await createMutation.mutateAsync({ content });
      return result.message;
    },
    [createMutation]
  );

  // Stable update function
  const handleUpdateNote = useCallback(
    async (noteId: string, content: string): Promise<string> => {
      const result = await updateMutation.mutateAsync({
        noteId,
        data: { content },
      });
      return result.message;
    },
    [updateMutation]
  );

  // Stable delete function
  const handleDeleteNote = useCallback(
    async (noteId: string): Promise<string> => {
      const message = await deleteMutation.mutateAsync(noteId);
      return message;
    },
    [deleteMutation]
  );

  // Check if current instructor can modify a note (only note creator can edit/delete)
  const canModify = useCallback(
    (note: InstructorStudentNote): boolean => {
      return note.instructor_id === instructorId;
    },
    [instructorId]
  );

  return {
    notes,
    count,
    isLoading: notesQuery.isLoading,
    isFetching: notesQuery.isFetching,
    error: notesQuery.error as Error | null,
    refetch,
    createNote: handleCreateNote,
    isCreating: createMutation.isPending,
    updateNote: handleUpdateNote,
    isUpdating: updateMutation.isPending,
    updatingNoteId: updateMutation.isPending
      ? ((updateMutation.variables as { noteId: string } | undefined)?.noteId ?? null)
      : null,
    deleteNote: handleDeleteNote,
    isDeleting: deleteMutation.isPending,
    deletingNoteId: deleteMutation.isPending
      ? ((deleteMutation.variables as string | undefined) ?? null)
      : null,
    canModify,
  };
}

export default useInstructorStudentNotes;
