import { ServiceError } from "./errors.js";

/** @param {string} url */
export function normalizeSupabaseUrl(url) {
  if (!url) return "";
  return url
    .trim()
    .replace(/\/rest\/v1\/?$/i, "")
    .replace(/\/+$/, "");
}

/**
 * Fast local session read — avoids extra round-trip from auth.getUser().
 * @param {import('@supabase/supabase-js').SupabaseClient} supabase
 */
export async function getSessionUserId(supabase) {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) throw error;

  const userId = session?.user?.id;
  if (!userId) {
    throw new ServiceError("Not authenticated", {
      code: "UNAUTHENTICATED",
      status: 401,
    });
  }

  return userId;
}

/** @param {unknown} error */
export function isMissingColumnError(error) {
  const message =
    error && typeof error === "object" && "message" in error
      ? String(error.message).toLowerCase()
      : String(error ?? "").toLowerCase();
  return (
    message.includes("column") &&
    (message.includes("does not exist") ||
      message.includes("could not find") ||
      message.includes("schema cache"))
  );
}

/**
 * @template T
 * @param {Promise<T>} promise
 * @param {number} ms
 * @param {string} label
 */
export function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => {
        reject(new ServiceError(`${label} timed out after ${ms}ms`, { code: "TIMEOUT", status: 408 }));
      }, ms);
    }),
  ]);
}
