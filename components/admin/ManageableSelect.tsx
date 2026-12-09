"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  MoreVertical,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import StatusBadge from "@/components/common/StatusBadge";

export interface ManageableItem {
  id: string;
  name: string;
  is_hidden: boolean;
}

interface ManageableSelectProps {
  id: string;
  label: string;
  placeholder: string;
  items: ManageableItem[];
  value: string;
  disabled?: boolean;
  deleteWarning: string;
  onChange: (id: string) => void;
  onAdd: (name: string) => Promise<{ item: ManageableItem | null; error: string | null }>;
  onRename: (id: string, name: string) => Promise<{ error: string | null }>;
  onToggleHidden: (id: string, isHidden: boolean) => Promise<{ error: string | null }>;
  onDelete: (id: string) => Promise<{ error: string | null }>;
}

export default function ManageableSelect({
  id,
  label,
  placeholder,
  items,
  value,
  disabled = false,
  deleteWarning,
  onChange,
  onAdd,
  onRename,
  onToggleHidden,
  onDelete,
}: ManageableSelectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [menuItemId, setMenuItemId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [confirmDeleteItem, setConfirmDeleteItem] =
    useState<ManageableItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const selectedItem = items.find((item) => item.id === value) ?? null;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setMenuItemId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleConfirmAdd = async () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setBusy(true);
    setActionError(null);
    const res = await onAdd(trimmed);
    setBusy(false);

    if (res.error) {
      setActionError(res.error);
      return;
    }

    if (res.item) {
      onChange(res.item.id);
    }
    setNewName("");
    setAdding(false);
    setOpen(false);
  };

  const handleConfirmRename = async (itemId: string) => {
    const trimmed = renameValue.trim();
    if (!trimmed) return;
    setBusy(true);
    setActionError(null);
    const res = await onRename(itemId, trimmed);
    setBusy(false);

    if (res.error) {
      setActionError(res.error);
      return;
    }

    setRenamingId(null);
    setRenameValue("");
  };

  const handleToggleHide = async (item: ManageableItem) => {
    setBusy(true);
    setActionError(null);
    const res = await onToggleHidden(item.id, !item.is_hidden);
    setBusy(false);
    setMenuItemId(null);

    if (res.error) {
      setActionError(res.error);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteItem) return;
    setBusy(true);
    setActionError(null);
    const res = await onDelete(confirmDeleteItem.id);
    setBusy(false);

    if (res.error) {
      setActionError(res.error);
      return;
    }

    if (value === confirmDeleteItem.id) {
      onChange("");
    }
    setConfirmDeleteItem(null);
    setMenuItemId(null);
  };

  return (
    <div ref={containerRef} className="relative space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-gray-700">
        {label} <span className="text-red-500">*</span>
      </label>

      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setOpen((prev) => !prev);
          setMenuItemId(null);
        }}
        className="w-full flex items-center justify-between rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
      >
        <span className="truncate flex items-center gap-2">
          {selectedItem ? (
            <>
              <span className="text-gray-900">{selectedItem.name}</span>
              {selectedItem.is_hidden && (
                <StatusBadge label="Hidden" variant="warning" />
              )}
            </>
          ) : (
            <span className="text-gray-400">{placeholder}</span>
          )}
        </span>
        <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
      </button>

      {open && !disabled && (
        <div className="absolute z-30 mt-1 w-full rounded-md bg-white border border-gray-200 shadow-lg overflow-hidden">
          {/* Top bar: "+" button or inline add input */}
          <div className="p-2 border-b border-gray-100 bg-gray-50">
            {adding ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  autoFocus
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleConfirmAdd();
                    } else if (e.key === "Escape") {
                      setAdding(false);
                      setNewName("");
                    }
                  }}
                  placeholder={`New ${label.toLowerCase()} name...`}
                  className="flex-1 rounded border border-gray-300 px-2.5 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={busy || !newName.trim()}
                  onClick={handleConfirmAdd}
                  aria-label={`Confirm add ${label}`}
                  className="p-1.5 rounded bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdding(false);
                    setNewName("");
                  }}
                  aria-label="Cancel add"
                  className="p-1.5 rounded border border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAdding(true);
                  setActionError(null);
                }}
                className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-sm font-medium text-indigo-600 hover:bg-indigo-50"
              >
                <Plus className="w-4 h-4" />
                <span>Add new {label.toLowerCase()}</span>
              </button>
            )}
          </div>

          {actionError && (
            <div className="px-3 py-2 bg-red-50 border-b border-red-100 text-xs text-red-700">
              {actionError}
            </div>
          )}

          {/* Items list */}
          <ul
            role="listbox"
            aria-label={label}
            className="max-h-60 overflow-y-auto divide-y divide-gray-100"
          >
            {items.length === 0 ? (
              <li className="px-3 py-4 text-center text-xs text-gray-500">
                No {label.toLowerCase()}s yet. Click + above to add one.
              </li>
            ) : (
              items.map((item) => {
                const isSelected = item.id === value;
                const isRenaming = renamingId === item.id;
                const isMenuOpen = menuItemId === item.id;

                return (
                  <li key={item.id} className="relative">
                    {isRenaming ? (
                      <div className="flex items-center gap-1.5 px-3 py-2 bg-indigo-50">
                        <input
                          type="text"
                          autoFocus
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleConfirmRename(item.id);
                            } else if (e.key === "Escape") {
                              setRenamingId(null);
                              setRenameValue("");
                            }
                          }}
                          className="flex-1 rounded border border-gray-300 px-2 py-1 text-sm bg-white focus:border-indigo-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={busy || !renameValue.trim()}
                          onClick={() => handleConfirmRename(item.id)}
                          aria-label="Save rename"
                          className="p-1 rounded bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(null);
                            setRenameValue("");
                          }}
                          aria-label="Cancel rename"
                          className="p-1 rounded border border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div
                        className={`flex items-center justify-between gap-2 px-3 py-2 text-sm ${
                          isSelected
                            ? "bg-indigo-50 text-indigo-900 font-medium"
                            : "hover:bg-gray-50 text-gray-800"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onChange(item.id);
                            setOpen(false);
                            setMenuItemId(null);
                          }}
                          className="flex-1 text-left flex items-center gap-2 min-w-0"
                        >
                          <span className="truncate">{item.name}</span>
                          {item.is_hidden && (
                            <StatusBadge label="Hidden" variant="warning" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMenuItemId(isMenuOpen ? null : item.id);
                          }}
                          aria-label={`Manage ${item.name}`}
                          className="p-1 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {isMenuOpen && !isRenaming && (
                      <div className="bg-gray-50 border-t border-gray-100 px-3 py-1.5 flex items-center justify-end gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(item.id);
                            setRenameValue(item.name);
                            setMenuItemId(null);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-gray-700 hover:bg-gray-200"
                        >
                          <Pencil className="w-3 h-3" /> Rename
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleToggleHide(item)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-gray-700 hover:bg-gray-200"
                        >
                          {item.is_hidden ? (
                            <>
                              <Eye className="w-3 h-3" /> Unhide
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3 h-3" /> Hide
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteItem(item)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-red-600 hover:bg-red-100"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      </div>
                    )}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}

      {/* Delete confirmation dialog */}
      {confirmDeleteItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${id}-delete-title`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-xl border border-gray-200 space-y-4">
            <h3
              id={`${id}-delete-title`}
              className="text-base font-semibold text-gray-900"
            >
              Delete &ldquo;{confirmDeleteItem.name}&rdquo;?
            </h3>
            <p className="text-sm text-gray-600">{deleteWarning}</p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmDeleteItem(null)}
                className="w-full sm:w-auto px-4 py-2 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmDelete}
                className="w-full sm:w-auto px-4 py-2 rounded-md bg-red-600 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {busy ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
