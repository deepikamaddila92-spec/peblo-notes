"use client";

import { useState, type ReactNode } from "react";
import type { Note } from "@/lib/peblo-data";
import { tagColor } from "@/lib/peblo-data";

const timeAgo = (d: string | Date) => {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

function Skeleton({
  w = "100%",
  h = 16,
  r = 8,
  dark,
}: {
  w?: string;
  h?: number;
  r?: number;
  dark?: boolean;
}) {
  return (
    <div
      style={{
        width: w,
        height: h,
        borderRadius: r,
        background: dark
          ? "linear-gradient(90deg, rgba(255,255,255,0.06) 25%, rgba(255,255,255,0.12) 50%, rgba(255,255,255,0.06) 75%)"
          : "linear-gradient(90deg, #e8e8f0 25%, #f0f0f8 50%, #e8e8f0 75%)",
        backgroundSize: "200% 100%",
        animation: "shimmer 1.4s infinite",
      }}
    />
  );
}

function computeWeeklyActivity(notes: Note[]) {
  const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const counts = [0, 0, 0, 0, 0, 0, 0];
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 6);

  for (const note of notes) {
    const updated = new Date(note.updatedAt);
    if (Number.isNaN(updated.getTime()) || updated < start) continue;
    const jsDay = updated.getDay();
    const index = jsDay === 0 ? 6 : jsDay - 1;
    counts[index] += 1;
  }

  return {
    labels,
    counts,
    max: Math.max(...counts, 1),
    total: counts.reduce((sum, n) => sum + n, 0),
  };
}

function TagChip({ tag }: { tag: string }) {
  const color = tagColor(tag);
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        background: color + "22",
        color: color,
        border: `1px solid ${color}44`,
        borderRadius: 99,
        fontSize: 11,
        fontWeight: 600,
        padding: "3px 10px",
      }}
    >
      #{tag}
    </span>
  );
}

function StatCard({
  label,
  value,
  icon,
  color,
  dark,
  onClick,
  ariaLabel,
}: {
  label: string;
  value: ReactNode;
  icon: string;
  color: string;
  dark: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}) {
  const [hover, setHover] = useState(false);
  const interactive = Boolean(onClick);

  return (
    <div
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={ariaLabel ?? label}
      onClick={onClick}
      onKeyDown={(e) => {
        if (!interactive || !onClick) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        background: dark ? "rgba(255,255,255,0.05)" : "#fff",
        border: `1.5px solid ${
          hover && interactive ? color + "88" : dark ? "rgba(255,255,255,0.08)" : "#ede9fe"
        }`,
        borderRadius: 16,
        padding: "20px 24px",
        display: "flex",
        alignItems: "center",
        gap: 16,
        cursor: interactive ? "pointer" : "default",
        transform: hover && interactive ? "translateY(-3px)" : "none",
        boxShadow:
          hover && interactive
            ? `0 10px 28px ${color}33`
            : dark
              ? "none"
              : "0 2px 8px rgba(99,102,241,0.06)",
        transition: "transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease",
        outline: "none",
      }}
    >
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: 14,
          background: color + "22",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 22,
          transform: hover && interactive ? "scale(1.06)" : "scale(1)",
          transition: "transform 0.18s ease",
        }}
      >
        {icon}
      </div>
      <div>
        <p style={{ margin: 0, fontSize: 24, fontWeight: 800, color: dark ? "#e0e0f0" : "#1e1b4b" }}>
          {value}
        </p>
        <p style={{ margin: 0, fontSize: 12, color: dark ? "#808090" : "#6b7280", fontWeight: 600 }}>
          {label}
          {interactive ? " →" : ""}
        </p>
      </div>
    </div>
  );
}

