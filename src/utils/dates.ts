import type { Recurrence } from "../types/todo";

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Formats a local Date instance as YYYY-MM-DD without UTC shifting.
 */
export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Parses a YYYY-MM-DD string into a local midnight Date.
 * Returns null if the string is invalid.
 */
export function parseDateKey(dateKey: string): Date | null {
  if (!DATE_KEY_PATTERN.test(dateKey)) return null;
  const [yearStr, monthStr, dayStr] = dateKey.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function getTodayKey(now: Date = new Date()): string {
  return toDateKey(now);
}

export function addDays(dateKey: string, days: number): string {
  const date = parseDateKey(dateKey);
  if (!date) return dateKey;
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

export function isValidDateKey(value: unknown): value is string {
  return typeof value === "string" && parseDateKey(value) !== null;
}

export function isOverdue(
  dueDate: string | null,
  completed: boolean,
  todayKey: string = getTodayKey()
): boolean {
  if (!dueDate || completed) return false;
  return dueDate < todayKey;
}

export function isToday(
  dueDate: string | null,
  todayKey: string = getTodayKey()
): boolean {
  if (!dueDate) return false;
  return dueDate === todayKey;
}

export function isUpcoming(
  dueDate: string | null,
  todayKey: string = getTodayKey()
): boolean {
  if (!dueDate) return false;
  return dueDate > todayKey;
}

export function differenceInDays(fromKey: string, toKey: string): number {
  const from = parseDateKey(fromKey);
  const to = parseDateKey(toKey);
  if (!from || !to) return 0;
  const msPerDay = 86_400_000;
  return Math.round((to.getTime() - from.getTime()) / msPerDay);
}

/**
 * Computes the next due date key when a recurring task is completed.
 * Base date starts from today if the task was already overdue so users
 * don't have to clear a backlog of stale dates.
 */
export function getNextOccurrence(
  currentDueDate: string | null,
  recurrence: Recurrence,
  todayKey: string = getTodayKey()
): string | null {
  if (recurrence === "none") return null;

  const baseKey =
    currentDueDate && currentDueDate >= todayKey ? currentDueDate : todayKey;
  const baseDate = parseDateKey(baseKey);
  if (!baseDate) return todayKey;

  switch (recurrence) {
    case "daily":
      baseDate.setDate(baseDate.getDate() + 1);
      return toDateKey(baseDate);
    case "weekdays": {
      do {
        baseDate.setDate(baseDate.getDate() + 1);
      } while (baseDate.getDay() === 0 || baseDate.getDay() === 6);
      return toDateKey(baseDate);
    }
    case "weekly":
      baseDate.setDate(baseDate.getDate() + 7);
      return toDateKey(baseDate);
    case "monthly": {
      const targetDay = baseDate.getDate();
      baseDate.setDate(1);
      baseDate.setMonth(baseDate.getMonth() + 1);
      const lastDay = new Date(
        baseDate.getFullYear(),
        baseDate.getMonth() + 1,
        0
      ).getDate();
      baseDate.setDate(Math.min(targetDay, lastDay));
      return toDateKey(baseDate);
    }
  }
}

export function formatDueDate(
  dueDate: string,
  todayKey: string = getTodayKey()
): string {
  const date = parseDateKey(dueDate);
  if (!date) return dueDate;

  const diff = differenceInDays(todayKey, dueDate);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff > 1 && diff < 7) {
    return date.toLocaleDateString(undefined, { weekday: "short" });
  }

  const todayDate = parseDateKey(todayKey);
  const sameYear =
    todayDate !== null && date.getFullYear() === todayDate.getFullYear();

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

export function formatHeaderDate(now: Date = new Date()): string {
  return now.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

export function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
