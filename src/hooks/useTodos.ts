import { useCallback, useEffect, useRef, useState } from "react";
import type {
  AppData,
  NewTaskInput,
  Task,
  TaskList,
  UndoAction,
} from "../types/todo";
import { getNextOccurrence, getTodayKey } from "../utils/dates";
import { generateId } from "../utils/id";
import {
  loadAppData,
  parseImportedData,
  saveAppData,
  STORAGE_KEY,
} from "../utils/storage";

export function useTodos() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [undoAction, setUndoAction] = useState<UndoAction | null>(null);
  const undoTimerRef = useRef<number | null>(null);
  const dataRef = useRef<AppData>(data);

  dataRef.current = data;

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  // Keep multiple open browser tabs in sync
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        const parsed = parseImportedData(JSON.parse(event.newValue));
        if (parsed) setData(parsed);
      } catch {
        // Ignore malformed external writes
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  const showUndo = useCallback((message: string, undo: () => void) => {
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
    }
    const id = generateId();
    setUndoAction({ id, message, undo });
    undoTimerRef.current = window.setTimeout(() => {
      setUndoAction((current) => (current?.id === id ? null : current));
      undoTimerRef.current = null;
    }, 5500);
  }, []);

  const dismissUndo = useCallback(() => {
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    setUndoAction(null);
  }, []);

  const triggerUndo = useCallback(() => {
    if (!undoAction) return;
    undoAction.undo();
    dismissUndo();
  }, [undoAction, dismissUndo]);

  const addTask = useCallback((input: NewTaskInput): Task | null => {
    const trimmed = input.title.trim();
    if (!trimmed) return null;

    const current = dataRef.current;
    const minOrder = current.tasks.reduce(
      (min, task) => Math.min(min, task.order),
      0
    );
    const fallbackListId = current.lists[0]?.id ?? "personal";
    const listId =
      input.listId && current.lists.some((l) => l.id === input.listId)
        ? input.listId
        : fallbackListId;

    const created: Task = {
      id: generateId(),
      title: trimmed,
      notes: input.notes?.trim() ?? "",
      completed: false,
      completedAt: null,
      createdAt: new Date().toISOString(),
      dueDate: input.dueDate ?? null,
      priority: input.priority ?? "medium",
      flagged: Boolean(input.flagged),
      listId,
      recurrence: input.recurrence ?? "none",
      subtasks: [],
      order: minOrder - 1,
    };

    setData((prev) => ({
      ...prev,
      tasks: [created, ...prev.tasks],
    }));

    return created;
  }, []);

  const updateTask = useCallback(
    (taskId: string, patch: Partial<Omit<Task, "id" | "createdAt">>) => {
      setData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) =>
          task.id === taskId ? { ...task, ...patch } : task
        ),
      }));
    },
    []
  );

  const toggleTask = useCallback(
    (taskId: string) => {
      const target = dataRef.current.tasks.find((t) => t.id === taskId);
      if (!target) return;

      const todayKey = getTodayKey();
      const nextCompleted = !target.completed;
      const now = new Date().toISOString();
      const nextDueDate =
        nextCompleted && target.recurrence !== "none"
          ? getNextOccurrence(target.dueDate, target.recurrence, todayKey)
          : null;
      const nextId = nextDueDate ? generateId() : null;

      setData((prev) => {
        const current = prev.tasks.find((t) => t.id === taskId);
        if (!current) return prev;

        const updatedTasks = prev.tasks.map((task) =>
          task.id === taskId
            ? {
                ...task,
                completed: nextCompleted,
                completedAt: nextCompleted ? now : null,
              }
            : task
        );

        if (nextDueDate && nextId) {
          const minOrder = prev.tasks.reduce(
            (min, task) => Math.min(min, task.order),
            0
          );
          const nextTask: Task = {
            ...current,
            id: nextId,
            completed: false,
            completedAt: null,
            createdAt: now,
            dueDate: nextDueDate,
            subtasks: current.subtasks.map((st) => ({
              ...st,
              id: generateId(),
              completed: false,
            })),
            order: minOrder - 1,
          };
          return { ...prev, tasks: [nextTask, ...updatedTasks] };
        }

        return { ...prev, tasks: updatedTasks };
      });

      if (nextDueDate && nextId) {
        const snapshot = target;
        showUndo("Completed. Next occurrence scheduled.", () => {
          setData((prev) => ({
            ...prev,
            tasks: prev.tasks
              .filter((t) => t.id !== nextId)
              .map((t) => (t.id === snapshot.id ? snapshot : t)),
          }));
        });
      }
    },
    [showUndo]
  );

  const toggleFlag = useCallback((taskId: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === taskId ? { ...task, flagged: !task.flagged } : task
      ),
    }));
  }, []);

  const deleteTask = useCallback(
    (taskId: string) => {
      const removed = dataRef.current.tasks.find((t) => t.id === taskId);
      if (!removed) return;

      setData((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
      }));

      showUndo(`Deleted "${removed.title}"`, () => {
        setData((prev) => {
          if (prev.tasks.some((t) => t.id === removed.id)) return prev;
          return { ...prev, tasks: [removed, ...prev.tasks] };
        });
      });
    },
    [showUndo]
  );

  const duplicateTask = useCallback((taskId: string): Task | null => {
    const target = dataRef.current.tasks.find((t) => t.id === taskId);
    if (!target) return null;

    const minOrder = dataRef.current.tasks.reduce(
      (min, task) => Math.min(min, task.order),
      0
    );
    const duplicated: Task = {
      ...target,
      id: generateId(),
      title: `${target.title} (copy)`,
      completed: false,
      completedAt: null,
      createdAt: new Date().toISOString(),
      subtasks: target.subtasks.map((st) => ({
        ...st,
        id: generateId(),
        completed: false,
      })),
      order: minOrder - 1,
    };

    setData((prev) => ({ ...prev, tasks: [duplicated, ...prev.tasks] }));
    return duplicated;
  }, []);

  const clearCompleted = useCallback(() => {
    const removedTasks = dataRef.current.tasks.filter((t) => t.completed);
    if (removedTasks.length === 0) return;

    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => !t.completed),
    }));

    showUndo(
      `Cleared ${removedTasks.length} completed ${
        removedTasks.length === 1 ? "task" : "tasks"
      }`,
      () => {
        setData((prev) => {
          const existingIds = new Set(prev.tasks.map((t) => t.id));
          const restored = removedTasks.filter((t) => !existingIds.has(t.id));
          return { ...prev, tasks: [...prev.tasks, ...restored] };
        });
      }
    );
  }, [showUndo]);

  const rescheduleOverdueToToday = useCallback(() => {
    const todayKey = getTodayKey();
    const saved = new Map<string, string | null>();
    for (const task of dataRef.current.tasks) {
      if (!task.completed && task.dueDate && task.dueDate < todayKey) {
        saved.set(task.id, task.dueDate);
      }
    }
    if (saved.size === 0) return;

    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        saved.has(task.id) ? { ...task, dueDate: todayKey } : task
      ),
    }));

    const count = saved.size;
    showUndo(
      `Rescheduled ${count} overdue ${count === 1 ? "task" : "tasks"} to today`,
      () => {
        setData((prev) => ({
          ...prev,
          tasks: prev.tasks.map((task) =>
            saved.has(task.id)
              ? { ...task, dueDate: saved.get(task.id) ?? null }
              : task
          ),
        }));
      }
    );
  }, [showUndo]);

  const reorderTasks = useCallback((draggedId: string, targetId: string) => {
    if (draggedId === targetId) return;
    setData((prev) => {
      const sorted = [...prev.tasks].sort((a, b) => a.order - b.order);
      const fromIndex = sorted.findIndex((t) => t.id === draggedId);
      const toIndex = sorted.findIndex((t) => t.id === targetId);
      if (fromIndex === -1 || toIndex === -1) return prev;

      const [moved] = sorted.splice(fromIndex, 1);
      sorted.splice(toIndex, 0, moved);

      const orderMap = new Map<string, number>();
      sorted.forEach((task, idx) => {
        orderMap.set(task.id, idx);
      });

      return {
        ...prev,
        tasks: prev.tasks.map((task) => ({
          ...task,
          order: orderMap.get(task.id) ?? task.order,
        })),
      };
    });
  }, []);

  // Subtask helpers
  const addSubtask = useCallback((taskId: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === taskId
          ? {
              ...task,
              subtasks: [
                ...task.subtasks,
                { id: generateId(), title: trimmed, completed: false },
              ],
            }
          : task
      ),
    }));
  }, []);

  const toggleSubtask = useCallback((taskId: string, subtaskId: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === taskId
          ? {
              ...task,
              subtasks: task.subtasks.map((st) =>
                st.id === subtaskId ? { ...st, completed: !st.completed } : st
              ),
            }
          : task
      ),
    }));
  }, []);

  const deleteSubtask = useCallback((taskId: string, subtaskId: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === taskId
          ? {
              ...task,
              subtasks: task.subtasks.filter((st) => st.id !== subtaskId),
            }
          : task
      ),
    }));
  }, []);

  // List helpers
  const addList = useCallback((name: string, color: string): TaskList | null => {
    const trimmed = name.trim();
    if (!trimmed) return null;
    const newList: TaskList = {
      id: generateId(),
      name: trimmed,
      color,
    };
    setData((prev) => ({
      ...prev,
      lists: [...prev.lists, newList],
    }));
    return newList;
  }, []);

  const deleteList = useCallback(
    (listId: string) => {
      setData((prev) => {
        if (prev.lists.length <= 1) return prev;
        const remaining = prev.lists.filter((l) => l.id !== listId);
        const fallbackId = remaining[0].id;
        return {
          ...prev,
          lists: remaining,
          tasks: prev.tasks.map((task) =>
            task.listId === listId ? { ...task, listId: fallbackId } : task
          ),
        };
      });
    },
    []
  );

  const replaceAllData = useCallback((nextData: AppData) => {
    setData(nextData);
  }, []);

  const resetToEmpty = useCallback(() => {
    const previous = dataRef.current;
    setData((prev) => ({ ...prev, tasks: [] }));
    showUndo("Cleared all tasks", () => {
      setData(previous);
    });
  }, [showUndo]);

  return {
    tasks: data.tasks,
    lists: data.lists,
    data,
    undoAction,
    dismissUndo,
    triggerUndo,
    addTask,
    updateTask,
    toggleTask,
    toggleFlag,
    deleteTask,
    duplicateTask,
    clearCompleted,
    rescheduleOverdueToToday,
    reorderTasks,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
    addList,
    deleteList,
    replaceAllData,
    resetToEmpty,
  };
}
