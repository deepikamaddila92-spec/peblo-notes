import { getSupabase } from "../lib/supabase.js";
import { mapRowToNote, mapNoteToRow } from "../lib/noteMapper.js";
import { ServiceError, wrapSupabaseError } from "../lib/errors.js";
import {
  getSessionUserId,
  isMissingColumnError,
  withTimeout,
} from "../lib/db-utils.js";

const NOTES_TABLE = "notes";
const QUERY_TIMEOUT_MS = 15000;

/** Columns that exist in the minimal user schema */
const CORE_SELECT = "id, user_id, title, content, tags, archived, created_at";

/** Extra columns used by the UI (may be missing on older schemas) */
const EXTENDED_SELECT =
  "category, shared, share_id, ai_summary, action_items, ai_generated, updated_at";

/**
 * @param {import('@supabase/supabase-js').SupabaseClient} [client]
 */
function resolveClient(client) {
  return client ?? getSupabase();
}

/**
 * @param {import('@supabase/supabase-js').SupabaseClient} supabase
 * @param {string} userId
 * @param {Record<string, unknown>} row
 */
async function insertNoteRow(supabase, userId, row) {
  const fullRow = { user_id: userId, ...row };

  let { data, error } = await supabase
    .from(NOTES_TABLE)
    .insert(fullRow)
    .select("*")
    .single();

  if (error && isMissingColumnError(error)) {
    const minimal = {
      user_id: userId,
      title: fullRow.title ?? "Untitled Note",
      content: fullRow.content ?? "",
      tags: fullRow.tags ?? [],
      archived: fullRow.archived ?? false,
    };
    ({ data, error } = await supabase
      .from(NOTES_TABLE)
      .insert(minimal)
      .select("*")
      .single());
  }

  if (error) throw error;
  return mapRowToNote(data);
}

/**
 * @param {import('@supabase/supabase-js').SupabaseClient} supabase
 * @param {string} userId
 * @param {boolean} includeArchived
 */
async function fetchNotesForUser(supabase, userId, includeArchived) {
  const runQuery = async (selectColumns, orderColumn) => {
    let query = supabase
      .from(NOTES_TABLE)
      .select(selectColumns)
      .eq("user_id", userId)
      .order(orderColumn, { ascending: false });

    if (!includeArchived) {
      query = query.eq("archived", false);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []).map(mapRowToNote).filter((note) => note != null);
  };

  try {
    return await runQuery(`${CORE_SELECT}, ${EXTENDED_SELECT}`, "created_at");
  } catch (error) {
    if (!isMissingColumnError(error)) throw error;
  }

  try {
    return await runQuery(CORE_SELECT, "created_at");
  } catch (error) {
    if (!isMissingColumnError(error)) throw error;
    // Last resort if created_at ordering fails
    return await runQuery(CORE_SELECT, "id");
  }
}

export async function createNote(payload = {}, client) {
  const supabase = resolveClient(client);
  try {
    const userId = await getSessionUserId(supabase);
    return await withTimeout(
      insertNoteRow(supabase, userId, {
        title: payload.title ?? "Untitled Note",
        content: payload.content ?? "",
        tags: payload.tags ?? [],
        category: payload.category ?? "Work",
        archived: false,
        shared: false,
        share_id: null,
        ai_summary: null,
        action_items: [],
        ai_generated: false,
      }),
      QUERY_TIMEOUT_MS,
      "createNote",
    );
  } catch (error) {
    throw wrapSupabaseError(error, "Failed to create note");
  }
}

export async function getNotes(options = {}, client) {
  const supabase = resolveClient(client);
  const { includeArchived = true } = options;

  try {
    const userId = await getSessionUserId(supabase);
    return await withTimeout(
      fetchNotesForUser(supabase, userId, includeArchived),
      QUERY_TIMEOUT_MS,
      "getNotes",
    );
  } catch (error) {
    throw wrapSupabaseError(error, "Failed to fetch notes");
  }
}

export async function getNoteById(noteId, client) {
  const supabase = resolveClient(client);
  try {
    const userId = await getSessionUserId(supabase);
    const { data, error } = await supabase
      .from(NOTES_TABLE)
      .select("*")
      .eq("id", noteId)
      .eq("user_id", userId)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      throw new ServiceError("Note not found", { code: "NOT_FOUND", status: 404 });
    }
    return mapRowToNote(data);
  } catch (error) {
    throw wrapSupabaseError(error, "Failed to fetch note");
  }
}

