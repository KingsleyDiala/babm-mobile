/**
 * Logger Utility
 * Centralized logging with environment-aware configuration
 * In production, logs can be sent to error tracking services
 * SECURITY: Automatically redacts sensitive data from logs
 */

type LogLevel = "debug" | "info" | "warn" | "error";

interface LogOptions {
  /** Additional context data to include with the log */
  context?: Record<string, unknown>;
  /** Whether to force logging even in production */
  force?: boolean;
}

/**
 * Control verbose logging (info/debug level)
 * Set to true to see all info/debug logs, false for cleaner console output
 * Errors are always logged regardless of this setting
 */
const VERBOSE_LOGGING = false;

/**
 * Sensitive data patterns to redact from logs
 * SECURITY: Prevents tokens, passwords, and other secrets from appearing in logs
 */
const SENSITIVE_PATTERNS = [
  /token/i,
  /password/i,
  /secret/i,
  /api[_-]?key/i,
  /auth/i,
  /bearer/i,
  /credential/i,
  /ssn/i,
  /credit[_-]?card/i,
  /device[_-]?id/i,
  /push[_-]?token/i,
];

class Logger {
  private isDevelopment: boolean;

  constructor() {
    this.isDevelopment = __DEV__;
  }

  /**
   * Check if a key contains sensitive data
   * SECURITY: Detects keys that might contain sensitive information
   */
  private isSensitiveKey(key: string): boolean {
    return SENSITIVE_PATTERNS.some((pattern) => pattern.test(key));
  }

  /**
   * Redact sensitive data from objects
   * SECURITY: Recursively removes sensitive data before logging
   */
  private redactSensitiveData(data: unknown): unknown {
    if (data === null || data === undefined) {
      return data;
    }

    if (typeof data === "string") {
      // Redact JWT tokens (format: xxx.yyy.zzz)
      if (data.length > 50 && /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(data)) {
        return "[REDACTED_JWT]";
      }
      // Redact long alphanumeric strings that might be tokens
      if (data.length > 30 && /^[A-Za-z0-9_-]{30,}$/.test(data)) {
        return "[REDACTED_TOKEN]";
      }
      // Redact Expo push tokens (format: ExponentPushToken[...])
      if (data.startsWith("ExponentPushToken[")) {
        return "[REDACTED_PUSH_TOKEN]";
      }
      return data;
    }

    if (Array.isArray(data)) {
      return data.map((item) => this.redactSensitiveData(item));
    }

    if (typeof data === "object") {
      const redacted: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(data)) {
        if (this.isSensitiveKey(key)) {
          redacted[key] = "[REDACTED]";
        } else {
          redacted[key] = this.redactSensitiveData(value);
        }
      }
      return redacted;
    }