function DashboardSkeleton({ dark }: { dark: boolean }) {
  const border = dark ? "rgba(255,255,255,0.08)" : "#ede9fe";
  const cardBg = dark ? "rgba(255,255,255,0.05)" : "#fff";

  return (
    <div style={{ padding: 28, overflowY: "auto", flex: 1 }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: 16,
          marginBottom: 28,
        }}
      >
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            style={{
              background: cardBg,
              border: `1.5px solid ${border}`,
              borderRadius: 16,
              padding: "20px 24px",
            }}
          >
            <Skeleton w="48px" h={48} r={14} dark={dark} />
            <div style={{ marginTop: 12 }}>
              <Skeleton w="40%" h={22} r={8} dark={dark} />
              <div style={{ marginTop: 8 }}>
                <Skeleton w="60%" h={12} r={6} dark={dark} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function RecentNoteRow({
  note,
  dark,
  border,
  c,
  sub,
  onOpen,
}: {
  note: Note;
  dark: boolean;
  border: string;
  c: string;
  sub: string;
  onOpen: () => void;
}) {
  const [hover, setHover] = useState(false);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        cursor: "pointer",
        padding: "10px 14px",
        borderRadius: 10,
        background: hover
          ? dark
            ? "rgba(99,102,241,0.15)"
            : "#ede9fe"
          : dark
            ? "rgba(255,255,255,0.04)"
            : "#f8f7ff",
        border: `1px solid ${hover ? "#6366f166" : border}`,
        transform: hover ? "translateX(4px)" : "none",
        transition: "all 0.18s ease",
      }}
    >
      <div>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: c }}>{note.title}</p>
        <p style={{ margin: 0, fontSize: 11, color: sub }}>{note.category}</p>
      </div>
      <span style={{ fontSize: 11, color: sub }}>{timeAgo(note.updatedAt)}</span>
    </div>
  );
}

function WeeklyActivityChart({
  notes,
  dark,
  border,
  c,
  sub,
  cardBg,
}: {
  notes: Note[];
  dark: boolean;
  border: string;
  c: string;
  sub: string;
  cardBg: string;
}) {
  const { labels, counts, max, total } = computeWeeklyActivity(notes);
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);
  const chartHeight = 120;

  return (
    <div
      style={{
        background: cardBg,
        border: `1.5px solid ${border}`,
        borderRadius: 16,
        padding: 24,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 20 }}>
        <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: c }}>Weekly Activity</h3>
        <span style={{ fontSize: 11, color: sub, fontWeight: 600 }}>{total} edits this week</span>
      </div>
      {total === 0 ? (
        <div style={{ textAlign: "center", padding: "24px 0", color: sub, fontSize: 13 }}>
          No note activity in the last 7 days
        </div>
      ) : (
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 10,
            height: chartHeight,
            padding: "0 4px",
          }}
        >
          {labels.map((day, i) => {
            const count = counts[i];
            const barHeight = Math.max(8, (count / max) * (chartHeight - 28));
            const isHovered = hoveredBar === i;
            return (
              <div
                key={day}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 6,
                  cursor: "default",
                }}
                onMouseEnter={() => setHoveredBar(i)}
                onMouseLeave={() => setHoveredBar(null)}
                title={`${day}: ${count} note${count === 1 ? "" : "s"}`}
              >
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: isHovered ? "#6366f1" : sub,
                    minHeight: 14,
                    opacity: count > 0 || isHovered ? 1 : 0,
                  }}
                >
                  {count > 0 ? count : isHovered ? "0" : ""}
                </span>
                <div
                  style={{
                    width: "100%",
                    maxWidth: 36,
                    background: isHovered
                      ? "linear-gradient(180deg, #a5b4fc, #6366f1)"
                      : "linear-gradient(180deg, #818cf8, #6366f1)",
                    borderRadius: "6px 6px 2px 2px",
                    height: barHeight,
                    opacity: count === 0 ? 0.25 : isHovered ? 1 : 0.7,
                    transition: "height 0.25s ease, opacity 0.2s ease, transform 0.2s ease",
                    transform: isHovered ? "scaleY(1.02)" : "scaleY(1)",
                    transformOrigin: "bottom",
                  }}
                />
                <span style={{ fontSize: 10, color: isHovered ? c : sub, fontWeight: 600 }}>{day}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export type DashboardNavigate = (
  page: "notes" | "archived" | "dashboard",
  noteId?: string,
) => void;

