/**
 * Maps between Supabase row shape (snake_case) and app Note shape (camelCase).
 */

const DEFAULT_CATEGORIES = ["Work", "Personal", "Learning", "Ideas", "Other"];

/**
 * @param {import('@supabase/supabase-js').User | null} user
 * @returns {{ id: string; name: string; email: string; avatar: string } | null}
 */
export function mapUserFromAuth(user) {
  if (!user) return null;
  const meta = user.user_metadata ?? {};
  const name =
    meta.full_name ||
    meta.name ||
    user.email?.split("@")[0] ||
    "User";
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return {
    id: user.id,
    name,
    email: user.email ?? "",
    avatar: meta.avatar ?? initials,
  };
}

/**
 * @param {Record<string, unknown>} row
 */
export function mapRowToNote(row) {
  if (!row) return null;
  const actionItems = row.action_items;
  return {
    id: row.id,
    title: row.title ?? "Untitled Note",
    content: row.content ?? "",
    tags: Array.isArray(row.tags) ? row.tags : [],
    category: DEFAULT_CATEGORIES.includes(row.category)
      ? row.category
      : "Other",
    archived: Boolean(row.archived),
    shared: Boolean(row.shared),
    shareId: row.share_id ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? row.created_at,
    aiSummary: row.ai_summary ?? null,
    actionItems: Array.isArray(actionItems) ? actionItems : [],
    aiGenerated: Boolean(row.ai_generated),
  };
}

/**
 * @param {Partial<{
 *   title: string;
 *   content: string;
 *   tags: string[];
 *   category: string;
 *   archived: boolean;
 *   shared: boolean;
 *   shareId: string | null;
 *   aiSummary: string | null;
 *   actionItems: string[];
 *   aiGenerated: boolean;
 * }>} note
 */
export function mapNoteToRow(note) {
  const row = {};
  if (note.title !== undefined) row.title = note.title;
  if (note.content !== undefined) row.content = note.content;
  if (note.tags !== undefined) row.tags = note.tags;
  if (note.category !== undefined) row.category = note.category;
  if (note.archived !== undefined) row.archived = note.archived;
  if (note.shared !== undefined) row.shared = note.shared;
  if (note.shareId !== undefined) row.share_id = note.shareId;
  if (note.aiSummary !== undefined) row.ai_summary = note.aiSummary;
  if (note.actionItems !== undefined) row.action_items = note.actionItems;
  if (note.aiGenerated !== undefined) row.ai_generated = note.aiGenerated;
  return row;
}
