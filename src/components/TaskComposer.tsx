import React, { useEffect, useState } from "react";
import {
  RECURRENCE_LABEL,
  type ActiveView,
  type NewTaskInput,
  type Priority,
  type Recurrence,
  type TaskList,
} from "../types/todo";
import { addDays, getTodayKey } from "../utils/dates";
import {
  CalendarIcon,
  FlagIcon,
  PlusIcon,
  RepeatIcon,
} from "./Icons";

interface TaskComposerProps {
  activeView: ActiveView;
  lists: TaskList[];
  inputRef: React.RefObject<HTMLInputElement>;
  onAddTask: (input: NewTaskInput) => void;
}

export const TaskComposer: React.FC<TaskComposerProps> = ({
  activeView,
  lists,
  inputRef,
  onAddTask,
}) => {
  const defaultListId =
    activeView.kind === "list" ? activeView.id : (lists[0]?.id ?? "personal");
  const defaultDueDate =
    activeView.kind === "smart" && activeView.id === "today"
      ? getTodayKey()
      : activeView.kind === "smart" && activeView.id === "upcoming"
      ? addDays(getTodayKey(), 1)
      : "";
  const defaultFlagged =
    activeView.kind === "smart" && activeView.id === "flagged";

  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [dueDate, setDueDate] = useState<string>(defaultDueDate);
  const [priority, setPriority] = useState<Priority>("medium");
  const [listId, setListId] = useState<string>(defaultListId);
  const [recurrence, setRecurrence] = useState<Recurrence>("none");
  const [flagged, setFlagged] = useState<boolean>(defaultFlagged);
  const [expanded, setExpanded] = useState(false);

  // Sync sensible defaults when switching views if user hasn't started typing
  useEffect(() => {
    if (title.trim().length > 0) return;
    setListId(
      activeView.kind === "list" ? activeView.id : (lists[0]?.id ?? "personal")
    );
    setDueDate(
      activeView.kind === "smart" && activeView.id === "today"
        ? getTodayKey()
        : activeView.kind === "smart" && activeView.id === "upcoming"
        ? addDays(getTodayKey(), 1)
        : ""
    );
    setFlagged(activeView.kind === "smart" && activeView.id === "flagged");
  }, [activeView, lists, title]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    onAddTask({
      title: trimmed,
      notes,
      dueDate: dueDate || null,
      priority,
      flagged,
      listId,
      recurrence,
    });

    setTitle("");
    setNotes("");
    setRecurrence("none");
    setPriority("medium");
    setExpanded(false);
    inputRef.current?.focus();
  };

  const todayKey = getTodayKey();
  const tomorrowKey = addDays(todayKey, 1);

  return (
    <form
      className={`composer ${expanded ? "composer-expanded" : ""}`}
      onSubmit={handleSubmit}
    >
      <div className="composer-main">
        <span className="composer-plus" aria-hidden="true">
          <PlusIcon size={17} />
        </span>
        <input
          ref={inputRef}
          type="text"
          className="composer-input"
          placeholder="Add a task… (press N to focus)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onFocus={() => setExpanded(true)}
          aria-label="New task title"
        />
        <button
          type="submit"
          className="btn-primary composer-submit"
          disabled={!title.trim()}
        >
          Add
        </button>
      </div>

      {expanded && (
        <div className="composer-details">
          <input
            type="text"
            className="composer-notes"
            placeholder="Add notes (optional)…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            aria-label="Task notes"
          />

          <div className="composer-controls">
            <div className="composer-pills">
              <div className="pill-group" role="group" aria-label="Quick due date">
                <button
                  type="button"
                  className={`chip-btn ${dueDate === todayKey ? "active" : ""}`}
                  onClick={() =>
                    setDueDate(dueDate === todayKey ? "" : todayKey)
                  }
                >
                  Today
                </button>
                <button
                  type="button"
                  className={`chip-btn ${dueDate === tomorrowKey ? "active" : ""}`}
                  onClick={() =>
                    setDueDate(dueDate === tomorrowKey ? "" : tomorrowKey)
                  }
                >
                  Tomorrow
                </button>
                <label className="chip-input-wrap" title="Choose due date">
                  <CalendarIcon size={13} />
                  <input
                    type="date"
                    className="chip-date-input"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    aria-label="Due date"
                  />
                </label>
              </div>

              <select
                className={`chip-select priority-select-${priority}`}
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                aria-label="Priority"
              >
                <option value="low">Low priority</option>
                <option value="medium">Medium priority</option>
                <option value="high">High priority</option>
              </select>

              <select
                className="chip-select"
                value={listId}
                onChange={(e) => setListId(e.target.value)}
                aria-label="List"
              >
                {lists.map((list) => (
                  <option key={list.id} value={list.id}>
                    {list.name}
                  </option>
                ))}
              </select>

              <label className="chip-select-wrap" title="Recurrence">
                <RepeatIcon size={12} />
                <select
                  className="chip-select-bare"
                  value={recurrence}
                  onChange={(e) => setRecurrence(e.target.value as Recurrence)}
                  aria-label="Repeat"
                >
                  {(Object.keys(RECURRENCE_LABEL) as Recurrence[]).map((r) => (
                    <option key={r} value={r}>
                      {r === "none" ? "No repeat" : RECURRENCE_LABEL[r]}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                className={`chip-btn chip-flag ${flagged ? "active-flag" : ""}`}
                onClick={() => setFlagged((v) => !v)}
                aria-pressed={flagged}
                title="Flag task"
              >
                <FlagIcon size={13} filled={flagged} />
                <span>Flag</span>
              </button>
            </div>

            <button
              type="button"
              className="btn-ghost btn-xs"
              onClick={() => setExpanded(false)}
            >
              Collapse
            </button>
          </div>
        </div>
      )}
    </form>
  );
};
