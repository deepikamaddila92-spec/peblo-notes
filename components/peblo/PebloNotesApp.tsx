"use client";

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  createContext,
  useContext,
  type ReactNode,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { Note, User } from "@/lib/peblo-data";
import { CATEGORIES, tagColor } from "@/lib/peblo-data";
import {
  PebloDataProvider,
  usePebloData,
  getErrorMessage,
  isSupabaseConfigured,
} from "@/components/peblo/PebloDataContext";
import Dashboard from "@/components/peblo/Dashboard";

const formatDate = (d: string | Date) =>
  new Date(d).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const timeAgo = (d: string | Date) => {
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

type ToastFn = (msg: string, type?: "success" | "error" | "info") => void;
const ToastContext = createContext<ToastFn | null>(null);
let toastId = 0;

function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<
    { id: number; msg: string; type: "success" | "error" | "info" }[]
  >([]);
  const add = useCallback<ToastFn>((msg, type = "success") => {
    const id = ++toastId;
    setToasts((t) => [...t, { id, msg, type }]);
    setTimeout(
      () => setToasts((t) => t.filter((x) => x.id !== id)),
      3500,
    );
  }, []);
  return (
    <ToastContext.Provider value={add}>
      {children}
      <div
        style={{
          position: "fixed",
          bottom: 24,
          right: 24,
          zIndex: 9999,
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            style={{
              background:
                t.type === "success"
                  ? "#4ade80"
                  : t.type === "error"
                    ? "#f87171"
                    : "#818cf8",
              color: "#0f172a",
              padding: "10px 18px",
              borderRadius: 10,
              fontWeight: 600,
              fontSize: 13,
              boxShadow: "0 4px 20px rgba(0,0,0,0.18)",
              animation: "slideUp 0.3s ease",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            {t.type === "success" ? "✓" : t.type === "error" ? "✕" : "ℹ"}{" "}
            {t.msg}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function useToast(): ToastFn {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}

function Button({
  children,
  variant = "primary",
  onClick,
  disabled,
  style,
  small,
  type = "button",
}: {
  children: ReactNode;
  variant?: "primary" | "ghost" | "danger" | "secondary" | "dark";
  onClick?: () => void;
  disabled?: boolean;
  style?: React.CSSProperties;
  small?: boolean;
  type?: "button" | "submit";
}) {
  const base: React.CSSProperties = {
    border: "none",
    borderRadius: 10,
    cursor: disabled ? "not-allowed" : "pointer",
    fontWeight: 600,
    fontSize: small ? 12 : 14,
    transition: "all 0.18s",
    padding: small ? "6px 14px" : "10px 20px",
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    opacity: disabled ? 0.5 : 1,
    ...style,
  };
  const variants: Record<string, React.CSSProperties> = {
    primary: {
      background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
      color: "#fff",
      boxShadow: "0 2px 12px rgba(99,102,241,0.35)",
    },
    ghost: {
      background: "transparent",
      color: "#6366f1",
      border: "1.5px solid #6366f1",
    },
    danger: {
      background: "linear-gradient(135deg, #ef4444, #f87171)",
      color: "#fff",
    },
    secondary: {
      background: "rgba(99,102,241,0.1)",
      color: "#6366f1",
      border: "none",
    },
    dark: { background: "#1e1b4b", color: "#e0e0f0", border: "none" },
  };
  return (
    <button
      type={type}
      style={{ ...base, ...variants[variant] }}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

function Input({
  value,
  onChange,
  placeholder,
  style,
  type = "text",
  onKeyDown,
}: {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  style?: React.CSSProperties;
  type?: string;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      onKeyDown={onKeyDown}
      style={{
        padding: "9px 14px",
        borderRadius: 10,
        border: "1.5px solid #e0e0f4",
        fontSize: 14,
        outline: "none",
        background: "rgba(255,255,255,0.8)",
        width: "100%",
        transition: "border 0.15s",
        color: "inherit",
        ...style,
      }}
    />
  );
}

function TagChip({
  tag,
  onRemove,
}: {
  tag: string;
  onRemove?: () => void;
}) {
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
      #{tag}{" "}
      {onRemove && (
        <span
          role="button"
          tabIndex={0}
          onClick={onRemove}
          onKeyDown={(e) => e.key === "Enter" && onRemove()}
          style={{ cursor: "pointer", opacity: 0.6 }}
        >
          ×
        </span>
      )}
    </span>
  );
}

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

function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      role="presentation"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15,14,26,0.6)",
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backdropFilter: "blur(4px)",
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "#fff",
          borderRadius: 20,
          padding: 32,
          width: "min(520px, 90vw)",
          maxHeight: "80vh",
          overflowY: "auto",
          boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 20,
          }}
        >
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#1e1b4b" }}>
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              fontSize: 22,
              color: "#6b7280",
            }}
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function LandingPage({
  onNavigate,
}: {
  onNavigate: (p: "login" | "signup") => void;
}) {
  const features = [
    {
      icon: "✦",
      title: "Smart Notes",
      desc: "Create, edit, and organise notes with rich tagging and categories.",
    },
    {
      icon: "⚡",
      title: "AI Summaries",
      desc: "Generate summaries, extract action items, and suggest titles with one click.",
    },
    {
      icon: "🔍",
      title: "Instant Search",
      desc: "Find any note instantly with full-text search and tag filtering.",
    },
    {
      icon: "🔗",
      title: "Public Sharing",
      desc: "Share notes publicly with a unique link — no login required to read.",
    },
    {
      icon: "📊",
      title: "Insights Dashboard",
      desc: "Track your productivity with weekly stats and AI usage analytics.",
    },
    {
      icon: "🔒",
      title: "Secure by Default",
      desc: "JWT auth, protected routes, and privacy-first architecture.",
    },
  ];
  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "linear-gradient(135deg, #0f0e1a 0%, #1e1b4b 50%, #0f0e1a 100%)",
        color: "#e0e0f0",
        fontFamily: "'Inter', sans-serif",
      }}
    >
      <nav
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "20px 60px",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 18,
              fontWeight: 800,
            }}
          >
            P
          </div>
          <span
            style={{
              fontSize: 20,
              fontWeight: 800,
              background: "linear-gradient(135deg, #818cf8, #c084fc)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            Peblo Notes
          </span>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <Button
            variant="ghost"
            onClick={() => onNavigate("login")}
            style={{ borderColor: "#818cf8", color: "#818cf8" }}
          >
            Login
          </Button>
          <Button variant="primary" onClick={() => onNavigate("signup")}>
            Get Started
          </Button>
        </div>
      </nav>

      <div
        style={{
          textAlign: "center",
          padding: "100px 20px 80px",
          maxWidth: 800,
          margin: "0 auto",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            background: "rgba(99,102,241,0.15)",
            border: "1px solid rgba(99,102,241,0.3)",
            borderRadius: 99,
            padding: "6px 16px",
            fontSize: 12,
            fontWeight: 600,
            color: "#818cf8",
            marginBottom: 24,
          }}
        >
          ✦ AI-Powered · Built for Peblo Challenge
        </div>
        <h1
          style={{
            fontSize: "clamp(36px, 6vw, 64px)",
            fontWeight: 800,
            lineHeight: 1.1,
            margin: "0 0 24px",
            background: "linear-gradient(135deg, #fff 40%, #818cf8 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          AI-Powered Collaborative
          <br />
          Notes Workspace
        </h1>
        <p
          style={{
            fontSize: 18,
            color: "#a0a0c0",
            maxWidth: 560,
            margin: "0 auto 40px",
            lineHeight: 1.6,
          }}
        >
          Create, organise, and supercharge your notes with AI summaries, action item
          extraction, and instant search.
        </p>
        <div
          style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}
        >
          <Button
            onClick={() => onNavigate("signup")}
            style={{ padding: "14px 32px", fontSize: 16 }}
          >
            Start for Free →
          </Button>
          <Button
            variant="ghost"
            onClick={() => onNavigate("login")}
            style={{
              padding: "14px 32px",
              fontSize: 16,
              borderColor: "#4f46e5",
              color: "#818cf8",
            }}
          >
            Sign In
          </Button>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 40px 100px" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: 24,
          }}
        >
          {features.map((f, i) => (
            <div
              key={i}
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: 20,
                padding: "28px 28px",
                transition: "transform 0.2s",
              }}
            >
              <div style={{ fontSize: 28, marginBottom: 12 }}>{f.icon}</div>
              <h3
                style={{
                  margin: "0 0 8px",
                  fontSize: 16,
                  fontWeight: 700,
                  color: "#e0e0f0",
                }}
              >
                {f.title}
              </h3>
              <p style={{ margin: 0, fontSize: 14, color: "#808090", lineHeight: 1.6 }}>
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AuthPage({
  mode,
  onNavigate,
  onLogin,
}: {
  mode: "login" | "signup";
  onNavigate: (p: "login" | "signup") => void;
  onLogin: () => void;
}) {
  const { signIn, signUp } = usePebloData();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      toast("Please fill all fields", "error");
      return;
    }
    if (mode === "signup" && !form.name.trim()) {
      toast("Please enter your name", "error");
      return;
    }
    if (!isSupabaseConfigured()) {
      toast("Supabase is not configured. Check .env.local", "error");
      return;
    }
    setLoading(true);
    try {
      const user =
        mode === "signup"
          ? await signUp(form.name, form.email, form.password)
          : await signIn(form.email, form.password);
      onLogin();
      toast(`Welcome${mode === "signup" ? "" : " back"}, ${user.name.split(" ")[0]}!`);
    } catch (error) {
      toast(getErrorMessage(error, "Authentication failed"), "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #f8f7ff, #ede9fe)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        fontFamily: "'Inter', sans-serif",
      }}
    >
      <div style={{ width: "100%", maxWidth: 420 }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 14,
              background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 22,
              fontWeight: 800,
              color: "#fff",
              marginBottom: 12,
            }}
          >
            P
          </div>
          <h2 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: "#1e1b4b" }}>
            Peblo Notes
          </h2>
        </div>

        <div
          style={{
            background: "#fff",
            borderRadius: 24,
            padding: 40,
            boxShadow: "0 4px 40px rgba(99,102,241,0.12)",
          }}
        >
          <h3
            style={{ margin: "0 0 24px", fontSize: 20, fontWeight: 700, color: "#1e1b4b" }}
          >
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h3>
          <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {mode === "signup" && (
              <div>
                <label
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#6b7280",
                    display: "block",
                    marginBottom: 6,
                  }}
                >
                  Full Name
                </label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Arjun Sharma"
                />
              </div>
            )}
            <div>
              <label
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#6b7280",
                  display: "block",
                  marginBottom: 6,
                }}
              >
                Email
              </label>
              <Input
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="you@example.com"
                type="email"
              />
            </div>
            <div>
              <label
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#6b7280",
                  display: "block",
                  marginBottom: 6,
                }}
              >
                Password
              </label>
              <div style={{ position: "relative" }}>
                <Input
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder="••••••••"
                  type={showPw ? "text" : "password"}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  style={{
                    position: "absolute",
                    right: 12,
                    top: "50%",
                    transform: "translateY(-50%)",
                    cursor: "pointer",
                    fontSize: 12,
                    color: "#6366f1",
                    fontWeight: 600,
                    background: "none",
                    border: "none",
                  }}
                >
                  {showPw ? "HIDE" : "SHOW"}
                </button>
              </div>
            </div>
            <Button
              type="submit"
              style={{ marginTop: 8, width: "100%", justifyContent: "center", padding: "12px" }}
              disabled={loading}
            >
              {loading ? "..." : mode === "login" ? "Sign In" : "Create Account"}
            </Button>
          </form>
          <p
            style={{
              textAlign: "center",
              fontSize: 13,
              color: "#6b7280",
              marginTop: 20,
              marginBottom: 0,
            }}
          >
            {mode === "login" ? "No account? " : "Already have one? "}
            <button
              type="button"
              onClick={() => onNavigate(mode === "login" ? "signup" : "login")}
              style={{
                color: "#6366f1",
                fontWeight: 600,
                cursor: "pointer",
                background: "none",
                border: "none",
                padding: 0,
                font: "inherit",
              }}
            >
              {mode === "login" ? "Sign up" : "Log in"}
            </button>
          </p>
          {!isSupabaseConfigured() && (
            <p style={{ textAlign: "center", fontSize: 12, color: "#ef4444", marginTop: 10 }}>
              Add Supabase keys to .env.local to enable authentication.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

const NAV_ITEMS = [
  { id: "dashboard" as const, icon: "⊞", label: "Dashboard" },
  { id: "notes" as const, icon: "✎", label: "Notes" },
  { id: "archived" as const, icon: "◫", label: "Archived" },
];

function Sidebar({
  active,
  onNavigate,
  user,
  onLogout,
  dark,
}: {
  active: string;
  onNavigate: (id: (typeof NAV_ITEMS)[number]["id"]) => void;
  user: User;
  onLogout: () => void;
  dark: boolean;
}) {
  const bg = dark ? "#13122a" : "#1e1b4b";
  return (
    <div
      style={{
        width: 220,
        background: bg,
        display: "flex",
        flexDirection: "column",
        padding: "24px 0",
        minHeight: "100vh",
        flexShrink: 0,
      }}
    >
      <div style={{ padding: "0 20px 24px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 16,
              fontWeight: 800,
              color: "#fff",
            }}
          >
            P
          </div>
          <span style={{ fontWeight: 800, fontSize: 16, color: "#fff" }}>Peblo Notes</span>
        </div>
      </div>

      <nav
        style={{
          flex: 1,
          padding: "20px 12px",
          display: "flex",
          flexDirection: "column",
          gap: 4,
        }}
      >
        {NAV_ITEMS.map((item) => (
          <button
            type="button"
            key={item.id}
            onClick={() => onNavigate(item.id)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "10px 14px",
              borderRadius: 10,
              border: "none",
              cursor: "pointer",
              fontSize: 14,
              fontWeight: 600,
              background: active === item.id ? "rgba(99,102,241,0.25)" : "transparent",
              color: active === item.id ? "#818cf8" : "rgba(255,255,255,0.5)",
              transition: "all 0.15s",
            }}
          >
            <span style={{ fontSize: 16 }}>{item.icon}</span> {item.label}
          </button>
        ))}
      </nav>

      <div style={{ padding: "16px 16px 0", borderTop: "1px solid rgba(255,255,255,0.08)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 99,
              background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 11,
              fontWeight: 700,
              color: "#fff",
            }}
          >
            {user.avatar}
          </div>
          <div>
            <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "#e0e0f0" }}>
              {user.name.split(" ")[0]}
            </p>
            <p style={{ margin: 0, fontSize: 10, color: "rgba(255,255,255,0.4)" }}>
              {user.email}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          style={{
            width: "100%",
            background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 8,
            color: "rgba(255,255,255,0.5)",
            fontSize: 12,
            padding: "7px",
            cursor: "pointer",
            fontWeight: 600,
          }}
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

function Navbar({
  title,
  onSearch,
  dark,
  onToggleDark,
}: {
  title: string;
  onSearch: (q: string) => void;
  dark: boolean;
  onToggleDark: () => void;
}) {
  const [q, setQ] = useState("");
  return (
    <div
      style={{
        height: 60,
        background: dark ? "#0f0e1a" : "#fff",
        borderBottom: `1px solid ${dark ? "rgba(255,255,255,0.06)" : "#ede9fe"}`,
        display: "flex",
        alignItems: "center",
        padding: "0 28px",
        gap: 16,
        flexShrink: 0,
      }}
    >
      <h2
        style={{
          margin: 0,
          fontSize: 18,
          fontWeight: 700,
          color: dark ? "#e0e0f0" : "#1e1b4b",
          flex: "0 0 auto",
        }}
      >
        {title}
      </h2>
      <div style={{ flex: 1 }}>
        <Input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            onSearch(e.target.value);
          }}
          placeholder="Search notes..."
          style={{
            background: dark ? "rgba(255,255,255,0.06)" : "#f5f3ff",
            border: "1.5px solid transparent",
            color: dark ? "#e0e0f0" : "#1e1b4b",
            maxWidth: 340,
          }}
        />
      </div>
      <button
        type="button"
        onClick={onToggleDark}
        style={{
          background: "none",
          border: "none",
          cursor: "pointer",
          fontSize: 18,
          padding: "6px 10px",
          borderRadius: 8,
        }}
      >
        {dark ? "☀" : "🌙"}
      </button>
    </div>
  );
}

