"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Note, User } from "@/lib/peblo-data";
import { getSupabase, isSupabaseConfigured } from "@/src/lib/supabase.js";
import { ServiceError } from "@/src/lib/errors.js";
import { mapUserFromAuth } from "@/src/lib/noteMapper.js";
import {
  signIn as authSignIn,
  signUp as authSignUp,
  signOut as authSignOut,
} from "@/src/services/authService.js";
import {
  createNote as dbCreateNote,
  getNotes as dbGetNotes,
  updateNote as dbUpdateNote,
  deleteNote as dbDeleteNote,
  archiveNote as dbArchiveNote,
  shareNote as dbShareNote,
  getNoteByShareId,
} from "@/src/services/noteService.js";

type PebloDataContextValue = {
  user: User | null;
  notes: Note[];
  setNotes: React.Dispatch<React.SetStateAction<Note[]>>;
  authLoading: boolean;
  notesLoading: boolean;
  notesError: string | null;
  isAuthenticated: boolean;
  refreshNotes: (options?: { silent?: boolean }) => Promise<void>;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (name: string, email: string, password: string) => Promise<User>;
  signOut: () => Promise<void>;
  createNote: () => Promise<Note | null>;
  persistNote: (noteId: string, updates: Partial<Note>) => Promise<Note>;
  deleteNote: (noteId: string) => Promise<void>;
  archiveNote: (noteId: string, archived?: boolean) => Promise<Note>;
  shareNote: (noteId: string, shared?: boolean) => Promise<Note>;
  fetchSharedNote: (shareId: string) => Promise<Note | null>;
};

const PebloDataContext = createContext<PebloDataContextValue | null>(null);

const NOTES_EVENTS = new Set(["INITIAL_SESSION", "SIGNED_IN"]);

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ServiceError) return error.message;
  if (error instanceof Error) return error.message;
  return fallback;
}

