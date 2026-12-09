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
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-indigo-600 hover:bg-indigo-50"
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
          className="p-1.5 rounded text-gray-500 hover:text-gray-800 hover:bg-gray-100"
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleHidden}
          title={isHidden ? `Unhide ${itemLabel}` : `Hide ${itemLabel}`}
          aria-label={isHidden ? `Unhide ${itemLabel}` : `Hide ${itemLabel}`}
          className="p-1.5 rounded text-gray-500 hover:text-gray-800 hover:bg-gray-100"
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
          className="p-1.5 rounded text-red-500 hover:text-red-700 hover:bg-red-50"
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
          className="p-1.5 rounded border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>

        {menuOpen && (
          <div className="absolute right-0 mt-1 w-44 rounded-md bg-white border border-gray-200 shadow-lg z-30 py-1 text-xs">
            {onAddChild && addLabel && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onAddChild();
                }}
                className="w-full text-left px-3 py-2 flex items-center gap-2 text-indigo-600 hover:bg-indigo-50 font-medium"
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
              className="w-full text-left px-3 py-2 flex items-center gap-2 text-gray-700 hover:bg-gray-50"
            >
              <Pencil className="w-3.5 h-3.5" /> Rename
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onToggleHidden();
              }}
              className="w-full text-left px-3 py-2 flex items-center gap-2 text-gray-700 hover:bg-gray-50"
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
              className="w-full text-left px-3 py-2 flex items-center gap-2 text-red-600 hover:bg-red-50"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
