import { describe, expect, it } from "vitest";
import { parseImportedData } from "../storage";

describe("storage parsing and legacy migration", () => {
  it("migrates legacy vanilla TASKS arrays cleanly", () => {
    const legacy = [
      {
        id: "abc-123",
        title: "Buy milk",
        completed: false,
        createdAt: "2026-07-06T12:00:00.000Z",
      },
    ];
    const parsed = parseImportedData(legacy);
    expect(parsed).not.toBeNull();
    expect(parsed!.tasks).toHaveLength(1);
    expect(parsed!.tasks[0].title).toBe("Buy milk");
    expect(parsed!.tasks[0].priority).toBe("medium");
    expect(parsed!.tasks[0].listId).toBe(parsed!.lists[0].id);
  });

  it("sanitizes invalid fields and rejects malformed payloads", () => {
    expect(parseImportedData({ invalid: true })).toBeNull();
    expect(parseImportedData("hello")).toBeNull();

    const imported = parseImportedData({
      version: 1,
      lists: [{ id: "custom", name: "Side Projects", color: "#0f766e" }],
      tasks: [
        {
          id: "t1",
          title: "  Write tests  ",
          dueDate: "bad-date",
          priority: "urgent",
          recurrence: "yearly",
          listId: "missing-list",
          subtasks: [{ title: "Cover edge cases", completed: true }, {}],
        },
        { title: "   " },
      ],
    });

    expect(imported).not.toBeNull();
    expect(imported!.tasks).toHaveLength(1);
    expect(imported!.tasks[0].title).toBe("Write tests");
    expect(imported!.tasks[0].dueDate).toBeNull();
    expect(imported!.tasks[0].priority).toBe("medium");
    expect(imported!.tasks[0].recurrence).toBe("none");
    expect(imported!.tasks[0].listId).toBe("custom");
    expect(imported!.tasks[0].subtasks).toHaveLength(1);
  });
});
