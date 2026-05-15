/**
 * Centralized environment configuration.
 * Server-only keys are undefined in the browser — never expose GEMINI_API_KEY client-side.
 */

function requireEnv(name, value) {
  if (!value || String(value).trim() === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function normalizeSupabaseUrl(url) {
  if (!url) return "";
  return url
    .trim()
    .replace(/\/rest\/v1\/?$/i, "")
    .replace(/\/+$/, "");
}

export const config = {
  supabase: {
    url: normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""),
    anonKey: (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim(),
  },
  gemini: {
    apiKey: process.env.GEMINI_API_KEY ?? "",
    model: process.env.GEMINI_MODEL ?? "gemini-2.0-flash",
    apiBase:
      process.env.GEMINI_API_BASE ??
      "https://generativelanguage.googleapis.com/v1beta",
  },
  app: {
    publicUrl: process.env.NEXT_PUBLIC_APP_URL ?? "",
  },
};

export function assertSupabaseConfig() {
  requireEnv("NEXT_PUBLIC_SUPABASE_URL", config.supabase.url);
  requireEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", config.supabase.anonKey);
  return config.supabase;
}

export function assertGeminiConfig() {
  requireEnv("GEMINI_API_KEY", config.gemini.apiKey);
  return config.gemini;
}

export function isSupabaseConfigured() {
  return Boolean(config.supabase.url && config.supabase.anonKey);
}

export function isGeminiConfigured() {
  return Boolean(config.gemini.apiKey);
}
