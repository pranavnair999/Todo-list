import React, { useEffect, useMemo, useRef, useState } from "react";
import { DataModal } from "./components/DataModal";
import {
  ArrowRightIcon,
  CalendarDaysIcon,
  CheckCircleIcon,
  CloseIcon,
  FlagIcon,
  InboxIcon,
  MenuIcon,
  SearchIcon,
  MoonIcon,
  SunIcon,
} from "./components/Icons";
import { ShortcutsModal } from "./components/ShortcutsModal";
import { Sidebar } from "./components/Sidebar";
import { TaskComposer } from "./components/TaskComposer";
import { TaskDetailDrawer } from "./components/TaskDetailDrawer";
import { TaskItem } from "./components/TaskItem";
import { UndoToast } from "./components/UndoToast";
import { useTheme } from "./hooks/useTheme";
import { useTodos } from "./hooks/useTodos";
import type {
  ActiveView,
  Priority,
  SmartView,
  SortOption,
} from "./types/todo";
import { formatHeaderDate, getTodayKey, isOverdue } from "./utils/dates";
import { computeViewCounts, filterTasks } from "./utils/filters";

const SMART_VIEW_TITLES: Record<SmartView, { title: string; subtitle: string }> = {
  all: { title: "All Tasks", subtitle: "Everything across your lists" },
  today: { title: "Today", subtitle: formatHeaderDate() },
  upcoming: { title: "Upcoming", subtitle: "Scheduled for later days" },
  flagged: { title: "Flagged", subtitle: "Pinned items that deserve focus" },
  completed: { title: "Completed", subtitle: "Finished tasks and history" },
};

const SORT_LABELS: Record<SortOption, string> = {
  smart: "Smart order",
  manual: "Manual (drag)",
  dueDate: "Due date",
  priority: "Priority",
  created: "Newest first",
  title: "Alphabetical",
};

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