export default function Dashboard({
  notes,
  dark,
  loading,
  onNavigate,
}: {
  notes: Note[];
  dark: boolean;
  loading?: boolean;
  onNavigate: DashboardNavigate;
}) {
  if (loading) return <DashboardSkeleton dark={dark} />;

  const active = notes.filter((n) => !n.archived);
  const archived = notes.filter((n) => n.archived);
  const aiGenerated = notes.filter((n) => n.aiGenerated).length;

  const tagFreq: Record<string, number> = {};
  notes.forEach((n) =>
    n.tags.forEach((t) => {
      tagFreq[t] = (tagFreq[t] || 0) + 1;
    }),
  );
  const topTags = Object.entries(tagFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  const recentNotes = [...active]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 4);

  const c = dark ? "#e0e0f0" : "#1e1b4b";
  const sub = dark ? "#808090" : "#6b7280";
  const cardBg = dark ? "rgba(255,255,255,0.05)" : "#fff";
  const border = dark ? "rgba(255,255,255,0.08)" : "#ede9fe";

  return (
    <div style={{ padding: 28, overflowY: "auto", flex: 1 }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: 16,
          marginBottom: 28,
        }}
      >
        <StatCard
          label="Total Notes"
          value={notes.length}
          icon="📄"
          color="#6366f1"
          dark={dark}
          onClick={() => onNavigate("notes")}
          ariaLabel="View all notes"
        />
        <StatCard
          label="Active Notes"
          value={active.length}
          icon="✎"
          color="#10b981"
          dark={dark}
          onClick={() => onNavigate("notes")}
          ariaLabel="View active notes"
        />
        <StatCard
          label="Archived"
          value={archived.length}
          icon="◫"
          color="#f59e0b"
          dark={dark}
          onClick={() => onNavigate("archived")}
          ariaLabel="View archived notes"
        />
        <StatCard
          label="AI Summaries"
          value={aiGenerated}
          icon="⚡"
          color="#8b5cf6"
          dark={dark}
          onClick={() => onNavigate("notes")}
          ariaLabel="View notes with AI summaries"
        />
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: 24,
          marginBottom: 24,
        }}
      >
        <div
          style={{
            background: cardBg,
            border: `1.5px solid ${border}`,
            borderRadius: 16,
            padding: 24,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 16,
            }}
          >
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: c }}>Recently Edited</h3>
            {recentNotes.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate("notes")}
                style={{
                  background: "none",
                  border: "none",
                  color: "#6366f1",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                View all →
              </button>
            )}
          </div>
          {recentNotes.length === 0 ? (
            <div style={{ textAlign: "center", padding: "32px 16px", color: sub }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>✎</div>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>No notes yet</p>
              <p style={{ margin: "8px 0 0", fontSize: 12 }}>Create your first note to see it here</p>
              <button
                type="button"
                onClick={() => onNavigate("notes")}
                style={{
                  marginTop: 16,
                  background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                  color: "#fff",
                  border: "none",
                  borderRadius: 10,
                  padding: "10px 18px",
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                Go to Notes
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {recentNotes.map((n) => (
                <RecentNoteRow
                  key={n.id}
                  note={n}
                  dark={dark}
                  border={border}
                  c={c}
                  sub={sub}
                  onOpen={() => onNavigate("notes", n.id)}
                />
              ))}
            </div>
          )}
        </div>

        <WeeklyActivityChart notes={notes} dark={dark} border={border} c={c} sub={sub} cardBg={cardBg} />
      </div>

      <div
        style={{
          background: cardBg,
          border: `1.5px solid ${border}`,
          borderRadius: 16,
          padding: 24,
        }}
      >
        <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700, color: c }}>Most Used Tags</h3>
        {topTags.length === 0 ? (
          <div style={{ textAlign: "center", padding: "24px 16px", color: sub, fontSize: 13 }}>
            Add tags to your notes to see trends here
          </div>
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {topTags.map(([tag, count]) => (
              <TagPill key={tag} tag={tag} count={count} onClick={() => onNavigate("notes")} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function TagPill({ tag, count, onClick }: { tag: string; count: number; onClick: () => void }) {
  const [hover, setHover] = useState(false);
  const color = tagColor(tag);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 6,
        background: color + (hover ? "28" : "18"),
        border: `1px solid ${color}${hover ? "66" : "33"}`,
        borderRadius: 99,
        padding: "5px 14px",
        cursor: "pointer",
        transform: hover ? "translateY(-2px)" : "none",
        transition: "all 0.15s ease",
      }}
    >
      <TagChip tag={tag} />
      <span style={{ fontSize: 11, fontWeight: 700, color: color }}>{count}</span>
    </div>
  );
}