export async function getNoteByShareId(shareId, client) {
  const supabase = resolveClient(client);
  try {
    let { data, error } = await supabase
      .from(NOTES_TABLE)
      .select(`${CORE_SELECT}, ${EXTENDED_SELECT}`)
      .eq("share_id", shareId)
      .eq("shared", true)
      .maybeSingle();

    if (error && isMissingColumnError(error)) {
      return null;
    }

    if (error) throw error;
    return data ? mapRowToNote(data) : null;
  } catch (error) {
    throw wrapSupabaseError(error, "Failed to fetch shared note");
  }
}

export async function updateNote(noteId, updates, client) {
  const supabase = resolveClient(client);
  try {
    const userId = await getSessionUserId(supabase);
    const row = mapNoteToRow(updates);

    let { data, error } = await supabase
      .from(NOTES_TABLE)
      .update(row)
      .eq("id", noteId)
      .eq("user_id", userId)
      .select("*")
      .single();

    if (error && isMissingColumnError(error)) {
      const safeRow = { ...row };
      delete safeRow.category;
      delete safeRow.shared;
      delete safeRow.share_id;
      delete safeRow.ai_summary;
      delete safeRow.action_items;
      delete safeRow.ai_generated;

      ({ data, error } = await supabase
        .from(NOTES_TABLE)
        .update(safeRow)
        .eq("id", noteId)
        .eq("user_id", userId)
        .select("*")
        .single());
    }

    if (error) throw error;
    if (!data) {
      throw new ServiceError("Note not found", { code: "NOT_FOUND", status: 404 });
    }
    return mapRowToNote(data);
  } catch (error) {
    throw wrapSupabaseError(error, "Failed to update note");
  }
}

export async function deleteNote(noteId, client) {
  const supabase = resolveClient(client);
  try {
    const userId = await getSessionUserId(supabase);
    const { data, error } = await supabase
      .from(NOTES_TABLE)
      .delete()
      .eq("id", noteId)
      .eq("user_id", userId)
      .select("id");

    if (error) throw error;
    if (!data?.length) {
      throw new ServiceError("Note not found", { code: "NOT_FOUND", status: 404 });
    }
    return { success: true };
  } catch (error) {
    throw wrapSupabaseError(error, "Failed to delete note");
  }
}

export async function archiveNote(noteId, archived = true, client) {
  return updateNote(noteId, { archived }, client);
}

export async function shareNote(noteId, shared = true, client) {
  const shareId = shared ? `pub_${Date.now()}` : null;
  try {
    return await updateNote(noteId, { shared, shareId }, client);
  } catch (error) {
    if (isMissingColumnError(error) || error instanceof ServiceError) {
      throw new ServiceError(
        "Sharing requires shared and share_id columns. Run supabase/setup.sql in your project.",
        { code: "SCHEMA_SHARE", status: 400, cause: error },
      );
    }
    throw error;
  }
}

export async function getDashboardStats(client) {
  const supabase = resolveClient(client);
  try {
    const userId = await getSessionUserId(supabase);
    const notes = await fetchNotesForUser(supabase, userId, true);

    const active = notes.filter((n) => !n.archived);
    const archived = notes.filter((n) => n.archived);
    const aiGenerated = notes.filter((n) => n.aiGenerated).length;

    const tagFreq = {};
    for (const note of notes) {
      for (const tag of note.tags ?? []) {
        tagFreq[tag] = (tagFreq[tag] || 0) + 1;
      }
    }

    const topTags = Object.entries(tagFreq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([tag, count]) => ({ tag, count }));

    const recentNotes = [...active]
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      )
      .slice(0, 4);

    return {
      totalNotes: notes.length,
      activeNotes: active.length,
      archivedNotes: archived.length,
      aiSummaries: aiGenerated,
      topTags,
      recentNotes,
      weeklyActivity: [3, 5, 2, 7, 4, 1, 3],
    };
  } catch (error) {
    throw wrapSupabaseError(error, "Failed to load dashboard stats");
  }
}