function NoteCard({
  note,
  active,
  onClick,
  dark,
}: {
  note: Note;
  active: boolean;
  onClick: () => void;
  dark: boolean;
}) {
  const bg = active
    ? dark
      ? "rgba(99,102,241,0.2)"
      : "#ede9fe"
    : dark
      ? "rgba(255,255,255,0.04)"
      : "#fff";
  const border = active
    ? "1.5px solid #6366f1"
    : `1.5px solid ${dark ? "rgba(255,255,255,0.08)" : "#ede9fe"}`;
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => e.key === "Enter" && onClick()}
      style={{
        background: bg,
        border,
        borderRadius: 12,
        padding: "14px 16px",
        cursor: "pointer",
        transition: "all 0.15s",
        marginBottom: 8,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <h4
          style={{
            margin: 0,
            fontSize: 13,
            fontWeight: 700,
            color: dark ? "#e0e0f0" : "#1e1b4b",
            lineClamp: 1,
            overflow: "hidden",
            whiteSpace: "nowrap",
            maxWidth: "70%",
            textOverflow: "ellipsis",
          }}
        >
          {note.title}
        </h4>
        {note.shared && (
          <span
            style={{
              fontSize: 9,
              fontWeight: 700,
              background: "#10b98122",
              color: "#059669",
              borderRadius: 99,
              padding: "2px 8px",
              border: "1px solid #10b98133",
            }}
          >
            PUBLIC
          </span>
        )}
      </div>
      <p
        style={{
          margin: "4px 0 8px",
          fontSize: 11,
          color: dark ? "#808090" : "#9ca3af",
          overflow: "hidden",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
        }}
      >
        {note.content.slice(0, 80)}…
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
        {note.tags.slice(0, 3).map((t) => (
          <TagChip key={t} tag={t} />
        ))}
      </div>
      <p style={{ margin: "8px 0 0", fontSize: 10, color: dark ? "#606070" : "#9ca3af" }}>
        {timeAgo(note.updatedAt)}
      </p>
    </div>
  );
}

