import React, { useState } from "react";
import {
  LIST_COLORS,
  type ActiveView,
  type SmartView,
  type TaskList,
  type ThemeMode,
} from "../types/todo";
import type { ViewCounts } from "../utils/filters";
import {
  CalendarDaysIcon,
  CalendarIcon,
  CheckCircleIcon,
  CheckIcon,
  DatabaseIcon,
  FlagIcon,
  InboxIcon,
  KeyboardIcon,
  MoonIcon,
  PlusIcon,
  SunIcon,
  TrashIcon,
} from "./Icons";

interface SidebarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  lists: TaskList[];
  counts: ViewCounts;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onAddList: (name: string, color: string) => void;
  onDeleteList: (listId: string) => void;
  onOpenShortcuts: () => void;
  onOpenDataModal: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const SMART_NAV: {
  id: SmartView;
  label: string;
  shortcut: string;
  icon: React.ReactNode;
}[] = [
  { id: "all", label: "All Tasks", shortcut: "1", icon: <InboxIcon /> },
  { id: "today", label: "Today", shortcut: "2", icon: <CalendarIcon /> },
  {
    id: "upcoming",
    label: "Upcoming",
    shortcut: "3",
    icon: <CalendarDaysIcon />,
  },
  { id: "flagged", label: "Flagged", shortcut: "4", icon: <FlagIcon /> },
  {
    id: "completed",
    label: "Completed",
    shortcut: "5",
    icon: <CheckCircleIcon />,
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  lists,
  counts,
  theme,
  onToggleTheme,
  onAddList,
  onDeleteList,
  onOpenShortcuts,
  onOpenDataModal,
  mobileOpen,
  onCloseMobile,
}) => {
  const [creatingList, setCreatingList] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [newListColor, setNewListColor] = useState<string>(LIST_COLORS[0]);

  const todayPercent =
    counts.todayTotal > 0
      ? Math.round((counts.todayCompleted / counts.todayTotal) * 100)
      : 0;

  const handleCreateList = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newListName.trim();
    if (!trimmed) return;
    onAddList(trimmed, newListColor);
    setNewListName("");
    setCreatingList(false);
    const nextColorIdx = (LIST_COLORS.indexOf(newListColor as (typeof LIST_COLORS)[number]) + 1) % LIST_COLORS.length;
    setNewListColor(LIST_COLORS[nextColorIdx]);
  };

  const handleSelect = (view: ActiveView) => {
    onSelectView(view);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-mark" aria-hidden="true">
            <CheckIcon size={15} />
          </div>
          <div className="brand-text">
            <span className="brand-name">Daymark</span>
            <span className="brand-sub">Daily tasks</span>
          </div>
          <button
            type="button"
            className="icon-btn sidebar-theme-btn"
            onClick={onToggleTheme}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} theme (D)`}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          >
            {theme === "dark" ? <SunIcon size={16} /> : <MoonIcon size={16} />}
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Smart views">
          {SMART_NAV.map((item) => {
            const isActive =
              activeView.kind === "smart" && activeView.id === item.id;
            const count = counts.smart[item.id];
            const showOverdueDot = item.id === "today" && counts.overdue > 0;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? "active" : ""}`}
                onClick={() => handleSelect({ kind: "smart", id: item.id })}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
                {showOverdueDot && (
                  <span
                    className="nav-overdue-badge"
                    title={`${counts.overdue} overdue`}
                  >
                    {counts.overdue}
                  </span>
                )}
                <span className={`nav-count ${count === 0 ? "is-zero" : ""}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-section-header">
          <span>Lists</span>
          <button
            type="button"
            className="icon-btn icon-btn-sm"
            onClick={() => setCreatingList((v) => !v)}
            title="New list"
            aria-label="Create new list"
          >
            <PlusIcon size={15} />
          </button>
        </div>

        {creatingList && (
          <form className="new-list-form" onSubmit={handleCreateList}>
            <input
              type="text"
              className="new-list-input"
              placeholder="List name…"
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              maxLength={32}
              autoFocus
            />
            <div className="color-picker-row">
              {LIST_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={`color-swatch ${
                    newListColor === color ? "selected" : ""
                  }`}
                  style={{ backgroundColor: color }}
                  onClick={() => setNewListColor(color)}
                  aria-label={`Select color ${color}`}
                />
              ))}
            </div>
            <div className="new-list-actions">
              <button
                type="button"
                className="btn-ghost btn-xs"
                onClick={() => {
                  setCreatingList(false);
                  setNewListName("");
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary btn-xs"
                disabled={!newListName.trim()}
              >
                Add list
              </button>
            </div>
          </form>
        )}

        <nav className="sidebar-nav sidebar-lists" aria-label="Custom lists">
          {lists.map((list) => {
            const isActive =
              activeView.kind === "list" && activeView.id === list.id;
            const count = counts.lists[list.id] ?? 0;
            return (
              <div
                key={list.id}
                className={`nav-item nav-item-list ${isActive ? "active" : ""}`}
              >
                <button
                  type="button"
                  className="nav-item-main"
                  onClick={() => handleSelect({ kind: "list", id: list.id })}
                >
                  <span
                    className="list-dot"
                    style={{ backgroundColor: list.color }}
                    aria-hidden="true"
                  />
                  <span className="nav-label">{list.name}</span>
                  <span className={`nav-count ${count === 0 ? "is-zero" : ""}`}>
                    {count}
                  </span>
                </button>
                {lists.length > 1 && (
                  <button
                    type="button"
                    className="list-delete-btn"
                    title={`Delete ${list.name} list`}
                    aria-label={`Delete ${list.name} list`}
                    onClick={() => {
                      if (
                        window.confirm(
                          `Delete "${list.name}"? Tasks in this list will move to "${lists.find((l) => l.id !== list.id)?.name ?? "another list"}".`
                        )
                      ) {
                        onDeleteList(list.id);
                      }
                    }}
                  >
                    <TrashIcon size={13} />
                  </button>
                )}
              </div>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {counts.todayTotal > 0 && (
            <div className="daily-progress-card">
              <div className="daily-progress-top">
                <span className="daily-progress-label">Today’s focus</span>
                <span className="daily-progress-stat">
                  {counts.todayCompleted}/{counts.todayTotal}
                </span>
              </div>
              <div className="progress-track" aria-hidden="true">
                <div
                  className="progress-fill"
                  style={{ width: `${todayPercent}%` }}
                />
              </div>
            </div>
          )}

          <div className="sidebar-footer-actions">
            <button
              type="button"
              className="footer-action-btn"
              onClick={onOpenDataModal}
            >
              <DatabaseIcon size={14} />
              <span>Backup</span>
            </button>
            <button
              type="button"
              className="footer-action-btn"
              onClick={onOpenShortcuts}
            >
              <KeyboardIcon size={14} />
              <span>Shortcuts</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
