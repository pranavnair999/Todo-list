import type {
  AppData,
  Priority,
  Recurrence,
  Subtask,
  Task,
  TaskList,
} from "../types/todo";
import { addDays, getTodayKey, isValidDateKey } from "./dates";
import { generateId } from "./id";

export const STORAGE_KEY = "daymark.data.v1";
export const LEGACY_STORAGE_KEY = "TASKS";
export const THEME_STORAGE_KEY = "daymark.theme";
export const CURRENT_SCHEMA_VERSION = 1;

export const DEFAULT_LISTS: TaskList[] = [
  { id: "personal", name: "Personal", color: "#2563eb" },
  { id: "work", name: "Work", color: "#7c3aed" },
  { id: "learning", name: "Learning", color: "#0f766e" },
  { id: "errands", name: "Errands", color: "#d97706" },
];

const VALID_PRIORITIES: readonly Priority[] = ["low", "medium", "high"];
const VALID_RECURRENCES: readonly Recurrence[] = [
  "none",
  "daily",
  "weekdays",
  "weekly",
  "monthly",
];

function isPriority(value: unknown): value is Priority {
  return typeof value === "string" && VALID_PRIORITIES.includes(value as Priority);
}

function isRecurrence(value: unknown): value is Recurrence {
  return (
    typeof value === "string" && VALID_RECURRENCES.includes(value as Recurrence)
  );
}

function normalizeSubtasks(raw: unknown): Subtask[] {
  if (!Array.isArray(raw)) return [];
  const subtasks: Subtask[] = [];
  for (const item of raw) {
    if (
      item &&
      typeof item === "object" &&
      typeof (item as Subtask).title === "string" &&
      (item as Subtask).title.trim().length > 0
    ) {
      const candidate = item as Partial<Subtask>;
      subtasks.push({
        id:
          typeof candidate.id === "string" && candidate.id.trim()
            ? candidate.id
            : generateId(),
        title: candidate.title!.trim(),
        completed: Boolean(candidate.completed),
      });
    }
  }
  return subtasks;
}

function normalizeLists(raw: unknown): TaskList[] {
  if (!Array.isArray(raw)) return DEFAULT_LISTS.map((l) => ({ ...l }));
  const seen = new Set<string>();
  const lists: TaskList[] = [];

  for (const item of raw) {
    if (
      item &&
      typeof item === "object" &&
      typeof (item as TaskList).id === "string" &&
      typeof (item as TaskList).name === "string" &&
      (item as TaskList).name.trim().length > 0
    ) {
      const candidate = item as TaskList;
      if (seen.has(candidate.id)) continue;
      seen.add(candidate.id);
      lists.push({
        id: candidate.id,
        name: candidate.name.trim(),
        color:
          typeof candidate.color === "string" && candidate.color.trim()
            ? candidate.color
            : "#2563eb",
      });
    }
  }

  return lists.length > 0 ? lists : DEFAULT_LISTS.map((l) => ({ ...l }));
}

function normalizeTasks(raw: unknown, validListIds: Set<string>, fallbackListId: string): Task[] {
  if (!Array.isArray(raw)) return [];
  const tasks: Task[] = [];

  raw.forEach((item, index) => {
    if (!item || typeof item !== "object") return;
    const candidate = item as Record<string, unknown>;
    if (typeof candidate.title !== "string" || !candidate.title.trim()) return;

    const completed = Boolean(candidate.completed);
    const createdAtRaw =
      typeof candidate.createdAt === "string"
        ? candidate.createdAt
        : new Date().toISOString();
    const listId =
      typeof candidate.listId === "string" && validListIds.has(candidate.listId)
        ? candidate.listId
        : fallbackListId;

    tasks.push({
      id:
        typeof candidate.id === "string" && candidate.id.trim()
          ? candidate.id
          : generateId(),
      title: candidate.title.trim(),
      notes: typeof candidate.notes === "string" ? candidate.notes : "",
      completed,
      completedAt:
        typeof candidate.completedAt === "string"
          ? candidate.completedAt
          : completed
          ? createdAtRaw
          : null,
      createdAt: createdAtRaw,
      dueDate: isValidDateKey(candidate.dueDate) ? candidate.dueDate : null,
      priority: isPriority(candidate.priority) ? candidate.priority : "medium",
      flagged: Boolean(candidate.flagged),
      listId,
      recurrence: isRecurrence(candidate.recurrence)
        ? candidate.recurrence
        : "none",
      subtasks: normalizeSubtasks(candidate.subtasks),
      order: typeof candidate.order === "number" ? candidate.order : index,
    });
  });

  return tasks;
}