export function PebloDataProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [authLoading, setAuthLoading] = useState(true);
  const [notesLoading, setNotesLoading] = useState(false);
  const [notesError, setNotesError] = useState<string | null>(null);

  const supabase = useMemo(() => {
    if (!isSupabaseConfigured()) return null;
    return getSupabase();
  }, []);

  const notesFetchId = useRef(0);
  const isFetchingNotes = useRef(false);

  const refreshNotes = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!supabase) return;

      const silent = options?.silent ?? false;
      const fetchId = ++notesFetchId.current;

      if (isFetchingNotes.current && silent) return;
      isFetchingNotes.current = true;

      if (!silent) setNotesLoading(true);
      setNotesError(null);

      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.user) {
          if (fetchId === notesFetchId.current) setNotes([]);
          return;
        }

        const data = await dbGetNotes({ includeArchived: true }, supabase);
        if (fetchId !== notesFetchId.current) return;
        setNotes(data);
      } catch (error) {
        if (fetchId !== notesFetchId.current) return;
        const message = getErrorMessage(error, "Failed to load notes");
        console.error("[peblo] getNotes:", error);
        setNotesError(message);
        setNotes([]);
      } finally {
        isFetchingNotes.current = false;
        if (fetchId === notesFetchId.current && !silent) {
          setNotesLoading(false);
        }
      }
    },
    [supabase],
  );

  const refreshNotesRef = useRef(refreshNotes);
  refreshNotesRef.current = refreshNotes;

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (process.env.NODE_ENV === "development") {
        console.debug("[peblo] auth event:", event);
      }

      if (session?.user) {
        setUser(mapUserFromAuth(session.user));
        if (NOTES_EVENTS.has(event)) {
          void refreshNotesRef.current();
        }
      } else {
        setUser(null);
        setNotes([]);
        setNotesError(null);
        setNotesLoading(false);
        notesFetchId.current += 1;
      }

      if (event === "INITIAL_SESSION") {
        setAuthLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!supabase) throw new ServiceError("Supabase is not configured", { status: 503 });
      const { user: signedInUser } = await authSignIn({ email, password }, supabase);
      if (!signedInUser) throw new ServiceError("Sign in failed", { status: 401 });
      setUser(signedInUser);
      return signedInUser;
    },
    [supabase],
  );

  const signUp = useCallback(
    async (name: string, email: string, password: string) => {
      if (!supabase) throw new ServiceError("Supabase is not configured", { status: 503 });
      const result = await authSignUp({ name, email, password }, supabase);
      if (result.needsEmailConfirmation) {
        throw new ServiceError(
          "Check your email to confirm your account, then sign in.",
          { code: "EMAIL_CONFIRMATION", status: 400 },
        );
      }
      if (!result.user) throw new ServiceError("Sign up failed", { status: 400 });
      setUser(result.user);
      return result.user;
    },
    [supabase],
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    notesFetchId.current += 1;
    await authSignOut(supabase);
    setUser(null);
    setNotes([]);
    setNotesError(null);
    setNotesLoading(false);
  }, [supabase]);

  const createNote = useCallback(async () => {
    if (!supabase) return null;
    setNotesError(null);
    try {
      const note = await dbCreateNote({}, supabase);
      setNotes((prev) => [note, ...prev]);
      return note;
    } catch (error) {
      const message = getErrorMessage(error, "Failed to create note");
      setNotesError(message);
      throw error;
    }
  }, [supabase]);

  const persistNote = useCallback(
    async (noteId: string, updates: Partial<Note>) => {
      if (!supabase) throw new ServiceError("Supabase is not configured", { status: 503 });
      const saved = await dbUpdateNote(noteId, updates, supabase);
      setNotes((prev) => prev.map((n) => (n.id === noteId ? saved : n)));
      return saved;
    },
    [supabase],
  );

  const deleteNote = useCallback(
    async (noteId: string) => {
      if (!supabase) return;
      await dbDeleteNote(noteId, supabase);
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
    },
    [supabase],
  );

  const archiveNote = useCallback(
    async (noteId: string, archived = true) => {
      if (!supabase) throw new ServiceError("Supabase is not configured", { status: 503 });
      const saved = await dbArchiveNote(noteId, archived, supabase);
      setNotes((prev) => prev.map((n) => (n.id === noteId ? saved : n)));
      return saved;
    },
    [supabase],
  );

  const shareNote = useCallback(
    async (noteId: string, shared = true) => {
      if (!supabase) throw new ServiceError("Supabase is not configured", { status: 503 });
      const saved = await dbShareNote(noteId, shared, supabase);
      setNotes((prev) => prev.map((n) => (n.id === noteId ? saved : n)));
      return saved;
    },
    [supabase],
  );

  const fetchSharedNote = useCallback(
    async (shareId: string) => {
      if (!supabase) return null;
      return getNoteByShareId(shareId, supabase);
    },
    [supabase],
  );

  const value = useMemo(
    () => ({
      user,
      notes,
      setNotes,
      authLoading,
      notesLoading,
      notesError,
      isAuthenticated: Boolean(user),
      refreshNotes,
      signIn,
      signUp,
      signOut,
      createNote,
      persistNote,
      deleteNote,
      archiveNote,
      shareNote,
      fetchSharedNote,
    }),
    [
      user,
      notes,
      authLoading,
      notesLoading,
      notesError,
      refreshNotes,
      signIn,
      signUp,
      signOut,
      createNote,
      persistNote,
      deleteNote,
      archiveNote,
      shareNote,
      fetchSharedNote,
    ],
  );

  return <PebloDataContext.Provider value={value}>{children}</PebloDataContext.Provider>;
}

export function usePebloData() {
  const ctx = useContext(PebloDataContext);
  if (!ctx) {
    throw new Error("usePebloData must be used within PebloDataProvider");
  }
  return ctx;
}

export { getErrorMessage, isSupabaseConfigured };