function AIPanel({
  note,
  onUpdateNote,
  dark,
}: {
  note: Note;
  onUpdateNote: (u: Partial<Note>) => void | Promise<void>;
  dark: boolean;
}) {
  const [loading, setLoading] = useState({ summary: false, actions: false, title: false });
  const toast = useToast();

  const callAI = async (type: "summary" | "actions" | "title") => {
    if (!note.content.trim()) {
      toast("Add some content first", "error");
      return;
    }
    setLoading((l) => ({ ...l, [type]: true }));
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, content: note.content }),
      });
      const data = (await res.json()) as { text?: string; message?: string; error?: string };
      if (!res.ok) {
        toast(data.message || "AI error — check configuration", "error");
        setLoading((l) => ({ ...l, [type]: false }));
        return;
      }
      const text = data.text || "";
      const actionItemsFromApi = (data as { actionItems?: string[] }).actionItems;
      if (type === "summary") {
        await onUpdateNote({ aiSummary: text, aiGenerated: true });
        toast("Summary generated!");
      } else if (type === "actions") {
        let items = actionItemsFromApi;
        if (!items?.length) {
          try {
            const clean = text.replace(/```json|```/g, "").trim();
            const parsed = JSON.parse(clean) as unknown;
            items = Array.isArray(parsed) ? (parsed as string[]) : [text];
          } catch {
            items = [text];
          }
        }
        await onUpdateNote({ actionItems: items, aiGenerated: true });
        toast("Action items extracted!");
      } else if (type === "title") {
        await onUpdateNote({ title: text.trim() });
        toast("Title suggested!");
      }
    } catch {
      toast("AI error — check your connection", "error");
    }
    setLoading((l) => ({ ...l, [type]: false }));
  };

  const bg = dark ? "rgba(255,255,255,0.04)" : "#f8f7ff";
  const border = dark ? "rgba(255,255,255,0.08)" : "#ede9fe";
  const c = dark ? "#e0e0f0" : "#1e1b4b";

  return (
    <div
      style={{
        padding: 20,
        borderTop: `1px solid ${dark ? "rgba(255,255,255,0.08)" : "#ede9fe"}`,
      }}
    >
      <p
        style={{
          margin: "0 0 12px",
          fontSize: 12,
          fontWeight: 700,
          color: "#6366f1",
          textTransform: "uppercase",
          letterSpacing: 1,
        }}
      >
        ⚡ AI Tools
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
        {(
          [
            { key: "summary" as const, label: "Generate Summary", icon: "✦" },
            { key: "actions" as const, label: "Extract Action Items", icon: "◎" },
            { key: "title" as const, label: "Suggest Title", icon: "✎" },
          ] as const
        ).map((a) => (
          <button
            type="button"
            key={a.key}
            onClick={() => callAI(a.key)}
            disabled={loading[a.key]}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: dark ? "rgba(99,102,241,0.12)" : "#eef2ff",
              border: "1px solid rgba(99,102,241,0.2)",
              borderRadius: 10,
              padding: "9px 14px",
              cursor: loading[a.key] ? "not-allowed" : "pointer",
              fontSize: 12,
              fontWeight: 600,
              color: "#6366f1",
              transition: "background 0.15s",
            }}
          >
            <span style={{ opacity: loading[a.key] ? 0.5 : 1 }}>{a.icon}</span>
            {loading[a.key] ? "Generating…" : a.label}
          </button>
        ))}
      </div>

      {note.aiSummary && (
        <div
          style={{
            background: bg,
            border: `1px solid ${border}`,
            borderRadius: 10,
            padding: 14,
            marginBottom: 12,
          }}
        >
          <p
            style={{
              margin: "0 0 6px",
              fontSize: 10,
              fontWeight: 700,
              color: "#8b5cf6",
              textTransform: "uppercase",
            }}
          >
            Summary
          </p>
          <p style={{ margin: 0, fontSize: 12, color: c, lineHeight: 1.6 }}>{note.aiSummary}</p>
        </div>
      )}
      {note.actionItems?.length > 0 && (
        <div
          style={{
            background: bg,
            border: `1px solid ${border}`,
            borderRadius: 10,
            padding: 14,
          }}
        >
          <p
            style={{
              margin: "0 0 8px",
              fontSize: 10,
              fontWeight: 700,
              color: "#059669",
              textTransform: "uppercase",
            }}
          >
            Action Items
          </p>
          {note.actionItems.map((actionItem, i) => (
            <div
              key={i}
              style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 6 }}
            >
              <span style={{ color: "#6366f1", fontWeight: 800, flexShrink: 0 }}>○</span>
              <p style={{ margin: 0, fontSize: 12, color: c, lineHeight: 1.5 }}>{actionItem}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function NotesWorkspace({
  notes,
  setNotes,
  initialNoteId,
  dark,
}: {
  notes: Note[];
  setNotes: React.Dispatch<React.SetStateAction<Note[]>>;
  initialNoteId: string | null;
  dark: boolean;
}) {
  const { createNote: createNoteDb, persistNote, archiveNote: archiveNoteDb, shareNote: shareNoteDb } =
    usePebloData();
  const pathname = usePathname();
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    setOrigin(typeof window !== "undefined" ? window.location.origin : "");
  }, []);

  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(
    initialNoteId || notes[0]?.id || null,
  );
  const [filterTag, setFilterTag] = useState("");
  const [newTagInput, setNewTagInput] = useState("");
  const [shareModal, setShareModal] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "error">("saved");
  const [creatingNote, setCreatingNote] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingUpdates = useRef<Partial<Note>>({});
  const toast = useToast();

  useEffect(() => {
    if (initialNoteId) setSelectedId(initialNoteId);
  }, [initialNoteId]);

  useEffect(() => {
    if (selectedId && notes.some((n) => n.id === selectedId)) return;
    const preferred = initialNoteId || notes.find((n) => !n.archived)?.id || null;
    if (preferred) setSelectedId(preferred);
  }, [notes, initialNoteId, selectedId]);

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  const note = notes.find((n) => n.id === selectedId);
  const filtered = notes.filter((n) => {
    if (n.archived) return false;
    const q = search.toLowerCase();
    const matchQ =
      !q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q);
    const matchTag = !filterTag || n.tags.includes(filterTag);
    return matchQ && matchTag;
  });

  const flushSave = useCallback(async () => {
    if (!selectedId) return;
    const updates = pendingUpdates.current;
    if (!Object.keys(updates).length) return;
    pendingUpdates.current = {};
    try {
      await persistNote(selectedId, updates);
      setSaveStatus("saved");
    } catch (error) {
      setSaveStatus("error");
      toast(getErrorMessage(error, "Failed to save note"), "error");
    }
  }, [selectedId, persistNote, toast]);

  const updateNote = (updates: Partial<Note>) => {
    if (!selectedId) return;
    setSaveStatus("saving");
    pendingUpdates.current = { ...pendingUpdates.current, ...updates };
    setNotes((ns) =>
      ns.map((n) =>
        n.id === selectedId
          ? { ...n, ...updates, updatedAt: new Date().toISOString() }
          : n,
      ),
    );
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void flushSave();
    }, 800);
  };

  const updateNoteImmediate = async (updates: Partial<Note>) => {
    if (!selectedId) return;
    setSaveStatus("saving");
    setNotes((ns) =>
      ns.map((n) =>
        n.id === selectedId
          ? { ...n, ...updates, updatedAt: new Date().toISOString() }
          : n,
      ),
    );
    try {
      await persistNote(selectedId, updates);
      setSaveStatus("saved");
    } catch (error) {
      setSaveStatus("error");
      toast(getErrorMessage(error, "Failed to save note"), "error");
    }
  };

  const addTag = () => {
    if (!newTagInput.trim() || !note) return;
    const t = newTagInput.trim().toLowerCase().replace(/\s+/g, "-");
    if (!note.tags.includes(t)) updateNote({ tags: [...note.tags, t] });
    setNewTagInput("");
  };

  const createNote = async () => {
    if (creatingNote) return;
    setCreatingNote(true);
    try {
      const created = await createNoteDb();
      if (created) setSelectedId(created.id);
    } catch (error) {
      toast(getErrorMessage(error, "Failed to create note"), "error");
    } finally {
      setCreatingNote(false);
    }
  };

  const archiveNote = async () => {
    if (!selectedId) return;
    try {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      pendingUpdates.current = {};
      await archiveNoteDb(selectedId, true);
      const next = filtered.find((n) => n.id !== selectedId);
      setSelectedId(next?.id || null);
      toast("Note archived");
    } catch (error) {
      toast(getErrorMessage(error, "Failed to archive note"), "error");
    }
  };

  const toggleShare = async () => {
    if (!note || !selectedId) return;
    try {
      const nextShared = !note.shared;
      const saved = await shareNoteDb(selectedId, nextShared);
      toast(nextShared ? "Note is now public!" : "Note is now private");
      if (nextShared) setShareModal(true);
      return saved;
    } catch (error) {
      toast(getErrorMessage(error, "Failed to update sharing"), "error");
    }
  };

  const shareUrl =
    note?.shareId && origin ? `${origin}${pathname}?share=${note.shareId}` : "";

  const copyShareLink = () => {
    if (!shareUrl) return;
    void navigator.clipboard?.writeText(shareUrl);
    toast("Link copied!");
    setShareModal(false);
  };

  const c = dark ? "#e0e0f0" : "#1e1b4b";
  const sub = dark ? "#808090" : "#6b7280";
  const border = dark ? "rgba(255,255,255,0.08)" : "#ede9fe";
  const inputBg = dark ? "rgba(255,255,255,0.06)" : "#f8f7ff";

  const allTags = [...new Set(notes.flatMap((n) => n.tags))];

  return (
    <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
      <div
        style={{
          width: 280,
          borderRight: `1px solid ${border}`,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          background: dark ? "#0c0b1c" : "#fafafe",
        }}
      >
        <div style={{ padding: "14px 16px 10px", borderBottom: `1px solid ${border}` }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 10,
            }}
          >
            <span style={{ fontSize: 12, fontWeight: 700, color: sub }}>
              NOTES ({filtered.length})
            </span>
            <button
              type="button"
              onClick={() => void createNote()}
              disabled={creatingNote}
              style={{
                background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                border: "none",
                borderRadius: 8,
                color: "#fff",
                fontSize: 18,
                width: 28,
                height: 28,
                cursor: creatingNote ? "not-allowed" : "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                opacity: creatingNote ? 0.6 : 1,
              }}
            >
              {creatingNote ? "…" : "+"}
            </button>
          </div>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search…"
            style={{
              background: inputBg,
              color: c,
              borderColor: "transparent",
              marginBottom: 8,
              fontSize: 12,
            }}
          />
          <select
            value={filterTag}
            onChange={(e) => setFilterTag(e.target.value)}
            style={{
              width: "100%",
              padding: "7px 10px",
              borderRadius: 8,
              border: `1px solid ${border}`,
              background: inputBg,
              color: c,
              fontSize: 12,
            }}
          >
            <option value="">All tags</option>
            {allTags.map((t) => (
              <option key={t} value={t}>
                #{t}
              </option>
            ))}
          </select>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: "12px 12px" }}>
          {filtered.length === 0 && (
            <div style={{ textAlign: "center", padding: 32, color: sub }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>📭</div>
              <p style={{ margin: 0, fontSize: 13 }}>No notes found</p>
            </div>
          )}
          {filtered.map((n) => (
            <NoteCard
              key={n.id}
              note={n}
              active={n.id === selectedId}
              onClick={() => setSelectedId(n.id)}
              dark={dark}
            />
          ))}
        </div>
      </div>

      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          background: dark ? "#0f0e1a" : "#fff",
        }}
      >
        {note ? (
          <>
            <div
              style={{
                padding: "14px 24px",
                borderBottom: `1px solid ${border}`,
                display: "flex",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <input
                value={note.title}
                onChange={(e) => updateNote({ title: e.target.value })}
                style={{
                  flex: 1,
                  fontSize: 18,
                  fontWeight: 700,
                  border: "none",
                  outline: "none",
                  background: "transparent",
                  color: c,
                  minWidth: 200,
                }}
              />
              <select
                value={note.category}
                onChange={(e) => updateNote({ category: e.target.value })}
                style={{
                  padding: "5px 10px",
                  borderRadius: 8,
                  border: `1px solid ${border}`,
                  background: inputBg,
                  color: c,
                  fontSize: 12,
                }}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <span
                style={{
                  fontSize: 11,
                  color:
                    saveStatus === "saving"
                      ? "#f59e0b"
                      : saveStatus === "error"
                        ? "#ef4444"
                        : "#10b981",
                  fontWeight: 600,
                }}
              >
                {saveStatus === "saving"
                  ? "⟳ Saving…"
                  : saveStatus === "error"
                    ? "✕ Save failed"
                    : "✓ Saved"}
              </span>
            </div>

            <div
              style={{
                padding: "10px 24px",
                borderBottom: `1px solid ${border}`,
                display: "flex",
                flexWrap: "wrap",
                gap: 6,
                alignItems: "center",
              }}
            >
              {note.tags.map((t) => (
                <TagChip
                  key={t}
                  tag={t}
                  onRemove={() => updateNote({ tags: note.tags.filter((x) => x !== t) })}
                />
              ))}
              <input
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addTag()}
                placeholder="Add tag…"
                style={{
                  border: "1px dashed rgba(99,102,241,0.4)",
                  borderRadius: 99,
                  padding: "3px 12px",
                  fontSize: 11,
                  background: "transparent",
                  color: c,
                  outline: "none",
                  width: 90,
                }}
              />
            </div>

            <textarea
              value={note.content}
              onChange={(e) => updateNote({ content: e.target.value })}
              placeholder="Start writing your note… (Markdown supported)"
              style={{
                flex: 1,
                border: "none",
                outline: "none",
                padding: "20px 24px",
                fontSize: 14,
                lineHeight: 1.8,
                resize: "none",
                fontFamily: "inherit",
                background: "transparent",
                color: c,
              }}
            />

            <div
              style={{
                padding: "12px 24px",
                borderTop: `1px solid ${border}`,
                display: "flex",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <Button
                variant="ghost"
                onClick={() => void toggleShare()}
                small
                style={{ borderColor: "#6366f1", color: "#6366f1" }}
              >
                {note.shared ? "🔗 Shared" : "Share"}
              </Button>
              <Button variant="secondary" onClick={archiveNote} small>
                Archive
              </Button>
              <span
                style={{
                  marginLeft: "auto",
                  fontSize: 11,
                  color: sub,
                  alignSelf: "center",
                }}
              >
                Updated {formatDate(note.updatedAt)}
              </span>
            </div>

            <AIPanel note={note} onUpdateNote={updateNoteImmediate} dark={dark} />
          </>
        ) : (
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              color: sub,
            }}
          >
            <div style={{ fontSize: 48, marginBottom: 12 }}>✎</div>
            <p style={{ fontSize: 16, fontWeight: 600 }}>Select a note or create one</p>
            <Button onClick={() => void createNote()} style={{ marginTop: 16 }}>
              New Note
            </Button>
          </div>
        )}
      </div>

      <Modal open={shareModal} onClose={() => setShareModal(false)} title="Share Note">
        <p style={{ color: "#6b7280", fontSize: 14, marginBottom: 16 }}>
          Anyone with this link can view your note without logging in.
        </p>
        <div
          style={{
            background: "#f5f3ff",
            borderRadius: 10,
            padding: "10px 14px",
            fontSize: 13,
            color: "#4f46e5",
            marginBottom: 16,
            wordBreak: "break-all",
          }}
        >
          {shareUrl || <Skeleton />}
        </div>
        <Button
          onClick={copyShareLink}
          style={{ width: "100%", justifyContent: "center" }}
          disabled={!shareUrl}
        >
          Copy Link
        </Button>
      </Modal>
    </div>
  );
}

