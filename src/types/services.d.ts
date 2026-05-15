import type { Note, User } from "@/lib/peblo-data";
import type { SupabaseClient } from "@supabase/supabase-js";

declare module "@/src/services/authService.js" {
  export function signUp(
    params: { email: string; password: string; name?: string },
    client?: SupabaseClient,
  ): Promise<{
    user: User | null;
    session: unknown;
    needsEmailConfirmation: boolean;
  }>;
  export function signIn(
    params: { email: string; password: string },
    client?: SupabaseClient,
  ): Promise<{ user: User | null; session: unknown }>;
  export function signOut(client?: SupabaseClient): Promise<{ success: boolean }>;
  export function getCurrentUser(client?: SupabaseClient): Promise<User | null>;
}

declare module "@/src/services/noteService.js" {
  export function createNote(
    payload?: Partial<Note>,
    client?: SupabaseClient,
  ): Promise<Note>;
  export function getNotes(
    options?: { includeArchived?: boolean },
    client?: SupabaseClient,
  ): Promise<Note[]>;
  export function getNoteById(noteId: string, client?: SupabaseClient): Promise<Note>;
  export function getNoteByShareId(
    shareId: string,
    client?: SupabaseClient,
  ): Promise<Note | null>;
  export function updateNote(
    noteId: string,
    updates: Partial<Note>,
    client?: SupabaseClient,
  ): Promise<Note>;
  export function deleteNote(
    noteId: string,
    client?: SupabaseClient,
  ): Promise<{ success: boolean }>;
  export function archiveNote(
    noteId: string,
    archived?: boolean,
    client?: SupabaseClient,
  ): Promise<Note>;
  export function shareNote(
    noteId: string,
    shared?: boolean,
    client?: SupabaseClient,
  ): Promise<Note>;
  export function getDashboardStats(client?: SupabaseClient): Promise<unknown>;
}

declare module "@/src/lib/supabase.js" {
  import type { SupabaseClient } from "@supabase/supabase-js";
  export function getSupabase(): SupabaseClient;
  export function createSupabaseClient(options?: object): SupabaseClient;
  export function isSupabaseConfigured(): boolean;
}

declare module "@/src/lib/errors.js" {
  export class ServiceError extends Error {
    code: string;
    status: number;
    cause?: unknown;
  }
}
