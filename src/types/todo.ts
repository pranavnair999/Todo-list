export type Priority = "low" | "medium" | "high";

export type Recurrence = "none" | "daily" | "weekdays" | "weekly" | "monthly";

export type SmartView = "all" | "today" | "upcoming" | "flagged" | "completed";

export type SortOption =
  | "smart"
  | "manual"
  | "dueDate"
  | "priority"
  | "created"
  | "title";

export type ActiveView =
  | { kind: "smart"; id: SmartView }
  | { kind: "list"; id: string };

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskList {
  id: string;
  name: string;
  color: string;
}

export interface Task {
  id: string;
  title: string;
  notes: string;
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
  dueDate: string | null; // YYYY-MM-DD in local time
  priority: Priority;
  flagged: boolean;
  listId: string;
  recurrence: Recurrence;
  subtasks: Subtask[];
  order: number;
}

export interface AppData {
  version: number;
  tasks: Task[];
  lists: TaskList[];
}

export interface NewTaskInput {
  title: string;
  notes?: string;
  dueDate?: string | null;
  priority?: Priority;
  flagged?: boolean;
  listId?: string;
  recurrence?: Recurrence;
}

export type ThemeMode = "light" | "dark";

export interface UndoAction {
  id: string;
  message: string;
  undo: () => void;
}

export const LIST_COLORS = [
  "#2563eb", // cobalt
  "#0f766e", // teal
  "#7c3aed", // violet
  "#d97706", // amber
  "#dc2626", // crimson
  "#059669", // emerald
  "#db2777", // rose
  "#475569", // slate
] as const;

export const PRIORITY_LABEL: Record<Priority, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

export const RECURRENCE_LABEL: Record<Recurrence, string> = {
  none: "Does not repeat",
  daily: "Every day",
  weekdays: "Weekdays (Mon–Fri)",
  weekly: "Every week",
  monthly: "Every month",
};