function ArchivedView({
  notes,
  dark,
}: {
  notes: Note[];
  dark: boolean;
}) {
  const { archiveNote: archiveNoteDb, deleteNote: deleteNoteDb } = usePebloData();
  const archived = notes.filter((n) => n.archived);
  const toast = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);
  const c = dark ? "#e0e0f0" : "#1e1b4b";
  const sub = dark ? "#808090" : "#6b7280";
  const border = dark ? "rgba(255,255,255,0.08)" : "#ede9fe";
  const restore = async (id: string) => {
    setBusyId(id);
    try {
      await archiveNoteDb(id, false);
      toast("Note restored");
    } catch (error) {
      toast(getErrorMessage(error, "Failed to restore note"), "error");
    } finally {
      setBusyId(null);
    }
  };
  const del = async (id: string) => {
    setBusyId(id);
    try {
      await deleteNoteDb(id);
      toast("Note deleted");
    } catch (error) {
      toast(getErrorMessage(error, "Failed to delete note"), "error");
    } finally {
      setBusyId(null);
    }
  };
  return (
    <div style={{ padding: 28, overflowY: "auto", flex: 1 }}>
      {archived.length === 0 ? (
        <div style={{ textAlign: "center", padding: 80, color: sub }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📭</div>
          <p style={{ fontSize: 16 }}>No archived notes</p>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: 16,
          }}
        >
          {archived.map((n) => (
            <div
              key={n.id}
              style={{
                background: dark ? "rgba(255,255,255,0.04)" : "#fff",
                border: `1.5px solid ${border}`,
                borderRadius: 14,
                padding: 20,
              }}
            >
              <h4 style={{ margin: "0 0 8px", fontSize: 14, fontWeight: 700, color: c }}>
                {n.title}
              </h4>
              <p style={{ margin: "0 0 12px", fontSize: 12, color: sub }}>
                {n.content.slice(0, 80)}…
              </p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
                {n.tags.slice(0, 3).map((t) => (
                  <TagChip key={t} tag={t} />
                ))}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <Button
                  small
                  variant="secondary"
                  disabled={busyId === n.id}
                  onClick={() => void restore(n.id)}
                >
                  Restore
                </Button>
                <Button
                  small
                  variant="danger"
                  disabled={busyId === n.id}
                  onClick={() => void del(n.id)}
                >
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SharedNotePage({ shareId }: { shareId: string }) {
  const { fetchSharedNote } = usePebloData();
  const [note, setNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const data = await fetchSharedNote(shareId);
        if (mounted) setNote(data);
      } catch (error) {
        console.error("Failed to load shared note:", error);
        if (mounted) setNote(null);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [shareId, fetchSharedNote]);

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "'Inter', sans-serif",
          background: "#f8f7ff",
          color: "#1e1b4b",
        }}
      >
        Loading shared note…
      </div>
    );
  }

  if (!note)
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "'Inter', sans-serif",
          background: "#f8f7ff",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 48 }}>🔍</div>
          <h2 style={{ color: "#1e1b4b" }}>Note not found</h2>
          <p style={{ color: "#6b7280" }}>
            This shared note may have been removed or made private.
          </p>
        </div>
      </div>
    );
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #f8f7ff, #ede9fe)",
        fontFamily: "'Inter', sans-serif",
        padding: "40px 20px",
      }}
    >
      <div style={{ maxWidth: 700, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              background: "rgba(99,102,241,0.1)",
              borderRadius: 99,
              padding: "6px 16px",
              fontSize: 12,
              fontWeight: 700,
              color: "#6366f1",
              border: "1px solid rgba(99,102,241,0.2)",
              marginBottom: 16,
            }}
          >
            🔗 Shared Note · Peblo Notes
          </div>
        </div>
        <div
          style={{
            background: "#fff",
            borderRadius: 24,
            padding: 40,
            boxShadow: "0 4px 40px rgba(99,102,241,0.1)",
          }}
        >
          <h1 style={{ margin: "0 0 8px", fontSize: 28, fontWeight: 800, color: "#1e1b4b" }}>
            {note.title}
          </h1>
          <div
            style={{
              display: "flex",
              gap: 12,
              alignItems: "center",
              marginBottom: 20,
              flexWrap: "wrap",
            }}
          >
            <span
              style={{
                fontSize: 12,
                fontWeight: 600,
                background: "#eef2ff",
                color: "#6366f1",
                borderRadius: 99,
                padding: "3px 12px",
              }}
            >
              {note.category}
            </span>
            <span style={{ fontSize: 12, color: "#9ca3af" }}>
              Updated {formatDate(note.updatedAt)}
            </span>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 24 }}>
            {note.tags.map((t) => (
              <TagChip key={t} tag={t} />
            ))}
          </div>
          <div style={{ borderTop: "1px solid #ede9fe", paddingTop: 24 }}>
            <pre
              style={{
                margin: 0,
                fontFamily: "'Inter', sans-serif",
                fontSize: 15,
                color: "#374151",
                lineHeight: 1.8,
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
              }}
            >
              {note.content}
            </pre>
          </div>
          {note.aiSummary && (
            <div
              style={{
                marginTop: 28,
                background: "#f5f3ff",
                borderRadius: 14,
                padding: 20,
                border: "1px solid #ede9fe",
              }}
            >
              <p
                style={{
                  margin: "0 0 8px",
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#8b5cf6",
                  textTransform: "uppercase",
                  letterSpacing: 1,
                }}
              >
                ⚡ AI Summary
              </p>
              <p style={{ margin: 0, fontSize: 14, color: "#4b5563", lineHeight: 1.7 }}>
                {note.aiSummary}
              </p>
            </div>
          )}
        </div>
        <p style={{ textAlign: "center", marginTop: 24, fontSize: 12, color: "#9ca3af" }}>
          Shared via <strong style={{ color: "#6366f1" }}>Peblo Notes</strong>
        </p>
      </div>
    </div>
  );
}

