/**
 * Normalized service-layer error for consistent handling in UI and API routes.
 */
export class ServiceError extends Error {
  /**
   * @param {string} message
   * @param {{ code?: string; status?: number; cause?: unknown }} [options]
   */
  constructor(message, options = {}) {
    super(message);
    this.name = "ServiceError";
    this.code = options.code ?? "SERVICE_ERROR";
    this.status = options.status ?? 500;
    this.cause = options.cause;
  }
}

/**
 * @param {unknown} error
 * @param {string} fallback
 */
export function wrapSupabaseError(error, fallback = "Database operation failed") {
  if (error instanceof ServiceError) return error;
  const message =
    error && typeof error === "object" && "message" in error
      ? String(error.message)
      : fallback;
  const code =
    error && typeof error === "object" && "code" in error
      ? String(error.code)
      : "SUPABASE_ERROR";
  return new ServiceError(message, { code, cause: error });
}
