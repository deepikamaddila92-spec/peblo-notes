export type Note = {
  id: string;
  title: string;
  content: string;
  tags: string[];
  category: string;
  archived: boolean;
  shared: boolean;
  shareId: string | null;
  createdAt: string;
  updatedAt: string;
  aiSummary: string | null;
  actionItems: string[];
  aiGenerated: boolean;
};

export type User = {
  id: string;
  name: string;
  email: string;
  avatar: string;
};

export const SEED_NOTES: Note[] = [
  {
    id: "NOTE_001",
    title: "Sprint Planning — Q2 2026",
    content:
      "Discussed roadmap priorities for Q2. Key themes: AI personalization, onboarding revamp, performance improvements.\n\nTeam capacity: 3 engineers, 1 designer, 1 PM\nVelocity target: 40 story points\n\nBacklog items selected:\n- User profile AI buddy (8 pts)\n- Onboarding flow redesign (5 pts)\n- Push notification system (5 pts)\n- Bug bash & tech debt (6 pts)",
    tags: ["work", "planning", "sprint"],
    category: "Work",
    archived: false,
    shared: true,
    shareId: "pub_001",
    createdAt: "2026-05-10T09:00:00Z",
    updatedAt: "2026-05-14T11:30:00Z",
    aiSummary:
      "Q2 sprint planning covering roadmap priorities, team capacity of 3 engineers, and a 40-point velocity target with focus on AI personalization and onboarding.",
    actionItems: [
      "Prepare UI mockups for AI buddy",
      "Review API structure",
      "Set up push notification infra",
    ],
    aiGenerated: true,
  },
  {
    id: "NOTE_002",
    title: "Learning React Hooks",
    content:
      "useState — for local component state\nuseEffect — side effects, subscriptions, fetch\nuseCallback — memoize functions\nuseMemo — memoize values\nuseRef — refs & mutable values\n\nCustom hooks let you extract stateful logic into reusable functions. Example: useDebounce, useLocalStorage, useFetch.",
    tags: ["learning", "react", "frontend"],
    category: "Learning",
    archived: false,
    shared: false,
    shareId: null,
    createdAt: "2026-05-08T14:00:00Z",
    updatedAt: "2026-05-12T10:00:00Z",
    aiSummary:
      "A concise reference for essential React hooks including useState, useEffect, and patterns for building custom hooks.",
    actionItems: [
      "Build a useDebounce custom hook",
      "Refactor auth with custom hooks",
    ],
    aiGenerated: true,
  },
  {
    id: "NOTE_003",
    title: "Book Notes — Atomic Habits",
    content:
      "Key ideas:\n1. 1% better every day = 37x better in a year.\n2. Focus on systems, not goals.\n3. Identity-based habits — become the person who does the thing.\n4. Habit loop: Cue → Craving → Response → Reward\n5. Make habits obvious, attractive, easy, satisfying.",
    tags: ["books", "self-improvement", "habits"],
    category: "Personal",
    archived: false,
    shared: true,
    shareId: "pub_003",
    createdAt: "2026-05-05T08:00:00Z",
    updatedAt: "2026-05-11T09:15:00Z",
    aiSummary:
      "Core takeaways from Atomic Habits: compound improvement, system-focused thinking, identity-based habit formation, and the four laws of behaviour change.",
    actionItems: [
      "Apply 2-minute rule to morning routine",
      "Set up habit tracker",
    ],
    aiGenerated: true,
  },
  {
    id: "NOTE_004",
    title: "Interview Prep Notes",
    content:
      "DS&A topics to revise:\n- Trees & Graphs (BFS, DFS)\n- Dynamic Programming\n- Sliding Window\n- Two Pointers\n\nSystem Design:\n- Design Twitter feed\n- Design URL shortener\n- CAP theorem & distributed systems\n\nBehavioural: STAR format for conflict & leadership stories.",
    tags: ["career", "interview", "coding"],
    category: "Work",
    archived: false,
    shared: false,
    shareId: null,
    createdAt: "2026-05-01T12:00:00Z",
    updatedAt: "2026-05-09T16:45:00Z",
    aiSummary: null,
    actionItems: [],
    aiGenerated: false,
  },
  {
    id: "NOTE_005",
    title: "Recipe: Mango Lassi",
    content:
      "Ingredients:\n- 1 cup ripe mango chunks\n- 1 cup thick yogurt\n- ½ cup cold milk\n- 2 tbsp sugar\n- ¼ tsp cardamom\n- Pinch of saffron (optional)\n\nBlend all ingredients until smooth. Serve chilled with a sprinkle of cardamom.",
    tags: ["food", "recipe", "personal"],
    category: "Personal",
    archived: true,
    shared: false,
    shareId: null,
    createdAt: "2026-04-20T17:00:00Z",
    updatedAt: "2026-04-22T10:00:00Z",
    aiSummary: null,
    actionItems: [],
    aiGenerated: false,
  },
];

export const SEED_USER: User = {
  id: "USR_001",
  name: "Arjun Sharma",
  email: "arjun@peblo.in",
  avatar: "AS",
};

export const CATEGORIES = ["Work", "Personal", "Learning", "Ideas", "Other"];

export const TAG_COLORS: Record<string, string> = {
  work: "#4f46e5",
  planning: "#7c3aed",
  sprint: "#9333ea",
  learning: "#0891b2",
  react: "#06b6d4",
  frontend: "#0284c7",
  books: "#059669",
  "self-improvement": "#10b981",
  habits: "#34d399",
  career: "#d97706",
  interview: "#f59e0b",
  coding: "#fbbf24",
  food: "#ef4444",
  recipe: "#f87171",
  personal: "#fb923c",
  meeting: "#8b5cf6",
  ideas: "#a78bfa",
};

export function tagColor(t: string) {
  return TAG_COLORS[t] || "#6366f1";
}
