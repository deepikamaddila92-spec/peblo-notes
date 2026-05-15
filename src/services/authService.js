import { getSupabase } from "../lib/supabase.js";
import { mapUserFromAuth } from "../lib/noteMapper.js";
import { ServiceError, wrapSupabaseError } from "../lib/errors.js";

/**
 * @param {import('@supabase/supabase-js').SupabaseClient} [client]
 */
function resolveClient(client) {
  return client ?? getSupabase();
}

/**
 * Register a new user with email and password.
 * @param {{ email: string; password: string; name?: string }} params
 * @param {import('@supabase/supabase-js').SupabaseClient} [client]
 */
export async function signUp({ email, password, name }, client) {
  const supabase = resolveClient(client);
  try {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: name?.trim() || undefined,
          name: name?.trim() || undefined,
        },
      },
    });
    if (error) throw error;
    if (!data.user) {
      throw new ServiceError("Sign up failed — no user returned", {
        code: "SIGNUP_FAILED",
        status: 400,
      });
    }
    return {
      user: mapUserFromAuth(data.user),
      session: data.session,
      needsEmailConfirmation: !data.session,
    };
  } catch (error) {
    throw wrapSupabaseError(error, "Sign up failed");
  }
}

/**
 * Sign in with email and password.
 * @param {{ email: string; password: string }} params
 * @param {import('@supabase/supabase-js').SupabaseClient} [client]
 */
export async function signIn({ email, password }, client) {
  const supabase = resolveClient(client);
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw error;
    if (!data.user) {
      throw new ServiceError("Sign in failed", { code: "SIGNIN_FAILED", status: 401 });
    }
    return {
      user: mapUserFromAuth(data.user),
      session: data.session,
    };
  } catch (error) {
    throw wrapSupabaseError(error, "Sign in failed");
  }
}

/**
 * Sign out the current session.
 * @param {import('@supabase/supabase-js').SupabaseClient} [client]
 */
export async function signOut(client) {
  const supabase = resolveClient(client);
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    return { success: true };
  } catch (error) {
    throw wrapSupabaseError(error, "Sign out failed");
  }
}

/**
 * Returns the current session user, or null if logged out.
 * @param {import('@supabase/supabase-js').SupabaseClient} [client]
 */
export async function getCurrentUser(client) {
  const supabase = resolveClient(client);
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error) throw wrapSupabaseError(error, "Failed to get user");
  return mapUserFromAuth(user);
}

/**
 * Subscribe to auth state changes (login / logout / token refresh).
 * @param {(user: ReturnType<typeof mapUserFromAuth>) => void} callback
 * @param {import('@supabase/supabase-js').SupabaseClient} [client]
 */
export function onAuthStateChange(callback, client) {
  const supabase = resolveClient(client);
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(mapUserFromAuth(session?.user ?? null));
  });
  return subscription;
}
