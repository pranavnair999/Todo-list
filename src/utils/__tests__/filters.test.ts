import { describe, expect, it } from "vitest";
import type { Task } from "../../types/todo";
import { computeViewCounts, filterTasks } from "../filters";

function makeTask(overrides: Partial<Task> & { id: string; title: string }): Task {
  return {
    notes: "",
    completed: false,
    completedAt: null,
    createdAt: "2026-12-20T09:00:00.000Z",
    dueDate: null,
    priority: "medium",
    flagged: false,
    listId: "work",
    recurrence: "none",
    subtasks: [],
    order: 0,
    ...overrides,
  };
}

const sampleTasks: Task[] = [
  makeTask({
    id: "1",
    title: "Ship release notes",
    dueDate: "2026-12-22",
    priority: "high",
    listId: "work",
    order: 0,
  }),
  makeTask({
    id: "2",
    title: "Weekly planning",
    notes: "Review Q1 roadmap",
    dueDate: "2026-12-23",
    priority: "medium",
    flagged: true,
    listId: "work",
    order: 1,
  }),
  makeTask({
    id: "3",
    title: "Book dentist",
    dueDate: "2026-12-28",
    priority: "low",
    listId: "personal",
    order: 2,
  }),
  makeTask({
    id: "4",
    title: "Renew domain",
    completed: true,
    completedAt: "2026-12-23T08:00:00.000Z",
    dueDate: "2026-12-23",
    listId: "personal",
    order: 3,
  }),
];

describe("filters and view counts", () => {
  const today = "2026-12-23";

  it("computes accurate smart, list, overdue, and today progress counts", () => {
    const counts = computeViewCounts(sampleTasks, today);
    expect(counts.smart.all).toBe(3);
    expect(counts.smart.today).toBe(2); // overdue + due today
    expect(counts.smart.upcoming).toBe(1);
    expect(counts.smart.flagged).toBe(1);
    expect(counts.smart.completed).toBe(1);
    expect(counts.overdue).toBe(1);
    expect(counts.lists.work).toBe(2);
    expect(counts.lists.personal).toBe(1);
    expect(counts.todayCompleted).toBe(1);
    expect(counts.todayTotal).toBe(2);
  });

  it("filters by search across title, notes, and subtasks", () => {
    const result = filterTasks(sampleTasks, {
      view: { kind: "smart", id: "all" },
      searchQuery: "roadmap",
      priorityFilter: "all",
      showCompleted: false,
      sortBy: "smart",
      todayKey: today,
    });
    expect(result.map((t) => t.id)).toEqual(["2"]);
  });

  it("sorts flagged tasks before due date in smart order", () => {
    const result = filterTasks(sampleTasks, {
      view: { kind: "smart", id: "today" },
      searchQuery: "",
      priorityFilter: "all",
      showCompleted: false,
      sortBy: "smart",
      todayKey: today,
    });
    expect(result.map((t) => t.id)).toEqual(["2", "1"]);
  });
});
