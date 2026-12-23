import React from "react";
import type { Task, TaskList } from "../types/todo";
import { formatDueDate, isOverdue, isToday } from "../utils/dates";
import {
  CalendarIcon,
  CheckIcon,
  FlagIcon,
  GripIcon,
  RepeatIcon,
  SubtaskIcon,
  TrashIcon,
} from "./Icons";

interface TaskItemProps {
  task: Task;
  list: TaskList | undefined;
  selected: boolean;
  todayKey: string;
  draggable: boolean;
  isDragOver: boolean;
  onToggle: (id: string) => void;
  onToggleFlag: (id: string) => void;
  onDelete: (id: string) => void;
  onSelect: (id: string) => void;
  onDragStart: (id: string) => void;
  onDragOver: (e: React.DragEvent, id: string) => void;
  onDrop: (id: string) => void;
  onDragEnd: () => void;
}

export const TaskItem: React.FC<TaskItemProps> = ({
  task,
  list,
  selected,
  todayKey,
  draggable,
  isDragOver,
  onToggle,
  onToggleFlag,
  onDelete,
  onSelect,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}) => {
  const overdue = isOverdue(task.dueDate, task.completed, todayKey);
  const dueToday = isToday(task.dueDate, todayKey);
  const completedSubtasks = task.subtasks.filter((s) => s.completed).length;

  return (
    <li
      className={`task-row ${task.completed ? "is-completed" : ""} ${
        selected ? "is-selected" : ""
      } ${isDragOver ? "is-drag-over" : ""}`}
      draggable={draggable && !task.completed}
      onDragStart={() => onDragStart(task.id)}
      onDragOver={(e) => onDragOver(e, task.id)}
      onDrop={() => onDrop(task.id)}
      onDragEnd={onDragEnd}
    >
      {draggable && !task.completed && (
        <span className="task-drag-handle" title="Drag to reorder" aria-hidden="true">
          <GripIcon size={13} />
        </span>
      )}

      <button
        type="button"
        className={`task-checkbox priority-${task.priority} ${
          task.completed ? "checked" : ""
        }`}
        onClick={(e) => {
          e.stopPropagation();
          onToggle(task.id);
        }}
        aria-label={
          task.completed
            ? `Mark "${task.title}" incomplete`
            : `Complete "${task.title}"`
        }
        aria-pressed={task.completed}
      >
        {task.completed && <CheckIcon size={12} />}
      </button>

      <div
        className="task-body"
        role="button"
        tabIndex={0}
        onClick={() => onSelect(task.id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect(task.id);
          }
        }}
      >
        <div className="task-title-line">
          <span className="task-title">{task.title}</span>
          {task.priority === "high" && !task.completed && (
            <span className="priority-pill priority-pill-high">High</span>
          )}
        </div>

        {(task.dueDate ||
          list ||
          task.subtasks.length > 0 ||
          task.recurrence !== "none" ||
          task.notes.trim().length > 0) && (
          <div className="task-meta">
            {task.dueDate && (
              <span
                className={`meta-chip ${
                  overdue ? "meta-overdue" : dueToday ? "meta-today" : ""
                }`}
              >
                <CalendarIcon size={12} />
                <span>{formatDueDate(task.dueDate, todayKey)}</span>
              </span>
            )}

            {task.recurrence !== "none" && (
              <span className="meta-chip" title={`Repeats ${task.recurrence}`}>
                <RepeatIcon size={12} />
                <span className="meta-cap">{task.recurrence}</span>
              </span>
            )}

            {task.subtasks.length > 0 && (
              <span className="meta-chip" title="Subtasks completed">
                <SubtaskIcon size={12} />
                <span>
                  {completedSubtasks}/{task.subtasks.length}
                </span>
              </span>
            )}

            {list && (
              <span className="meta-chip">
                <span
                  className="meta-dot"
                  style={{ backgroundColor: list.color }}
                  aria-hidden="true"
                />
                <span>{list.name}</span>
              </span>
            )}

            {task.notes.trim().length > 0 && (
              <span className="meta-note-preview">{task.notes.trim()}</span>
            )}
          </div>
        )}
      </div>

      <div className="task-actions">
        <button
          type="button"
          className={`icon-btn icon-btn-sm flag-btn ${
            task.flagged ? "is-flagged" : ""
          }`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFlag(task.id);
          }}
          aria-label={task.flagged ? "Remove flag" : "Flag task"}
          title={task.flagged ? "Remove flag" : "Flag task"}
        >
          <FlagIcon size={15} filled={task.flagged} />
        </button>
        <button
          type="button"
          className="icon-btn icon-btn-sm delete-btn"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(task.id);
          }}
          aria-label={`Delete "${task.title}"`}
          title="Delete task"
        >
          <TrashIcon size={15} />
        </button>
      </div>
    </li>
  );
};
