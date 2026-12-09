"use client";

import { useEffect, useRef, useState } from "react";
import {
  Eye,
  EyeOff,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";

interface RowActionsProps {
  itemLabel: string;
  isHidden: boolean;
  addLabel?: string;
  onAddChild?: () => void;
  onRename: () => void;
  onToggleHidden: () => void;
  onDelete: () => void;
}

export default function RowActions({
  itemLabel,
  isHidden,
  addLabel,
  onAddChild,
  onRename,
  onToggleHidden,
  onDelete,
}: RowActionsProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen]);

  return (
    <div className="flex items-center justify-end gap-1">
      {/* Desktop inline icon actions */}
      <div className="hidden sm:flex items-center gap-1">
        {onAddChild && addLabel && (
          <button
            type="button"
            onClick={onAddChild}
            title={addLabel}
            aria-label={addLabel}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-sm text-xs font-medium text-accent hover:bg-accent-soft"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{addLabel.replace(/^\+\s*/, "")}</span>
          </button>
        )}
        <button
          type="button"
          onClick={onRename}
          title={`Rename ${itemLabel}`}
          aria-label={`Rename ${itemLabel}`}
          className="p-1.5 rounded-sm text-muted hover:text-foreground hover:bg-surface-2"
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleHidden}
          title={isHidden ? `Unhide ${itemLabel}` : `Hide ${itemLabel}`}
          aria-label={isHidden ? `Unhide ${itemLabel}` : `Hide ${itemLabel}`}
          className="p-1.5 rounded-sm text-muted hover:text-foreground hover:bg-surface-2"
        >
          {isHidden ? (
            <Eye className="w-3.5 h-3.5" />
          ) : (
            <EyeOff className="w-3.5 h-3.5" />
          )}
        </button>
        <button
          type="button"
          onClick={onDelete}
          title={`Delete ${itemLabel}`}
          aria-label={`Delete ${itemLabel}`}
          className="p-1.5 rounded-sm text-danger hover:bg-danger-soft"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Mobile "..." menu */}
      <div ref={menuRef} className="relative sm:hidden">
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={`Actions for ${itemLabel}`}
          aria-expanded={menuOpen}
          className="p-1.5 rounded-sm border border-border bg-surface text-muted hover:bg-surface-2"
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>

        {menuOpen && (
          <div className="absolute right-0 mt-1 w-44 rounded-md bg-surface border border-border shadow-sm z-30 py-1 text-xs">
            {onAddChild && addLabel && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onAddChild();
                }}
                className="w-full text-left px-3 py-2 flex items-center gap-2 text-accent hover:bg-accent-soft font-medium"
              >
                <Plus className="w-3.5 h-3.5" />
                {addLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onRename();
              }}
              className="w-full text-left px-3 py-2 flex items-center gap-2 text-foreground hover:bg-surface-2"
            >
              <Pencil className="w-3.5 h-3.5" /> Rename
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onToggleHidden();
              }}
              className="w-full text-left px-3 py-2 flex items-center gap-2 text-foreground hover:bg-surface-2"
            >
              {isHidden ? (
                <>
                  <Eye className="w-3.5 h-3.5" /> Unhide
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5" /> Hide
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onDelete();
              }}
              className="w-full text-left px-3 py-2 flex items-center gap-2 text-danger hover:bg-danger-soft"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