export const App: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const todos = useTodos();

  const [activeView, setActiveView] = useState<ActiveView>({
    kind: "smart",
    id: "today",
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<Priority | "all">("all");
  const [sortBy, setSortBy] = useState<SortOption>("smart");
  const [showCompleted, setShowCompleted] = useState(true);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [dataModalOpen, setDataModalOpen] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const composerInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const todayKey = getTodayKey();

  const listMap = useMemo(() => {
    const map = new Map(todos.lists.map((l) => [l.id, l]));
    return map;
  }, [todos.lists]);

  // If the user deletes the currently viewed list, fall back to All Tasks
  useEffect(() => {
    if (activeView.kind === "list" && !listMap.has(activeView.id)) {
      setActiveView({ kind: "smart", id: "all" });
    }
  }, [activeView, listMap]);

  const counts = useMemo(
    () => computeViewCounts(todos.tasks, todayKey),
    [todos.tasks, todayKey]
  );

  const filteredTasks = useMemo(
    () =>
      filterTasks(todos.tasks, {
        view: activeView,
        searchQuery,
        priorityFilter,
        showCompleted,
        sortBy,
        todayKey,
      }),
    [
      todos.tasks,
      activeView,
      searchQuery,
      priorityFilter,
      showCompleted,
      sortBy,
      todayKey,
    ]
  );

  const selectedTask = useMemo(
    () => todos.tasks.find((t) => t.id === selectedTaskId) ?? null,
    [todos.tasks, selectedTaskId]
  );

  // Split overdue items in Today view for clearer prioritization
  const showOverdueSplit =
    activeView.kind === "smart" &&
    activeView.id === "today" &&
    !searchQuery.trim();

  const { overdueTasks, mainTasks } = useMemo(() => {
    if (!showOverdueSplit) {
      return { overdueTasks: [], mainTasks: filteredTasks };
    }
    const overdueList = filteredTasks.filter((t) =>
      isOverdue(t.dueDate, t.completed, todayKey)
    );
    const rest = filteredTasks.filter(
      (t) => !isOverdue(t.dueDate, t.completed, todayKey)
    );
    return { overdueTasks: overdueList, mainTasks: rest };
  }, [filteredTasks, showOverdueSplit, todayKey]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "Escape") {
        if (shortcutsOpen) {
          setShortcutsOpen(false);
        } else if (dataModalOpen) {
          setDataModalOpen(false);
        } else if (selectedTaskId) {
          setSelectedTaskId(null);
        } else if (mobileNavOpen) {
          setMobileNavOpen(false);
        } else if (searchQuery) {
          setSearchQuery("");
        }
        return;
      }

      if (isTypingTarget(e.target)) return;

      switch (e.key.toLowerCase()) {
        case "n":
          e.preventDefault();
          composerInputRef.current?.focus();
          break;
        case "/":
          e.preventDefault();
          searchInputRef.current?.focus();
          break;
        case "d":
          e.preventDefault();
          toggleTheme();
          break;
        case "?":
          e.preventDefault();
          setShortcutsOpen((v) => !v);
          break;
        case "1":
          setActiveView({ kind: "smart", id: "all" });
          break;
        case "2":
          setActiveView({ kind: "smart", id: "today" });
          break;
        case "3":
          setActiveView({ kind: "smart", id: "upcoming" });
          break;
        case "4":
          setActiveView({ kind: "smart", id: "flagged" });
          break;
        case "5":
          setActiveView({ kind: "smart", id: "completed" });
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    shortcutsOpen,
    dataModalOpen,
    selectedTaskId,
    mobileNavOpen,
    searchQuery,
    toggleTheme,
  ]);

  const headerInfo = useMemo(() => {
    if (activeView.kind === "smart") {
      return SMART_VIEW_TITLES[activeView.id];
    }
    const list = listMap.get(activeView.id);
    return {
      title: list?.name ?? "List",
      subtitle: `${counts.lists[activeView.id] ?? 0} active`,
    };
  }, [activeView, listMap, counts.lists]);

  const canDrag = sortBy === "manual" && !searchQuery.trim();
  const isCompletedView =
    activeView.kind === "smart" && activeView.id === "completed";

  const handleDragStart = (id: string) => {
    setDraggedId(id);
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    if (!canDrag || !draggedId || draggedId === id) return;
    e.preventDefault();
    setDragOverId(id);
  };

  const handleDrop = (targetId: string) => {
    if (canDrag && draggedId && draggedId !== targetId) {
      todos.reorderTasks(draggedId, targetId);
    }
    setDraggedId(null);
    setDragOverId(null);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverId(null);
  };

  const renderEmptyState = () => {
    if (searchQuery.trim() || priorityFilter !== "all") {
      return (
        <div className="empty-state">
          <div className="empty-icon">
            <SearchIcon size={22} />
          </div>
          <h3>No matching tasks</h3>
          <p>Try adjusting your search query or priority filter.</p>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => {
              setSearchQuery("");
              setPriorityFilter("all");
            }}
          >
            Reset filters
          </button>
        </div>
      );
    }

    if (activeView.kind === "smart") {
      switch (activeView.id) {
        case "today":
          return (
            <div className="empty-state">
              <div className="empty-icon empty-icon-accent">
                <CheckCircleIcon size={24} />
              </div>
              <h3>All caught up for today</h3>
              <p>Enjoy the clear runway, or press N to plan what’s next.</p>
            </div>
          );
        case "upcoming":
          return (
            <div className="empty-state">
              <div className="empty-icon">
                <CalendarDaysIcon size={24} />
              </div>
              <h3>Nothing scheduled ahead</h3>
              <p>Add a due date to a task to plan your upcoming days.</p>
            </div>
          );
        case "flagged":
          return (
            <div className="empty-state">
              <div className="empty-icon">
                <FlagIcon size={22} />
              </div>
              <h3>No flagged tasks</h3>
              <p>Flag important items to keep them within easy reach.</p>
            </div>
          );
        case "completed":
          return (
            <div className="empty-state">
              <div className="empty-icon">
                <CheckCircleIcon size={24} />
              </div>
              <h3>No completed tasks yet</h3>
              <p>Finished tasks will appear here so you can track progress.</p>
            </div>
          );
      }
    }

    return (
      <div className="empty-state">
        <div className="empty-icon">
          <InboxIcon size={24} />
        </div>
        <h3>This list is clear</h3>
        <p>Add a task above to start organizing your day.</p>
      </div>
    );
  };

  return (
    <div className="app-shell">
      <Sidebar
        activeView={activeView}
        onSelectView={(view) => {
          setActiveView(view);
          setSelectedTaskId(null);
        }}
        lists={todos.lists}
        counts={counts}
        theme={theme}
        onToggleTheme={toggleTheme}
        onAddList={todos.addList}
        onDeleteList={todos.deleteList}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onOpenDataModal={() => setDataModalOpen(true)}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <main className="main-pane">
        <div className="main-container">
          <header className="view-header">
            <div className="view-header-top">
              <div className="view-heading-wrap">
                <button
                  type="button"
                  className="icon-btn mobile-menu-btn"
                  onClick={() => setMobileNavOpen(true)}
                  aria-label="Open menu"
                >
                  <MenuIcon size={20} />
                </button>
                <div>
                  <h1 className="view-title">
                    {activeView.kind === "list" &&
                      listMap.get(activeView.id) && (
                        <span
                          className="heading-dot"
                          style={{
                            backgroundColor: listMap.get(activeView.id)?.color,
                          }}
                          aria-hidden="true"
                        />
                      )}
                    {headerInfo.title}
                  </h1>
                  <p className="view-subtitle">{headerInfo.subtitle}</p>
                </div>
              </div>

              <div className="header-right">
                {isCompletedView && counts.smart.completed > 0 && (
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={todos.clearCompleted}
                  >
                    Clear completed
                  </button>
                )}
              </div>
            </div>

            <div className="toolbar">
              <div className="search-wrap">
                <SearchIcon size={15} className="search-icon" />
                <input
                  ref={searchInputRef}
                  type="search"
                  className="search-input"
                  placeholder="Search tasks… (/)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search tasks"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="search-clear"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                  >
                    <CloseIcon size={13} />
                  </button>
                )}
              </div>

              <div className="toolbar-controls">
                <select
                  className="toolbar-select"
                  value={priorityFilter}
                  onChange={(e) =>
                    setPriorityFilter(e.target.value as Priority | "all")
                  }
                  aria-label="Filter by priority"
                >
                  <option value="all">All priorities</option>
                  <option value="high">High priority</option>
                  <option value="medium">Medium priority</option>
                  <option value="low">Low priority</option>
                </select>

                <select
                  className="toolbar-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort tasks"
                >
                  {(Object.keys(SORT_LABELS) as SortOption[]).map((option) => (
                    <option key={option} value={option}>
                      {SORT_LABELS[option]}
                    </option>
                  ))}
                </select>

                {!isCompletedView &&
                  !(activeView.kind === "smart" && activeView.id === "upcoming") && (
                    <button
                      type="button"
                      className={`toolbar-toggle ${
                        showCompleted ? "active" : ""
                      }`}
                      onClick={() => setShowCompleted((v) => !v)}
                      aria-pressed={showCompleted}
                    >
                      {showCompleted ? "Hide done" : "Show done"}
                    </button>
                  )}
              </div>
            </div>
          </header>

          {!isCompletedView && (
            <TaskComposer
              activeView={activeView}
              lists={todos.lists}
              inputRef={composerInputRef}
              onAddTask={(input) => {
                todos.addTask(input);
              }}
            />
          )}

          {canDrag && filteredTasks.length > 1 && (
            <p className="drag-hint">
              Manual sort enabled — drag tasks by the grip handle to reorder.
            </p>
          )}

          {filteredTasks.length === 0 ? (
            renderEmptyState()
          ) : (
            <div className="task-sections">
              {overdueTasks.length > 0 && (
                <section className="task-section" aria-label="Overdue tasks">
                  <div className="section-header">
                    <h2 className="section-title section-title-overdue">
                      Overdue
                      <span className="section-count">
                        {overdueTasks.length}
                      </span>
                    </h2>
                    <button
                      type="button"
                      className="reschedule-btn"
                      onClick={todos.rescheduleOverdueToToday}
                    >
                      <span>Move to today</span>
                      <ArrowRightIcon size={13} />
                    </button>
                  </div>
                  <ul className="task-list">
                    {overdueTasks.map((task) => (
                      <TaskItem
                        key={task.id}
                        task={task}
                        list={listMap.get(task.listId)}
                        selected={task.id === selectedTaskId}
                        todayKey={todayKey}
                        draggable={canDrag}
                        isDragOver={dragOverId === task.id}
                        onToggle={todos.toggleTask}
                        onToggleFlag={todos.toggleFlag}
                        onDelete={todos.deleteTask}
                        onSelect={setSelectedTaskId}
                        onDragStart={handleDragStart}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        onDragEnd={handleDragEnd}
                      />
                    ))}
                  </ul>
                </section>
              )}

              {mainTasks.length > 0 && (
                <section className="task-section">
                  {overdueTasks.length > 0 && (
                    <div className="section-header">
                      <h2 className="section-title">
                        Today
                        <span className="section-count">
                          {mainTasks.length}
                        </span>
                      </h2>
                    </div>
                  )}
                  <ul className="task-list">
                    {mainTasks.map((task) => (
                      <TaskItem
                        key={task.id}
                        task={task}
                        list={listMap.get(task.listId)}
                        selected={task.id === selectedTaskId}
                        todayKey={todayKey}
                        draggable={canDrag}
                        isDragOver={dragOverId === task.id}
                        onToggle={todos.toggleTask}
                        onToggleFlag={todos.toggleFlag}
                        onDelete={todos.deleteTask}
                        onSelect={setSelectedTaskId}
                        onDragStart={handleDragStart}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        onDragEnd={handleDragEnd}
                      />
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}
        </div>
      </main>

      <TaskDetailDrawer
        task={selectedTask}
        lists={todos.lists}
        onClose={() => setSelectedTaskId(null)}
        onUpdate={todos.updateTask}
        onToggle={todos.toggleTask}
        onDelete={todos.deleteTask}
        onDuplicate={(id) => {
          const dup = todos.duplicateTask(id);
          if (dup) setSelectedTaskId(dup.id);
        }}
        onAddSubtask={todos.addSubtask}
        onToggleSubtask={todos.toggleSubtask}
        onDeleteSubtask={todos.deleteSubtask}
      />

      <ShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />

      <DataModal
        open={dataModalOpen}
        data={todos.data}
        onClose={() => setDataModalOpen(false)}
        onImport={todos.replaceAllData}
        onClearAll={todos.resetToEmpty}
      />

      <UndoToast
        action={todos.undoAction}
        onUndo={todos.triggerUndo}
        onDismiss={todos.dismissUndo}
      />
    </div>
  );
};

export default App;
