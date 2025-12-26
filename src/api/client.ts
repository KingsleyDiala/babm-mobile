/**
 * API Client
 * Axios instance with interceptors for authentication and token refresh
 */

import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig, AxiosResponse } from "axios";
import Constants from "expo-constants";
import { tokenManager } from "./token-manager";
import { getCurrentLocale, t } from "@/i18n";

/**
 * SECURITY: Validate and normalize API URL
 * - Enforces HTTPS in production builds
 * - Allows HTTP only in development for local testing
 */
function getSecureApiUrl(): string {
  const configuredUrl =
    Constants.expoConfig?.extra?.apiUrl ||
    process.env.EXPO_PUBLIC_API_URL ||
    "http://localhost:8000/api/v1";

  // In development, allow HTTP for local testing
  if (__DEV__) {
    return configuredUrl;
  }

  // In production, enforce HTTPS
  if (configuredUrl.startsWith("http://") && !configuredUrl.includes("localhost")) {
    // Upgrade HTTP to HTTPS for non-localhost URLs in production
    const secureUrl = configuredUrl.replace("http://", "https://");
    return secureUrl;
  }

  return configuredUrl;
}

// Get secure API URL
const API_URL = getSecureApiUrl();

// Token refresh state
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: Error) => void;
}> = [];

const processQueue = (error: Error | null, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else if (token) {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

/**
 * Create the API client instance
 */
const createApiClient = (): AxiosInstance => {
  const client = axios.create({
    baseURL: API_URL,
    timeout: 30000,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      // Identify as mobile client so backend returns tokens in response body
      "X-Client-Type": "mobile",
    },
  });

  // Request interceptor - attach auth token and language header
  client.interceptors.request.use(
    async (config: InternalAxiosRequestConfig) => {
      // Add auth token
      const token = await tokenManager.getAccessToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      // Add language header for localized backend responses
      const locale = getCurrentLocale();
      config.headers["Accept-Language"] = locale;

      return config;
    },
    (error: AxiosError) => {
      return Promise.reject(error);
    }
  );

  // Response interceptor - handle token refresh
  client.interceptors.response.use(
    (response: AxiosResponse) => response,
    async (error: AxiosError) => {
      const originalRequest = error.config as InternalAxiosRequestConfig & {
        _retry?: boolean;
      };

      // If 401 and not already retrying
      if (error.response?.status === 401 && !originalRequest._retry) {
        if (isRefreshing) {
          // Queue the request until refresh completes
          return new Promise((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          })
            .then((token) => {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              return client(originalRequest);
            })
            .catch((err) => Promise.reject(err));
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
          const refreshToken = await tokenManager.getRefreshToken();
          if (!refreshToken) {
            throw new Error("No refresh token available");
          }

          // Call refresh endpoint
          const response = await axios.post(`${API_URL}/accounts/refresh-token`, {
            refreshToken,
          });

          const { accessToken, refreshToken: newRefreshToken } = response.data;

          await tokenManager.setTokens(accessToken, newRefreshToken);
          processQueue(null, accessToken);

          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return client(originalRequest);
        } catch (refreshError) {
          processQueue(refreshError as Error, null);
          // Clear tokens on refresh failure
          await tokenManager.clearAll();
          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      }

      return Promise.reject(error);
    }
  );

  return client;
};

// Export singleton instance
export const apiClient = createApiClient();

/**
 * API error helper
 */
export interface ApiError {
  message: string;
  statusCode: number;
  /** Error code from backend (e.g., ROLE_MISMATCH, INVALID_CREDENTIALS, RATE_LIMITED) */
  error?: string;
  errors?: Record<string, string[]>;
  /** Retry-After header value in seconds (for rate limiting) */
  retryAfter?: number;
}

export function isApiError(error: unknown): error is AxiosError<ApiError> {
  return axios.isAxiosError(error);
}

/**
 * Check if the error is a rate limit error (HTTP 429)
 */
export function isRateLimitError(error: unknown): boolean {
  return isApiError(error) && error.response?.status === 429;
}

/**
 * Get the retry-after time in seconds from a rate limit error
 * @returns Number of seconds to wait, or null if not available
 */
export function getRateLimitRetryAfter(error: unknown): number | null {
  if (!isApiError(error) || error.response?.status !== 429) {
    return null;
  }

  // Check Retry-After header (standard HTTP header)
  const retryAfterHeader = error.response.headers?.["retry-after"];
  if (retryAfterHeader) {
    const seconds = parseInt(retryAfterHeader, 10);
    if (!isNaN(seconds)) {
      return seconds;
    }
  }

  // Fallback to response body
  const retryAfterBody = error.response.data?.retryAfter;
  if (typeof retryAfterBody === "number") {
    return retryAfterBody;
  }

  // Default retry time if not specified
  return 60;
}

/**
 * Format rate limit error message with retry time
 * Uses i18n for localized messages
 */
function formatRateLimitMessage(retryAfter: number | null): string {
  if (retryAfter && retryAfter > 0) {
    const minutes = Math.ceil(retryAfter / 60);
    if (minutes > 1) {
      return t("errors.rateLimitMinutes", { minutes });
    }
    return t("errors.rateLimitSeconds", { seconds: retryAfter });
  }
  return t("errors.rateLimitGeneric");
}

export function getErrorMessage(error: unknown): string {
  if (isApiError(error)) {
    // Special handling for rate limit errors
    if (error.response?.status === 429) {
      const retryAfter = getRateLimitRetryAfter(error);
      return formatRateLimitMessage(retryAfter);
    }

    return error.response?.data?.message || error.message || t("errors.generic");
  }
  if (error instanceof Error) {
    return error.message;
  }
  return t("errors.generic");
}

export default apiClient;
