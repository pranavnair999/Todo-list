# Daymark — Daily Task Manager

A clean, fast, keyboard-friendly daily task manager built with **React**, **TypeScript**, and **Vite**. Designed for everyday use with zero account setup—all data stays locally in your browser with full JSON backup and restore support.

## Features

- **Smart views & custom lists** — Switch between *All Tasks*, *Today* (with overdue highlighting and one-click *Move to today*), *Upcoming*, *Flagged*, and *Completed*, or organize tasks into color-coded custom lists.
- **Rich task details** — Edit notes, due dates (with *Today* / *Tomorrow* quick actions), priority levels (*Low*, *Medium*, *High*), flags, recurrence, and checklists/subtasks in a focused side inspector.
- **Recurring tasks** — Support for *Daily*, *Weekdays (Mon–Fri)*, *Weekly*, and *Monthly* schedules. Completing a recurring task automatically creates the next occurrence (smartly clamping month-end dates and skipping weekends for weekdays).
- **Fast capture, search & sorting** — Inline quick-add composer, instant search across titles, notes, and subtasks, priority filters, and multiple sort modes including drag-and-drop manual reordering.
- **Safe daily workflow** — Undo toast for deletions, clearing completed tasks, bulk rescheduling, and recurring completions, plus cross-tab `localStorage` synchronization.
- **Light & dark themes** — Automatically detects your system preference and persists your choice.
- **Backup & legacy migration** — Export/import validated JSON snapshots anytime. Automatically migrates existing tasks stored under the legacy `TASKS` key from the earlier version of this repository.
- **Responsive layout** — Collapsible navigation drawer and touch-friendly task inspector for smaller screens.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `N` | Focus new task input |
| `/` | Focus search |
| `1` – `5` | Switch between smart views |
| `D` | Toggle dark / light theme |
| `?` | Show shortcuts modal |
| `Esc` | Close active panel, modal, or clear search |

## Project Structure

```text
src/
├── components/        # UI components (Sidebar, Composer, TaskItem, Detail Drawer, Modals)
├── hooks/             # Stateful hooks (useTodos with undo/cross-tab sync, useTheme)
├── styles/            # Design tokens, light/dark themes, and responsive CSS
├── types/             # Shared TypeScript interfaces and enums
├── utils/             # Pure date, filter/sort, ID, and validated storage helpers
│   └── __tests__/     # Vitest unit tests
├── App.tsx            # Top-level app orchestration & keyboard shortcuts
└── main.tsx           # Application entry point
```

## Getting Started

Prerequisites: **Node.js 20+** and **npm**.

```bash
# Install dependencies
npm install

# Start the development server
npm run dev

# Run typechecking
npm run typecheck

# Run unit tests
npm test

# Build for production
npm run build
```

## Continuous Integration

A GitHub Actions workflow in `.github/workflows/ci.yml` verifies every push and pull request to `main` by running typechecking, unit tests, and the production build.

## License

[MIT](LICENSE) — © 2026 Pranav Nair