    return data;
  }

  /**
   * Check if logging should occur based on environment and options
   */
  private shouldLog(level: LogLevel, options?: LogOptions): boolean {
    // Always log errors
    if (level === "error") {
      return true;
    }
    // Force logging overrides all settings
    if (options?.force === true) {
      return true;
    }
    // Warnings only logged when verbose logging is enabled
    if (level === "warn") {
      return VERBOSE_LOGGING;
    }
    // Debug/info only in development with verbose logging enabled
    return this.isDevelopment && VERBOSE_LOGGING;
  }

  /**
   * Format log message with optional context
   * SECURITY: Redacts sensitive data before formatting
   */
  private formatMessage(message: string, context?: Record<string, unknown>): string {
    if (!context || Object.keys(context).length === 0) {
      return message;
    }
    const redactedContext = this.redactSensitiveData(context);
    return `${message} | Context: ${JSON.stringify(redactedContext)}`;
  }

  /**
   * Debug level logging - development only
   * @example logger.debug("User clicked button", { userId: "123" })
   */
  debug(message: string, options?: LogOptions): void {
    if (this.shouldLog("debug", options)) {
      const formatted = this.formatMessage(message, options?.context);
      // eslint-disable-next-line no-console
      console.log(`[DEBUG] ${formatted}`);
    }
  }

  /**
   * Info level logging - development only
   * @example logger.info("Profile loaded successfully")
   */
  info(message: string, options?: LogOptions): void {
    if (this.shouldLog("info", options)) {
      const formatted = this.formatMessage(message, options?.context);
      // eslint-disable-next-line no-console
      console.log(`[INFO] ${formatted}`);
    }
  }

  /**
   * Warning level logging - always logged
   * @example logger.warn("Failed to refresh token, using cached data")
   */
  warn(message: string, options?: LogOptions): void {
    if (this.shouldLog("warn", options)) {
      const formatted = this.formatMessage(message, options?.context);
      console.warn(`[WARN] ${formatted}`);
    }
  }

  /**
   * Error level logging - always logged
   * In production, this should be sent to error tracking service
   * @example logger.error("API request failed", error, { context: { endpoint: "/api/users" } })
   */
  error(message: string, error?: unknown, options?: LogOptions): void {
    if (this.shouldLog("error", options)) {
      // Handle null/undefined errors gracefully
      let errorContext: Record<string, unknown> = {};

      if (error !== null && error !== undefined) {
        // Check if it's an Error instance or error-like object (has message property)
        const errorObj = error as Record<string, unknown>;

        if (error instanceof Error) {
          // Standard Error object
          errorContext = { error: error.message };
        } else if (typeof errorObj.message === "string") {
          // Error-like object with message property
          errorContext = { error: errorObj.message };
        } else if (typeof errorObj.response === "object" && errorObj.response !== null) {
          // Axios error - extract response data
          const response = errorObj.response as Record<string, unknown>;
          const data = response.data as Record<string, unknown> | undefined;
          const errorMessage = data?.message || response.statusText || "Request failed";
          errorContext = {
            error: errorMessage,
            status: response.status,
          };
        } else if (typeof error === "string") {
          // Plain string error
          errorContext = { error };
        } else {
          // Try to extract any useful info, fallback to JSON stringify
          try {
            const stringified = JSON.stringify(error);
            errorContext = { error: stringified !== "{}" ? stringified : "Unknown error" };
          } catch {
            errorContext = { error: "Unknown error (non-serializable)" };
          }
        }
      }

      // Skip logging if only message with no meaningful error context
      const allContext = { ...errorContext, ...options?.context };
      const formatted = this.formatMessage(message, allContext);
      // Only log if we have something meaningful
      if (Object.keys(allContext).length > 0 || message) {
        console.error(`[ERROR] ${formatted}`);
      }

      // TODO: In production, send to error tracking service (Sentry, etc.)
      // if (!this.isDevelopment) {
      //   sendToErrorTracking(message, error, allContext);
      // }
    }
  }

  /**
   * Log push notification events
   */
  notification(event: string, data?: Record<string, unknown>): void {
    this.info(`Push Notification: ${event}`, { context: data });
  }

  /**
   * Log authentication events
   */
  auth(event: string, data?: Record<string, unknown>): void {
    this.info(`Auth: ${event}`, { context: data });
  }

  /**
   * Log API requests/responses
   */
  api(method: string, endpoint: string, status?: number, data?: Record<string, unknown>): void {
    const message = `API ${method} ${endpoint}${status ? ` - ${status}` : ""}`;
    this.debug(message, { context: data });
  }

  /**
   * Log security events (e.g., auth failures, suspicious activity)
   * SECURITY: Always logged with redaction, can be sent to monitoring in production
   */
  security(event: string, metadata?: Record<string, unknown>): void {
    const redactedMetadata = metadata
      ? (this.redactSensitiveData(metadata) as Record<string, unknown>)
      : {};
    const formatted = `[SECURITY] ${event}${Object.keys(redactedMetadata).length > 0 ? ` | ${JSON.stringify(redactedMetadata)}` : ""}`;
    console.warn(formatted);

    // TODO: In production, send to security monitoring service (e.g., Sentry, DataDog)
    // if (!this.isDevelopment) {
    //   sendToSecurityMonitoring(event, redactedMetadata);
    // }
  }
}

// Export singleton instance
export const logger = new Logger();

export default logger;
