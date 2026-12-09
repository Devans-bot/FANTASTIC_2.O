"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";

interface InlineEditProps {
  initialValue: string;
  uppercase?: boolean;
  validate: (nextValue: string) => string | null;
  onSave: (nextValue: string) => void;
  onCancel: () => void;
  ariaLabel: string;
}

export default function InlineEdit({
  initialValue,
  uppercase = false,
  validate,
  onSave,
  onCancel,
  ariaLabel,
}: InlineEditProps) {
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (raw: string) => {
    const next = uppercase ? raw.toUpperCase().trim() : raw;
    setValue(next);
    setError(validate(next));
  };

  const handleSave = () => {
    const normalized = uppercase ? value.trim().toUpperCase() : value.trim();
    const err = validate(normalized);
    if (err) {
      setError(err);
      return;
    }
    onSave(normalized);
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1.5">
        <input
          type="text"
          autoFocus
          aria-label={ariaLabel}
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleSave();
            } else if (e.key === "Escape") {
              e.preventDefault();
              onCancel();
            }
          }}
          className={`w-full max-w-xs rounded-sm border px-2 py-1 text-sm bg-surface text-foreground focus:outline-none focus:ring-2 ${
            uppercase ? "font-mono uppercase" : ""
          } ${
            error
              ? "border-danger focus:border-danger focus:ring-danger/25"
              : "border-accent focus:border-accent focus:ring-ring"
          }`}
        />
        <button
          type="button"
          onClick={handleSave}
          aria-label="Save name"
          title="Save"
          className="p-1 rounded-sm bg-accent text-accent-fg hover:bg-accent-hover flex-shrink-0"
        >
          <Check className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel rename"
          title="Cancel"
          className="p-1 rounded-sm border border-border-strong bg-surface text-muted hover:bg-surface-2 flex-shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-danger font-medium">
          {error}
        </p>
      )}
    </div>
  );
}
