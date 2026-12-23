import React, { useRef, useState } from "react";
import type { AppData } from "../types/todo";
import { parseImportedData, serializeAppData } from "../utils/storage";
import { CloseIcon, DownloadIcon, TrashIcon, UploadIcon } from "./Icons";

interface DataModalProps {
  open: boolean;
  data: AppData;
  onClose: () => void;
  onImport: (data: AppData) => void;
  onClearAll: () => void;
}

export const DataModal: React.FC<DataModalProps> = ({
  open,
  data,
  onClose,
  onImport,
  onClearAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  if (!open) return null;

  const handleExport = () => {
    const json = serializeAppData(data);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `daymark-backup-${dateStamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus({
      kind: "success",
      text: `Exported ${data.tasks.length} tasks and ${data.lists.length} lists.`,
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parseImportedData(JSON.parse(text));
      if (!parsed) {
        setStatus({
          kind: "error",
          text: "That file doesn't look like a valid Daymark or Todo JSON export.",
        });
        return;
      }
      onImport(parsed);
      setStatus({
        kind: "success",
        text: `Imported ${parsed.tasks.length} tasks across ${parsed.lists.length} lists.`,
      });
    } catch {
      setStatus({
        kind: "error",
        text: "Could not read the selected JSON file.",
      });
    }
  };

  const completedCount = data.tasks.filter((t) => t.completed).length;

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="data-modal-title"
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="data-modal-title">Data & Backup</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <CloseIcon size={17} />
          </button>
        </div>

        <p className="modal-description">
          Everything is stored locally in your browser. Export a JSON backup to
          keep a snapshot or move your tasks to another device.
        </p>

        <div className="data-stats">
          <div className="data-stat">
            <span className="data-stat-value">{data.tasks.length}</span>
            <span className="data-stat-label">Total tasks</span>
          </div>
          <div className="data-stat">
            <span className="data-stat-value">{completedCount}</span>
            <span className="data-stat-label">Completed</span>
          </div>
          <div className="data-stat">
            <span className="data-stat-value">{data.lists.length}</span>
            <span className="data-stat-label">Lists</span>
          </div>
        </div>

        <div className="data-actions">
          <button
            type="button"
            className="btn-primary data-action-btn"
            onClick={handleExport}
          >
            <DownloadIcon size={15} />
            <span>Export JSON backup</span>
          </button>

          <button
            type="button"
            className="btn-secondary data-action-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            <UploadIcon size={15} />
            <span>Import JSON backup</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={handleFileChange}
          />
        </div>

        {status && (
          <div className={`status-banner status-${status.kind}`}>
            {status.text}
          </div>
        )}

        <div className="modal-divider" />

        <div className="danger-zone">
          <div>
            <strong>Clear all tasks</strong>
            <p className="muted-sm">
              Removes every task while keeping your lists. Supports undo.
            </p>
          </div>
          <button
            type="button"
            className="btn-danger-ghost"
            disabled={data.tasks.length === 0}
            onClick={() => {
              onClearAll();
              onClose();
            }}
          >
            <TrashIcon size={14} />
            <span>Clear</span>
          </button>
        </div>
      </div>
    </div>
  );
};