export function createStarterData(todayKey: string = getTodayKey()): AppData {
  const now = new Date().toISOString();
  const tasks: Task[] = [
    {
      id: generateId(),
      title: "Plan priorities for the day",
      notes:
        "Pick the 2–3 most important outcomes before checking messages. Press N anytime to capture a new task.",
      completed: false,
      completedAt: null,
      createdAt: now,
      dueDate: todayKey,
      priority: "high",
      flagged: true,
      listId: "work",
      recurrence: "weekdays",
      subtasks: [
        { id: generateId(), title: "Review calendar commitments", completed: true },
        { id: generateId(), title: "Identify top focus block", completed: false },
      ],
      order: 0,
    },
    {
      id: generateId(),
      title: "Review pull requests and leave concise feedback",
      notes: "Focus on correctness, edge cases, and readability.",
      completed: false,
      completedAt: null,
      createdAt: now,
      dueDate: todayKey,
      priority: "medium",
      flagged: false,
      listId: "work",
      recurrence: "none",
      subtasks: [],
      order: 1,
    },
    {
      id: generateId(),
      title: "Pick up groceries for the week",
      notes: "Oats, coffee beans, greens, olive oil, and berries.",
      completed: false,
      completedAt: null,
      createdAt: now,
      dueDate: addDays(todayKey, 1),
      priority: "low",
      flagged: false,
      listId: "errands",
      recurrence: "weekly",
      subtasks: [],
      order: 2,
    },
    {
      id: generateId(),
      title: "Read 20 pages of a technical book",
      notes: "Jot down one takeaway worth applying in current projects.",
      completed: false,
      completedAt: null,
      createdAt: now,
      dueDate: todayKey,
      priority: "low",
      flagged: false,
      listId: "learning",
      recurrence: "daily",
      subtasks: [],
      order: 3,
    },
    {
      id: generateId(),
      title: "30-minute walk outside",
      notes: "Screen-free break to reset energy.",
      completed: true,
      completedAt: now,
      createdAt: now,
      dueDate: todayKey,
      priority: "low",
      flagged: false,
      listId: "personal",
      recurrence: "daily",
      subtasks: [],
      order: 4,
    },
  ];

  return {
    version: CURRENT_SCHEMA_VERSION,
    lists: DEFAULT_LISTS.map((l) => ({ ...l })),
    tasks,
  };
}

/**
 * Validates and normalizes untrusted JSON into AppData.
 * Also supports migrating legacy task arrays (`{ id, title, completed, createdAt }[]`).
 */
export function parseImportedData(raw: unknown): AppData | null {
  if (Array.isArray(raw)) {
    const lists = DEFAULT_LISTS.map((l) => ({ ...l }));
    const validIds = new Set(lists.map((l) => l.id));
    const tasks = normalizeTasks(raw, validIds, lists[0].id);
    if (raw.length > 0 && tasks.length === 0) return null;
    return {
      version: CURRENT_SCHEMA_VERSION,
      lists,
      tasks,
    };
  }

  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.tasks)) return null;

  const lists = normalizeLists(obj.lists);
  const validIds = new Set(lists.map((l) => l.id));
  const tasks = normalizeTasks(obj.tasks, validIds, lists[0].id);

  return {
    version: CURRENT_SCHEMA_VERSION,
    lists,
    tasks,
  };
}

export function loadAppData(): AppData {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = parseImportedData(JSON.parse(stored));
      if (parsed) return parsed;
    }

    // Seamless migration from the original repo's vanilla TASKS key
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      const migrated = parseImportedData(JSON.parse(legacy));
      if (migrated && migrated.tasks.length > 0) {
        saveAppData(migrated);
        return migrated;
      }
    }
  } catch {
    // Corrupted storage falls back cleanly to starter data
  }

  const starter = createStarterData();
  saveAppData(starter);
  return starter;
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota or privacy-mode storage errors
  }
}

export function serializeAppData(data: AppData): string {
  return JSON.stringify(
    {
      version: CURRENT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      lists: data.lists,
      tasks: data.tasks,
    },
    null,
    2
  );
}
