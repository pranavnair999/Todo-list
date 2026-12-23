import type {
  ActiveView,
  Priority,
  SmartView,
  SortOption,
  Task,
} from "../types/todo";
import { getTodayKey, isOverdue, isToday, isUpcoming } from "./dates";

const PRIORITY_RANK: Record<Priority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export interface FilterOptions {
  view: ActiveView;
  searchQuery: string;
  priorityFilter: Priority | "all";
  showCompleted: boolean;
  sortBy: SortOption;
  todayKey?: string;
}

export interface ViewCounts {
  smart: Record<SmartView, number>;
  lists: Record<string, number>;
  overdue: number;
  todayCompleted: number;
  todayTotal: number;
}

export function matchesSearch(task: Task, rawQuery: string): boolean {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return true;
  if (task.title.toLowerCase().includes(query)) return true;
  if (task.notes.toLowerCase().includes(query)) return true;
  return task.subtasks.some((st) => st.title.toLowerCase().includes(query));
}

export function filterTasks(tasks: Task[], options: FilterOptions): Task[] {
  const todayKey = options.todayKey ?? getTodayKey();
  const { view, searchQuery, priorityFilter, showCompleted, sortBy } = options;

  const filtered = tasks.filter((task) => {
    if (priorityFilter !== "all" && task.priority !== priorityFilter) {
      return false;
    }

    if (!matchesSearch(task, searchQuery)) {
      return false;
    }

    if (view.kind === "list") {
      if (task.listId !== view.id) return false;
      return showCompleted ? true : !task.completed;
    }

    switch (view.id) {
      case "all":
        return showCompleted ? true : !task.completed;
      case "today": {
        const dueTodayOrOverdue =
          task.dueDate !== null && task.dueDate <= todayKey;
        if (!dueTodayOrOverdue) return false;
        return showCompleted ? true : !task.completed;
      }
      case "upcoming":
        if (task.completed) return false;
        return isUpcoming(task.dueDate, todayKey);
      case "flagged":
        if (!task.flagged) return false;
        return showCompleted ? true : !task.completed;
      case "completed":
        return task.completed;
    }
  });

  return sortTasks(filtered, sortBy);
}

export function sortTasks(tasks: Task[], sortBy: SortOption): Task[] {
  const copy = [...tasks];

  copy.sort((a, b) => {
    // Always keep completed tasks below active ones when mixed
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }

    if (a.completed && b.completed && sortBy !== "title") {
      return (b.completedAt ?? b.createdAt).localeCompare(
        a.completedAt ?? a.createdAt
      );
    }

    switch (sortBy) {
      case "manual":
        return a.order - b.order;
      case "dueDate": {
        if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
          return a.dueDate.localeCompare(b.dueDate);
        }
        if (a.dueDate && !b.dueDate) return -1;
        if (!a.dueDate && b.dueDate) return 1;
        return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      }
      case "priority": {
        const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        if (pDiff !== 0) return pDiff;
        if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
          return a.dueDate.localeCompare(b.dueDate);
        }
        return a.order - b.order;
      }
      case "created":
        return b.createdAt.localeCompare(a.createdAt);
      case "title":
        return a.title.localeCompare(b.title, undefined, {
          sensitivity: "base",
        });
      case "smart":
      default: {
        // Flagged first, then due date, then priority, then manual order
        if (a.flagged !== b.flagged) return a.flagged ? -1 : 1;
        if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
          return a.dueDate.localeCompare(b.dueDate);
        }
        if (a.dueDate && !b.dueDate) return -1;
        if (!a.dueDate && b.dueDate) return 1;
        const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        if (pDiff !== 0) return pDiff;
        return a.order - b.order;
      }
    }
  });

  return copy;
}

export function computeViewCounts(
  tasks: Task[],
  todayKey: string = getTodayKey()
): ViewCounts {
  const smart: Record<SmartView, number> = {
    all: 0,
    today: 0,
    upcoming: 0,
    flagged: 0,
    completed: 0,
  };
  const lists: Record<string, number> = {};
  let overdue = 0;
  let todayCompleted = 0;
  let todayTotal = 0;

  for (const task of tasks) {
    if (isToday(task.dueDate, todayKey)) {
      todayTotal += 1;
      if (task.completed) todayCompleted += 1;
    }

    if (task.completed) {
      smart.completed += 1;
      continue;
    }

    smart.all += 1;
    lists[task.listId] = (lists[task.listId] ?? 0) + 1;

    if (task.flagged) smart.flagged += 1;
    if (isOverdue(task.dueDate, task.completed, todayKey)) {
      overdue += 1;
      smart.today += 1;
    } else if (isToday(task.dueDate, todayKey)) {
      smart.today += 1;
    } else if (isUpcoming(task.dueDate, todayKey)) {
      smart.upcoming += 1;
    }
  }

  return { smart, lists, overdue, todayCompleted, todayTotal };
}
