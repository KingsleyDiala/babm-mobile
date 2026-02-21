/**
 * File API
 * Generic file upload functionality
 */

import { apiClient } from "./client";

// ============================================
// TYPES
// ============================================

/** File data from image/document picker */
export interface PickedFile {
  uri: string;
  name: string;
  type: string;
}

/** Response from file upload endpoint */
interface FileUploadApiResponse {
  success: boolean;
  message: string;
  data: {
    file: {
      id: string;
      url?: string;
      original_name?: string;
    };
  };
}

/** Return type for uploadFile */
export interface UploadedFile {
  id: string;
  url?: string;
  originalName?: string;
}

// ============================================
// API FUNCTIONS
// ============================================

/**
 * Upload a file to the server
 * @param file - File to upload (from image/document picker)
 * @param options - Upload options
 * @returns Uploaded file info including ID
 */
export const uploadFile = async (
  file: PickedFile,
  options?: { private?: boolean }
): Promise<UploadedFile> => {
  const formData = new FormData();
  formData.append("file", {
    uri: file.uri,
    name: file.name,
    type: file.type,
  } as unknown as Blob);

  if (options?.private) {
    formData.append("private", "true");
  }

  const response = await apiClient.post<FileUploadApiResponse>(
    "/fahrschule/files/upload",
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
    }
  );

  return {
    id: response.data.data.file.id,
    url: response.data.data.file.url,
    originalName: response.data.data.file.original_name,
  };
};

/**
 * File API endpoints object
 */
export const fileApi = {
  uploadFile,
};

export default fileApi;
