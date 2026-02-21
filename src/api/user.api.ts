/**
 * User API
 * Handles admin/user profile-related API calls
 */

import { apiClient } from "./client";
import type { ImagePickerFile } from "./instructor.api";

/**
 * Update user profile image
 * @param id - User ID (entityId for admin users)
 * @param image - Image file from image picker
 * @returns Updated user data
 */
export const updateUserProfileImage = async (
  id: string,
  image: ImagePickerFile
): Promise<unknown> => {
  const formData = new FormData();
  formData.append("new_image", {
    uri: image.uri,
    name: image.name,
    type: image.type,
  } as unknown as Blob);

  const response = await apiClient.patch(`/users/${id}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};
