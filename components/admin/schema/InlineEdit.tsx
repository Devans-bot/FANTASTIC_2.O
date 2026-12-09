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
          className={`w-full max-w-xs rounded border px-2 py-1 text-sm bg-white focus:outline-none focus:ring-1 ${
            uppercase ? "font-mono uppercase" : ""
          } ${
            error
              ? "border-red-400 focus:border-red-500 focus:ring-red-500"
              : "border-indigo-400 focus:border-indigo-500 focus:ring-indigo-500"
          }`}
        />
        <button
          type="button"
          onClick={handleSave}
          aria-label="Save name"
          title="Save"
          className="p-1 rounded bg-indigo-600 text-white hover:bg-indigo-700 flex-shrink-0"
        >
          <Check className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel rename"
          title="Cancel"
          className="p-1 rounded border border-gray-300 bg-white text-gray-600 hover:bg-gray-50 flex-shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-600 font-medium">
          {error}
        </p>
      )}
    </div>
  );
}
