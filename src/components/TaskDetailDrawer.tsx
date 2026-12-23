import React, { useEffect, useState } from "react";
import {
  RECURRENCE_LABEL,
  type Priority,
  type Recurrence,
  type Task,
  type TaskList,
} from "../types/todo";
import { addDays, formatTimestamp, getTodayKey } from "../utils/dates";
import {
  CheckIcon,
  CloseIcon,
  CopyIcon,
  FlagIcon,
  PlusIcon,
  TrashIcon,
} from "./Icons";

interface TaskDetailDrawerProps {
  task: Task | null;
  lists: TaskList[];
  onClose: () => void;
  onUpdate: (
    taskId: string,
    patch: Partial<Omit<Task, "id" | "createdAt">>
  ) => void;
  onToggle: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  onDuplicate: (taskId: string) => void;
  onAddSubtask: (taskId: string, title: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onDeleteSubtask: (taskId: string, subtaskId: string) => void;
}

export const TaskDetailDrawer: React.FC<TaskDetailDrawerProps> = ({
  task,
  lists,
  onClose,
  onUpdate,
  onToggle,
  onDelete,
  onDuplicate,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
}) => {
  const [subtaskDraft, setSubtaskDraft] = useState("");
  const [titleDraft, setTitleDraft] = useState("");

  useEffect(() => {
    setTitleDraft(task?.title ?? "");
    setSubtaskDraft("");
  }, [task?.id, task?.title]);

  if (!task) return null;

  const todayKey = getTodayKey();
  const tomorrowKey = addDays(todayKey, 1);

  const commitTitle = () => {
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== task.title) {
      onUpdate(task.id, { title: trimmed });
    } else {
      setTitleDraft(task.title);
    }
  };

  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subtaskDraft.trim()) return;
    onAddSubtask(task.id, subtaskDraft);
    setSubtaskDraft("");
  };

  return (
    <>
      <div
        className="drawer-backdrop"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="detail-drawer"
        role="dialog"
        aria-modal="false"
        aria-label="Task details"
      >
        <div className="drawer-header">
          <div className="drawer-header-left">
            <button
              type="button"
              className={`task-checkbox priority-${task.priority} ${
                task.completed ? "checked" : ""
              }`}
              onClick={() => onToggle(task.id)}
              aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
            >
              {task.completed && <CheckIcon size={12} />}
            </button>
            <span className="drawer-status-label">
              {task.completed ? "Completed" : "In progress"}
            </span>
          </div>

          <div className="drawer-header-actions">
            <button
              type="button"
              className={`icon-btn flag-btn ${task.flagged ? "is-flagged" : ""}`}
              onClick={() => onUpdate(task.id, { flagged: !task.flagged })}
              title={task.flagged ? "Remove flag" : "Flag task"}
              aria-label={task.flagged ? "Remove flag" : "Flag task"}
            >
              <FlagIcon size={16} filled={task.flagged} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => onDuplicate(task.id)}
              title="Duplicate task"
              aria-label="Duplicate task"
            >
              <CopyIcon size={16} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={onClose}
              title="Close (Esc)"
              aria-label="Close task details"
            >
              <CloseIcon size={17} />
            </button>
          </div>
        </div>

        <div className="drawer-content">
          <textarea
            className="drawer-title-input"
            value={titleDraft}
            rows={2}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitTitle();
                (e.target as HTMLTextAreaElement).blur();
              }
            }}
            aria-label="Edit task title"
          />

          <div className="drawer-field-group">
            <label className="drawer-label" htmlFor="drawer-notes">
              Notes
            </label>
            <textarea
              id="drawer-notes"
              className="drawer-textarea"
              placeholder="Add context, links, or details…"
              rows={4}
              value={task.notes}
              onChange={(e) => onUpdate(task.id, { notes: e.target.value })}
            />
          </div>

          <div className="drawer-grid">
            <div className="drawer-field-group">
              <label className="drawer-label" htmlFor="drawer-due">
                Due date
              </label>
              <input
                id="drawer-due"
                type="date"
                className="drawer-control"
                value={task.dueDate ?? ""}
                onChange={(e) =>
                  onUpdate(task.id, { dueDate: e.target.value || null })
                }
              />
              <div className="drawer-quick-dates">
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => onUpdate(task.id, { dueDate: todayKey })}
                >
                  Today
                </button>
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => onUpdate(task.id, { dueDate: tomorrowKey })}
                >
                  Tomorrow
                </button>
                {task.dueDate && (
                  <button
                    type="button"
                    className="chip-btn"
                    onClick={() => onUpdate(task.id, { dueDate: null })}
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="drawer-field-group">
              <label className="drawer-label" htmlFor="drawer-priority">
                Priority
              </label>
              <select
                id="drawer-priority"
                className="drawer-control"
                value={task.priority}
                onChange={(e) =>
                  onUpdate(task.id, { priority: e.target.value as Priority })
                }
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="drawer-field-group">
              <label className="drawer-label" htmlFor="drawer-list">
                List
              </label>
              <select
                id="drawer-list"
                className="drawer-control"
                value={task.listId}
                onChange={(e) => onUpdate(task.id, { listId: e.target.value })}
              >
                {lists.map((list) => (
                  <option key={list.id} value={list.id}>
                    {list.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="drawer-field-group">
              <label className="drawer-label" htmlFor="drawer-repeat">
                Repeat
              </label>
              <select
                id="drawer-repeat"
                className="drawer-control"
                value={task.recurrence}
                onChange={(e) =>
                  onUpdate(task.id, {
                    recurrence: e.target.value as Recurrence,
                  })
                }
              >
                {(Object.keys(RECURRENCE_LABEL) as Recurrence[]).map((r) => (
                  <option key={r} value={r}>
                    {RECURRENCE_LABEL[r]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="drawer-field-group">
            <div className="drawer-label-row">
              <span className="drawer-label">Subtasks</span>
              {task.subtasks.length > 0 && (
                <span className="drawer-subcount">
                  {task.subtasks.filter((s) => s.completed).length}/
                  {task.subtasks.length}
                </span>
              )}
            </div>

            <ul className="subtask-list">
              {task.subtasks.map((st) => (
                <li
                  key={st.id}
                  className={`subtask-row ${st.completed ? "is-completed" : ""}`}
                >
                  <button
                    type="button"
                    className={`subtask-checkbox ${
                      st.completed ? "checked" : ""
                    }`}
                    onClick={() => onToggleSubtask(task.id, st.id)}
                    aria-label={
                      st.completed
                        ? `Mark subtask "${st.title}" incomplete`
                        : `Complete subtask "${st.title}"`
                    }
                  >
                    {st.completed && <CheckIcon size={10} />}
                  </button>
                  <span className="subtask-title">{st.title}</span>
                  <button
                    type="button"
                    className="icon-btn icon-btn-sm delete-btn"
                    onClick={() => onDeleteSubtask(task.id, st.id)}
                    aria-label={`Delete subtask "${st.title}"`}
                  >
                    <TrashIcon size={13} />
                  </button>
                </li>
              ))}
            </ul>

            <form className="subtask-form" onSubmit={handleAddSubtask}>
              <PlusIcon size={15} className="subtask-plus" />
              <input
                type="text"
                className="subtask-input"
                placeholder="Add a step…"
                value={subtaskDraft}
                onChange={(e) => setSubtaskDraft(e.target.value)}
                aria-label="New subtask title"
              />
              {subtaskDraft.trim() && (
                <button type="submit" className="btn-ghost btn-xs">
                  Add
                </button>
              )}
            </form>
          </div>

          <div className="drawer-timestamps">
            <span>Created {formatTimestamp(task.createdAt)}</span>
            {task.completedAt && (
              <span>Completed {formatTimestamp(task.completedAt)}</span>
            )}
          </div>
        </div>

        <div className="drawer-footer">
          <button
            type="button"
            className="btn-danger-ghost"
            onClick={() => {
              onDelete(task.id);
              onClose();
            }}
          >
            <TrashIcon size={15} />
            <span>Delete task</span>
          </button>
        </div>
      </aside>
    </>
  );
};
