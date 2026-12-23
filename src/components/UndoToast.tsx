import React from "react";
import type { UndoAction } from "../types/todo";
import { CloseIcon, UndoIcon } from "./Icons";

interface UndoToastProps {
  action: UndoAction | null;
  onUndo: () => void;
  onDismiss: () => void;
}

export const UndoToast: React.FC<UndoToastProps> = ({
  action,
  onUndo,
  onDismiss,
}) => {
  if (!action) return null;

  return (
    <div className="undo-toast" role="status" aria-live="polite">
      <span className="undo-message">{action.message}</span>
      <button type="button" className="undo-btn" onClick={onUndo}>
        <UndoIcon size={13} />
        <span>Undo</span>
      </button>
      <button
        type="button"
        className="undo-dismiss"
        onClick={onDismiss}
        aria-label="Dismiss notification"
      >
        <CloseIcon size={14} />
      </button>
    </div>
  );
};
