/**
 * Log Collector Utility
 * Circular buffer for collecting recent error logs for issue reports
 */

/**
 * Maximum number of logs to keep in the buffer
 */
const MAX_LOGS = 50;

/**
 * Maximum length of a single log entry
 */
const MAX_LOG_LENGTH = 500;

/**
 * Throttle interval for duplicate error messages (ms)
 */
const ERROR_THROTTLE_MS = 1000;

/**
 * Log entry structure
 */
interface LogEntry {
  timestamp: string;
  level: "error" | "warn" | "info";
  message: string;
}

/**
 * Circular buffer to store recent logs
 */
class LogCollector {
  private logs: LogEntry[] = [];
  private originalConsoleError: typeof console.error;
  private originalConsoleWarn: typeof console.warn;
  private isCapturing: boolean = false;

  /**
   * Patterns to match sensitive data that should be redacted
   */
  private static readonly SENSITIVE_PATTERNS = [
    /password[=:]\s*\S+/gi,
    /token[=:]\s*["']?\S+["']?/gi,
    /secret[=:]\s*\S+/gi,
    /api[_-]?key[=:]\s*\S+/gi,
    /bearer\s+\S+/gi,
    /authorization[=:]\s*\S+/gi,
    /"password"\s*:\s*"[^"]+"/gi,
    /"token"\s*:\s*"[^"]+"/gi,
    /"accessToken"\s*:\s*"[^"]+"/gi,
    /"refreshToken"\s*:\s*"[^"]+"/gi,
  ];

  /**
   * Throttle map to prevent high-frequency duplicate errors
   * Key: first 100 chars of message, Value: timestamp of last log
   */
  private errorThrottle = new Map<string, number>();

  constructor() {
    this.originalConsoleError = console.error;
    this.originalConsoleWarn = console.warn;
  }

  /**
   * Sanitize a message by redacting sensitive data patterns
   * @param message - The message to sanitize
   * @returns Sanitized message with sensitive data redacted
   */
  private sanitizeMessage(message: string): string {
    let sanitized = message;
    for (const pattern of LogCollector.SENSITIVE_PATTERNS) {
      sanitized = sanitized.replace(pattern, "[REDACTED]");
    }
    return sanitized;
  }

  /**
   * Check if an error message should be logged based on throttling
   * Prevents high-frequency duplicate errors from impacting performance
   * @param message - The message to check
   * @returns true if the message should be logged
   */
  private shouldLogError(message: string): boolean {
    const key = message.slice(0, 100); // Use first 100 chars as key
    const now = Date.now();
    const lastLogged = this.errorThrottle.get(key) || 0;

    if (now - lastLogged < ERROR_THROTTLE_MS) {
      return false;
    }

    this.errorThrottle.set(key, now);

    // Clean up old entries periodically to prevent memory leaks
    if (this.errorThrottle.size > 100) {
      const cutoff = now - ERROR_THROTTLE_MS * 2;
      for (const [k, time] of this.errorThrottle.entries()) {
        if (time < cutoff) this.errorThrottle.delete(k);
      }
    }

    return true;
  }

  /**
   * Start capturing console errors and warnings
   * Call this once during app initialization
   */
  startCapturing(): void {
    if (this.isCapturing) return;
    this.isCapturing = true;

    // Override console.error
    console.error = (...args: unknown[]) => {
      this.addLog("error", args);
      this.originalConsoleError.apply(console, args);
    };

    // Override console.warn
    console.warn = (...args: unknown[]) => {
      this.addLog("warn", args);
      this.originalConsoleWarn.apply(console, args);
    };
  }

  /**
   * Stop capturing logs and restore original console methods
   */
  stopCapturing(): void {
    if (!this.isCapturing) return;
    this.isCapturing = false;
    console.error = this.originalConsoleError;
    console.warn = this.originalConsoleWarn;
  }

  /**
   * Add a log entry to the buffer
   */
  private addLog(level: LogEntry["level"], args: unknown[]): void {
    const rawMessage = args
      .map((arg) => {
        if (arg instanceof Error) {
          return `${arg.name}: ${arg.message}`;
        }
        if (typeof arg === "object") {
          try {
            return JSON.stringify(arg);
          } catch {
            return String(arg);
          }
        }
        return String(arg);
      })
      .join(" ");

    // Sanitize sensitive data before storing
    const sanitizedMessage = this.sanitizeMessage(rawMessage);

    // Apply throttling for error messages to prevent high-frequency duplicates
    if (level === "error" && !this.shouldLogError(sanitizedMessage)) {
      return;
    }

    // Truncate if too long
    const truncatedMessage =
      sanitizedMessage.length > MAX_LOG_LENGTH
        ? sanitizedMessage.substring(0, MAX_LOG_LENGTH) + "..."
        : sanitizedMessage;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message: truncatedMessage,
    };

    // Add to buffer (circular - remove oldest if at capacity)
    this.logs.push(entry);
    if (this.logs.length > MAX_LOGS) {
      this.logs.shift();
    }
  }

  /**
   * Manually add an error log
   * Useful for catching errors that don't go through console.error
   */
  logError(message: string, error?: Error): void {
    const fullMessage = error ? `${message}: ${error.message}` : message;
    this.addLog("error", [fullMessage]);
  }

  /**
   * Manually add a warning log
   */
  logWarning(message: string): void {
    this.addLog("warn", [message]);
  }

  /**
   * Manually add an info log
   */
  logInfo(message: string): void {
    this.addLog("info", [message]);
  }

  /**
   * Get recent logs as formatted strings for issue reports
   * @param count - Number of logs to return (default: all)
   * @returns Array of formatted log strings
   */
  getRecentLogs(count?: number): string[] {
    const logsToReturn = count ? this.logs.slice(-count) : this.logs;
    return logsToReturn.map(
      (log) => `[${log.timestamp}] [${log.level.toUpperCase()}] ${log.message}`
    );
  }

  /**
   * Get only error logs
   * @param count - Number of logs to return
   * @returns Array of formatted error log strings
   */
  getErrorLogs(count?: number): string[] {
    const errorLogs = this.logs.filter((log) => log.level === "error");
    const logsToReturn = count ? errorLogs.slice(-count) : errorLogs;
    return logsToReturn.map((log) => `[${log.timestamp}] ${log.message}`);
  }

  /**
   * Get log entries as objects
   * @returns Array of log entry objects
   */
  getLogEntries(): LogEntry[] {
    return [...this.logs];
  }

  /**
   * Clear all logs
   */
  clear(): void {
    this.logs = [];
  }

  /**
   * Get the number of logs in the buffer
   */
  get count(): number {
    return this.logs.length;
  }
}

// Export singleton instance
export const logCollector = new LogCollector();

export default logCollector;
