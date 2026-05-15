import { createClient } from "@supabase/supabase-js";
import { assertSupabaseConfig, config, isSupabaseConfigured } from "./config.js";

/** @type {import('@supabase/supabase-js').SupabaseClient | null} */
let browserClient = null;

/**
 * Creates a new Supabase client (browser or server).
 * @param {import('@supabase/supabase-js').SupabaseClientOptions} [options]
 */
export function createSupabaseClient(options = {}) {
  const { url, anonKey } = assertSupabaseConfig();
  return createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
    ...options,
  });
}

/**
 * Singleton client for browser usage (PebloNotesApp and services).
 * On the server, returns a fresh client each call unless you pass a session.
 */
export function getSupabase() {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }

  if (typeof window === "undefined") {
    return createSupabaseClient();
  }

  if (!browserClient) {
    browserClient = createClient(config.supabase.url, config.supabase.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return browserClient;
}

/**
 * @param {import('@supabase/supabase-js').SupabaseClient} [client]
 */
export async function getAuthenticatedUser(client) {
  const supabase = client ?? getSupabase();
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();
  if (error) throw error;
  const user = session?.user;
  if (!user) {
    const err = new Error("Not authenticated");
    err.code = "UNAUTHENTICATED";
    throw err;
  }
  return user;
}

export { isSupabaseConfigured };
