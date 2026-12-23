import { describe, expect, it } from "vitest";
import {
  addDays,
  formatDueDate,
  getNextOccurrence,
  isOverdue,
  isToday,
  isUpcoming,
  parseDateKey,
  toDateKey,
} from "../dates";

describe("date helpers", () => {
  it("parses valid local YYYY-MM-DD keys and rejects invalid ones", () => {
    const parsed = parseDateKey("2026-12-23");
    expect(parsed).not.toBeNull();
    expect(toDateKey(parsed!)).toBe("2026-12-23");
    expect(parseDateKey("2026-02-30")).toBeNull();
    expect(parseDateKey("not-a-date")).toBeNull();
  });

  it("classifies overdue, today, and upcoming tasks accurately", () => {
    const today = "2026-12-23";
    expect(isOverdue("2026-12-22", false, today)).toBe(true);
    expect(isOverdue("2026-12-22", true, today)).toBe(false);
    expect(isToday("2026-12-23", today)).toBe(true);
    expect(isUpcoming("2026-12-24", today)).toBe(true);
    expect(isUpcoming("2026-12-23", today)).toBe(false);
  });

  it("formats relative due dates clearly", () => {
    const today = "2026-12-23";
    expect(formatDueDate(today, today)).toBe("Today");
    expect(formatDueDate(addDays(today, 1), today)).toBe("Tomorrow");
    expect(formatDueDate(addDays(today, -1), today)).toBe("Yesterday");
  });

  it("calculates next occurrence for recurring tasks", () => {
    expect(getNextOccurrence("2026-12-23", "daily", "2026-12-23")).toBe(
      "2026-12-24"
    );
    // Friday Dec 25 -> skips weekend to Monday Dec 28
    expect(getNextOccurrence("2026-12-25", "weekdays", "2026-12-25")).toBe(
      "2026-12-28"
    );
    expect(getNextOccurrence("2026-12-23", "weekly", "2026-12-23")).toBe(
      "2026-12-30"
    );
    // Clamps month-end dates properly (Jan 31 -> Feb 28)
    expect(getNextOccurrence("2026-01-31", "monthly", "2026-01-31")).toBe(
      "2026-02-28"
    );
    // Overdue recurring task advances from today rather than staying in the past
    expect(getNextOccurrence("2026-12-01", "daily", "2026-12-23")).toBe(
      "2026-12-24"
    );
    expect(getNextOccurrence("2026-12-23", "none", "2026-12-23")).toBeNull();
  });
});
