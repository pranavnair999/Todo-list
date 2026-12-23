import React from "react";
import { CloseIcon } from "./Icons";

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS: { keys: string[]; description: string }[] = [
  { keys: ["N"], description: "Focus new task input" },
  { keys: ["/"], description: "Search tasks" },
  { keys: ["1"], description: "Go to All Tasks" },
  { keys: ["2"], description: "Go to Today" },
  { keys: ["3"], description: "Go to Upcoming" },
  { keys: ["4"], description: "Go to Flagged" },
  { keys: ["5"], description: "Go to Completed" },
  { keys: ["D"], description: "Toggle dark / light theme" },
  { keys: ["?"], description: "Open keyboard shortcuts" },
  { keys: ["Esc"], description: "Close panel or clear search" },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({
  open,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-title"
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="shortcuts-title">Keyboard shortcuts</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <CloseIcon size={17} />
          </button>
        </div>
        <div className="shortcuts-list">
          {SHORTCUTS.map((item) => (
            <div key={item.description} className="shortcut-row">
              <span>{item.description}</span>
              <span className="shortcut-keys">
                {item.keys.map((k) => (
                  <kbd key={k} className="kbd">
                    {k}
                  </kbd>
                ))}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
