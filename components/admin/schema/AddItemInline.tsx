"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";

interface AddItemInlineProps {
  mode: "brand" | "product" | "asin";
  placeholder: string;
  hideLimit?: boolean;
  validateName: (val: string) => string | null;
  onConfirm: (val: string, limit?: number) => void;
  onCancel: () => void;
}

export default function AddItemInline({
  mode,
  placeholder,
  hideLimit = false,
  validateName,
  onConfirm,
  onCancel,
}: AddItemInlineProps) {
  const [value, setValue] = useState("");
  const [limit, setLimit] = useState(5);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (raw: string) => {
    const next = mode === "asin" ? raw.toUpperCase().trim() : raw;
    setValue(next);
    if (error) {
      setError(validateName(next));
    }
  };

  const handleSubmit = () => {
    const normalized = mode === "asin" ? value.trim().toUpperCase() : value.trim();
    const err = validateName(normalized);
    if (err) {
      setError(err);
      return;
    }
    if (mode === "asin" && !hideLimit && (!Number.isFinite(limit) || limit < 1)) {
      setError("Limit must be at least 1.");
      return;
    }
    onConfirm(normalized, mode === "asin" && !hideLimit ? limit : undefined);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          autoFocus
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleSubmit();
            } else if (e.key === "Escape") {
              e.preventDefault();
              onCancel();
            }
          }}
          placeholder={placeholder}
          maxLength={mode === "asin" ? 10 : undefined}
          className={`flex-1 min-w-[180px] rounded-sm border border-border-strong bg-surface text-foreground placeholder:text-faint px-2.5 py-1.5 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring ${
            mode === "asin" ? "font-mono uppercase" : ""
          }`}
        />

        {mode === "asin" && !hideLimit && (
          <div className="flex items-center gap-1.5">
            <label className="text-xs font-medium text-muted">Limit:</label>
            <input
              type="number"
              min={1}
              value={limit}
              onChange={(e) =>
                setLimit(Math.max(1, Number.parseInt(e.target.value || "1", 10)))
              }
              aria-label="ASIN submission limit"
              className="w-20 rounded-sm border border-border-strong bg-surface text-foreground font-mono px-2 py-1.5 text-sm focus:border-accent focus:outline-none"
            />
          </div>
        )}

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleSubmit}
            aria-label={`Confirm add ${mode}`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm bg-accent text-xs font-medium text-accent-fg hover:bg-accent-hover"
          >
            <Check className="w-3.5 h-3.5" /> Add
          </button>
          <button
            type="button"
            onClick={onCancel}
            aria-label={`Cancel add ${mode}`}
            className="inline-flex items-center px-2 py-1.5 rounded-sm border border-border-strong bg-surface text-xs font-medium text-foreground hover:bg-surface-2"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs text-danger font-medium">
          {error}
        </p>
      )}
    </div>
  );
}