function PebloNotesAppInner() {
  const searchParams = useSearchParams();
  const shareId = searchParams.get("share");
  const {
    user,
    notes,
    setNotes,
    authLoading,
    notesLoading,
    notesError,
    isAuthenticated,
    signOut,
    refreshNotes,
  } = usePebloData();

  const [page, setPage] = useState<"landing" | "login" | "signup" | "app">("landing");
  const [appPage, setAppPage] = useState<(typeof NAV_ITEMS)[number]["id"]>("dashboard");
  const [dark, setDark] = useState(false);
  const [initialNoteId, setInitialNoteId] = useState<string | null>(null);

  // Restore session → app; block /app when logged out (no forced redirects on every render)
  useEffect(() => {
    if (authLoading) return;
    if (isAuthenticated && page === "landing") {
      setPage("app");
    }
    if (!isAuthenticated && page === "app") {
      setPage("landing");
    }
  }, [authLoading, isAuthenticated, page]);

  if (shareId) {
    return (
      <ToastProvider>
        <SharedNotePage shareId={shareId} />
      </ToastProvider>
    );
  }

  const navTitles: Record<string, string> = {
    dashboard: "Dashboard",
    notes: "Notes Workspace",
    archived: "Archived Notes",
  };

  const handleLogin = () => setPage("app");

  const handleLogout = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error("Sign out failed:", error);
    }
    setPage("landing");
  };
  const handleAppNav = (pg: (typeof NAV_ITEMS)[number]["id"], noteId?: string) => {
    setAppPage(pg);
    setInitialNoteId(noteId ?? null);
  };

  const appStyle: React.CSSProperties = dark
    ? {
        display: "flex",
        background: "#0f0e1a",
        minHeight: "100vh",
        color: "#e0e0f0",
        fontFamily: "'Inter', sans-serif",
      }
    : {
        display: "flex",
        background: "#f8f7ff",
        minHeight: "100vh",
        color: "#1e1b4b",
        fontFamily: "'Inter', sans-serif",
      };

  if (authLoading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Inter, sans-serif",
          background: "#f8f7ff",
          color: "#1e1b4b",
        }}
      >
        Loading…
      </div>
    );
  }

  return (
    <ToastProvider>
      {page === "landing" && <LandingPage onNavigate={setPage} />}
      {page === "login" && (
        <AuthPage mode="login" onNavigate={setPage} onLogin={handleLogin} />
      )}
      {page === "signup" && (
        <AuthPage mode="signup" onNavigate={setPage} onLogin={handleLogin} />
      )}

      {page === "app" && user && (
        <div style={{ ...appStyle, overflow: "hidden", height: "100vh" }}>
          <Sidebar
            active={appPage}
            onNavigate={setAppPage}
            user={user}
            onLogout={() => void handleLogout()}
            dark={dark}
          />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
            <Navbar
              title={navTitles[appPage] || "Peblo Notes"}
              onSearch={() => {}}
              dark={dark}
              onToggleDark={() => setDark((d) => !d)}
            />
            {notesError && (
              <div
                style={{
                  padding: "10px 28px",
                  background: "rgba(239,68,68,0.1)",
                  color: "#ef4444",
                  fontSize: 13,
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <span>{notesError}</span>
                <button
                  type="button"
                  onClick={() => void refreshNotes()}
                  style={{
                    background: "#ef4444",
                    color: "#fff",
                    border: "none",
                    borderRadius: 8,
                    padding: "6px 12px",
                    cursor: "pointer",
                    fontWeight: 600,
                    fontSize: 12,
                  }}
                >
                  Retry
                </button>
              </div>
            )}
            <div
              style={{
                flex: 1,
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                position: "relative",
              }}
            >
              {notesLoading && appPage !== "dashboard" && (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: dark ? "rgba(15,14,26,0.55)" : "rgba(248,247,255,0.72)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 2,
                    fontSize: 14,
                    color: dark ? "#c4c4d4" : "#6b7280",
                  }}
                >
                  Loading notes…
                </div>
              )}
              {appPage === "dashboard" && (
                <Dashboard
                  notes={notes}
                  dark={dark}
                  loading={notesLoading}
                  onNavigate={handleAppNav}
                />
              )}
              {appPage === "notes" && (
                <NotesWorkspace
                  notes={notes}
                  setNotes={setNotes}
                  initialNoteId={initialNoteId}
                  dark={dark}
                />
              )}
              {appPage === "archived" && <ArchivedView notes={notes} dark={dark} />}
            </div>
          </div>
        </div>
      )}
    </ToastProvider>
  );
}

export default function PebloNotesApp() {
  return (
    <PebloDataProvider>
      <PebloNotesAppInner />
    </PebloDataProvider>
  );
}
