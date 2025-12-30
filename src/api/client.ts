/**
 * API Client
 * Axios instance with interceptors for authentication and token refresh
 *
 * Features:
 * - Automatic token refresh on 401 errors
 * - Request queuing during token refresh to prevent race conditions
 * - Retry logic for race condition errors (409)
 * - Mobile-optimized with 30-day refresh tokens
 */

import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig, AxiosResponse } from "axios";
import Constants from "expo-constants";
import { tokenManager } from "./token-manager";
import { getCurrentLocale, t } from "@/i18n";
import { logger } from "@/utils/logger";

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

// Token refresh state - uses a promise-based mutex pattern
let refreshPromise: Promise<string> | null = null;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: Error) => void;
}> = [];

// Retry configuration for race condition handling
const REFRESH_MAX_RETRIES = 3;
const REFRESH_INITIAL_DELAY = 500; // ms

/**
 * Process queued requests after token refresh
 */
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
 * Sleep helper for retry delays
 */
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Perform token refresh with retry logic for race conditions
 * Uses exponential backoff when encountering race condition errors
 */
async function performTokenRefresh(
  apiUrl: string,
  retryCount: number = 0
): Promise<{ accessToken: string; refreshToken: string }> {
  const refreshToken = await tokenManager.getRefreshToken();
  if (!refreshToken) {
    throw new Error("No refresh token available");
  }

  try {
    // Call refresh endpoint with mobile client header
    const response = await axios.post(
      `${apiUrl}/accounts/refresh-token`,
      { refreshToken },
      {
        headers: {
          "Content-Type": "application/json",
          "X-Client-Type": "mobile",
        },
        timeout: 10000,
      }
    );

    // Handle different response structures
    const tokens = response.data?.data?.tokens || response.data;
    const accessToken = tokens.accessToken;
    const newRefreshToken = tokens.refreshToken;

    if (!accessToken || !newRefreshToken) {
      throw new Error("Invalid token refresh response");
    }

    return { accessToken, refreshToken: newRefreshToken };
  } catch (error) {
    // Handle race condition error from backend (409 Conflict)
    if (axios.isAxiosError(error) && error.response?.status === 409) {
      const errorCode = error.response.data?.error;

      if (errorCode === "REFRESH_TOKEN_RACE_CONDITION" && retryCount < REFRESH_MAX_RETRIES) {
        // Another request already used this token - wait and retry
        const delay = REFRESH_INITIAL_DELAY * Math.pow(2, retryCount);
        logger.warn(
          `Token refresh race condition, retrying in ${delay}ms (attempt ${retryCount + 1}/${REFRESH_MAX_RETRIES})`
        );
        await sleep(delay);

        // Get fresh token from storage (might have been updated by another request)
        const currentToken = await tokenManager.getAccessToken();
        if (currentToken) {
          // Token was refreshed by another request, use it
          const currentRefresh = await tokenManager.getRefreshToken();
          return { accessToken: currentToken, refreshToken: currentRefresh || "" };
        }

        // Still no token, retry refresh
        return performTokenRefresh(apiUrl, retryCount + 1);
      }
    }

    throw error;
  }
}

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

  // Response interceptor - handle token refresh with race condition protection
  client.interceptors.response.use(
    (response: AxiosResponse) => response,
    async (error: AxiosError) => {
      const originalRequest = error.config as InternalAxiosRequestConfig & {
        _retry?: boolean;
        _retryCount?: number;
      };

      // Handle 401 Unauthorized - token expired
      if (error.response?.status === 401 && !originalRequest._retry) {
        // If a refresh is already in progress, wait for it
        if (refreshPromise) {
          logger.debug("Token refresh already in progress, queuing request");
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

        // Create a new refresh promise that other requests can wait on
        refreshPromise = (async () => {
          try {
            logger.debug("Starting token refresh");
            const tokens = await performTokenRefresh(API_URL);

            await tokenManager.setTokens(tokens.accessToken, tokens.refreshToken);
            processQueue(null, tokens.accessToken);

            logger.debug("Token refresh successful");
            return tokens.accessToken;
          } catch (refreshError) {
            const errorToLog = refreshError ?? new Error("Unknown refresh error");
            logger.error("Token refresh failed", errorToLog);
            processQueue(refreshError as Error, null);
            // Clear tokens on refresh failure
            await tokenManager.clearAll();
            throw refreshError;
          } finally {
            refreshPromise = null;
          }
        })();

        try {
          const newToken = await refreshPromise;
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return client(originalRequest);
        } catch (refreshError) {
          return Promise.reject(refreshError);
        }
      }

      // Handle 409 Conflict (race condition) - retry the original request
      if (error.response?.status === 409) {
        const errorCode = (error.response.data as { error?: string })?.error;
        const retryCount = originalRequest._retryCount || 0;

        if (errorCode === "REFRESH_TOKEN_RACE_CONDITION" && retryCount < REFRESH_MAX_RETRIES) {
          originalRequest._retryCount = retryCount + 1;
          const delay = REFRESH_INITIAL_DELAY * Math.pow(2, retryCount);

          logger.warn(`Request got race condition, retrying in ${delay}ms`);
          await sleep(delay);

          // Get fresh token from storage
          const currentToken = await tokenManager.getAccessToken();
          if (currentToken) {
            originalRequest.headers.Authorization = `Bearer ${currentToken}`;
            return client(originalRequest);
          }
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
