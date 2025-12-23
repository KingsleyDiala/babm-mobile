/**
 * Token Manager
 * Secure storage for JWT tokens using expo-secure-store
 */

import * as SecureStore from "expo-secure-store";

const ACCESS_TOKEN_KEY = "ba_access_token";
const REFRESH_TOKEN_KEY = "ba_refresh_token";
const USER_DATA_KEY = "ba_user_data";

export interface StoredUserData {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  userType: "student" | "instructor";
}

/**
 * Token Manager for secure token storage and retrieval
 */
export const tokenManager = {
  /**
   * Store access token
   */
  async setAccessToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, token);
  },

  /**
   * Get access token
   */
  async getAccessToken(): Promise<string | null> {
    return await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
  },

  /**
   * Store refresh token
   */
  async setRefreshToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token);
  },

  /**
   * Get refresh token
   */
  async getRefreshToken(): Promise<string | null> {
    return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  },

  /**
   * Store both tokens at once
   */
  async setTokens(accessToken: string, refreshToken: string): Promise<void> {
    await Promise.all([this.setAccessToken(accessToken), this.setRefreshToken(refreshToken)]);
  },

  /**
   * Get both tokens
   */
  async getTokens(): Promise<{
    accessToken: string | null;
    refreshToken: string | null;
  }> {
    const [accessToken, refreshToken] = await Promise.all([
      this.getAccessToken(),
      this.getRefreshToken(),
    ]);
    return { accessToken, refreshToken };
  },

  /**
   * Store user data
   */
  async setUserData(userData: StoredUserData): Promise<void> {
    await SecureStore.setItemAsync(USER_DATA_KEY, JSON.stringify(userData));
  },

  /**
   * Get user data
   */
  async getUserData(): Promise<StoredUserData | null> {
    const data = await SecureStore.getItemAsync(USER_DATA_KEY);
    if (!data) return null;
    try {
      return JSON.parse(data) as StoredUserData;
    } catch {
      return null;
    }
  },

  /**
   * Clear all tokens and user data (logout)
   */
  async clearAll(): Promise<void> {
    await Promise.all([
      SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
      SecureStore.deleteItemAsync(USER_DATA_KEY),
    ]);
  },

  /**
   * Check if user has valid tokens stored
   */
  async hasValidSession(): Promise<boolean> {
    const accessToken = await this.getAccessToken();
    return accessToken !== null;
  },
};

export default tokenManager;
