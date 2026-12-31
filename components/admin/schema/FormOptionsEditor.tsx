"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { FormOption, FormOptionKind } from "@/types/db";

interface FormOptionsEditorProps {
  initialOptions: FormOption[];
  onToast: (message: string) => void;
}

const SECTIONS: {
  kind: FormOptionKind;
  title: string;
  placeholder: string;
  hint?: string;
}[] = [
  {
    kind: "manager",
    title: "Managers",
    placeholder: "e.g. Priya Sharma",
    hint: "Auto-appends a unique MN## code (e.g. Priya Sharma - MN98).",
  },
  {
    kind: "deal_type",
    title: "Deal Types",
    placeholder: "e.g. Full Refund, Partial, Rating Only",
  },
  {
    kind: "platform",
    title: "Platforms",
    placeholder: "e.g. Amazon, Flipkart, Nykaa",
  },
];

export default function FormOptionsEditor({
  initialOptions,
  onToast,
}: FormOptionsEditorProps) {
  const router = useRouter();
  const [options, setOptions] = useState<FormOption[]>(initialOptions);
  const [drafts, setDrafts] = useState<Record<FormOptionKind, string>>({
    manager: "",
    deal_type: "",
    platform: "",
  });
  const [showHidden, setShowHidden] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<FormOption | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setOptions(initialOptions);
  }, [initialOptions]);

  const byKind = useMemo(() => {
    return {
      manager: options.filter((o) => o.kind === "manager"),
      deal_type: options.filter((o) => o.kind === "deal_type"),
      platform: options.filter((o) => o.kind === "platform"),
    };
  }, [options]);

  const handleAdd = async (kind: FormOptionKind, e: React.FormEvent) => {
    e.preventDefault();
    const label = drafts[kind].trim();
    if (!label) return;

    setError(null);
    setBusyKey(`add-${kind}`);
    try {
      const res = await fetch("/api/admin/form-options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, label }),
      });
      const json = await res.json().catch(() => ({}));
      setBusyKey(null);

      if (!res.ok || !json.option) {
        setError(json.error ?? "Failed to add option.");
        return;
      }

      const added = json.option as FormOption;
      setOptions((prev) => [...prev, added]);
      setDrafts((prev) => ({ ...prev, [kind]: "" }));
      onToast(`Added "${added.label}" to Buyer dropdown.`);
      router.refresh();
    } catch {
      setBusyKey(null);
      setError("Network error while adding option.");
    }
  };

  const handleSaveRename = async (opt: FormOption) => {
    const trimmed = editingLabel.trim();
    if (!trimmed) {
      setError("Option name cannot be empty.");
      return;
    }
    if (trimmed === opt.label) {
      setEditingId(null);
      return;
    }

    setError(null);
    setBusyKey(`edit-${opt.id}`);
    try {
      const res = await fetch("/api/admin/form-options", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: opt.id, label: trimmed }),
      });
      const json = await res.json().catch(() => ({}));
      setBusyKey(null);

      if (!res.ok || !json.option) {
        setError(json.error ?? "Failed to save changes.");
        return;
      }

      const updated = json.option as FormOption;
      setOptions((prev) => prev.map((o) => (o.id === opt.id ? updated : o)));
      setEditingId(null);
      onToast(`Saved "${updated.label}".`);
      router.refresh();
    } catch {
      setBusyKey(null);
      setError("Network error while saving option.");
    }
  };

  const handleToggleHidden = async (opt: FormOption) => {
    setError(null);
    setBusyKey(`hide-${opt.id}`);
    const nextHidden = !opt.is_hidden;
    try {
      const res = await fetch("/api/admin/form-options", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: opt.id, is_hidden: nextHidden }),
      });
      const json = await res.json().catch(() => ({}));
      setBusyKey(null);

      if (!res.ok || !json.option) {
        setError(json.error ?? "Failed to update visibility.");
        return;
      }

      const updated = json.option as FormOption;
      setOptions((prev) => prev.map((o) => (o.id === opt.id ? updated : o)));
      onToast(
        nextHidden
          ? `Hidden "${opt.label}" from Buyer form.`
          : `Unhidden "${opt.label}" — now visible to Buyers.`
      );
      router.refresh();
    } catch {
      setBusyKey(null);
      setError("Network error while updating visibility.");
    }
  };

  const handleDelete = async (opt: FormOption) => {
    setError(null);
    setBusyKey(`del-${opt.id}`);
    try {
      const res = await fetch("/api/admin/form-options", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: opt.id }),
      });
      const json = await res.json().catch(() => ({}));
      setBusyKey(null);

      if (!res.ok || !json.mode) {
        setError(json.error ?? "Failed to remove option.");
        return;
      }

      if (json.mode === "deleted") {
        setOptions((prev) => prev.filter((o) => o.id !== opt.id));
        onToast(`Deleted "${opt.label}" from database.`);
      } else {
        setOptions((prev) =>
          prev.map((o) => (o.id === opt.id ? { ...o, is_hidden: true } : o))
        );
        onToast(
          `"${opt.label}" is linked to past orders — hidden from Buyer dropdown to preserve order history.`
        );
      }
      setDeleteTarget(null);
      router.refresh();
    } catch {
      setBusyKey(null);
      setError("Network error while deleting option.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="text-xs text-muted">
          Add, rename, hide, or delete dropdown options shown on the Buyer order
          form. Options linked to past orders are hidden instead of permanently
          deleted so historical orders stay intact.
        </p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setShowHidden((prev) => !prev)}
        >
          {showHidden ? (
            <>
              <EyeOff className="w-3.5 h-3.5" /> Hide Hidden Items
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5" /> Show Hidden Items
            </>
          )}
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-2 rounded-md bg-danger-soft border border-danger/30 px-4 py-3 text-sm text-danger"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="text-danger hover:opacity-80"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {SECTIONS.map((section) => {
          const allItems = byKind[section.kind];
          const items = showHidden
            ? allItems
            : allItems.filter((i) => !i.is_hidden);
          const visibleCount = allItems.filter((i) => !i.is_hidden).length;

          return (
            <div
              key={section.kind}
              className="bg-surface rounded-lg border border-border flex flex-col overflow-hidden"
            >
              <div className="px-4 py-3.5 border-b border-border bg-surface-2/60 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    {section.title}
                  </h3>
                  <p className="text-xs text-muted">
                    {visibleCount} visible · {allItems.length - visibleCount}{" "}
                    hidden
                  </p>
                </div>
              </div>

              <form
                onSubmit={(e) => handleAdd(section.kind, e)}
                className="p-3.5 border-b border-border space-y-2"
              >
                <div className="flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <Input
                      type="text"
                      value={drafts[section.kind]}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [section.kind]: e.target.value,
                        }))
                      }
                      placeholder={section.placeholder}
                      aria-label={`Add ${section.title}`}
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    loading={busyKey === `add-${section.kind}`}
                    disabled={!drafts[section.kind].trim()}
                    className="h-11 px-3 flex-shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    Add
                  </Button>
                </div>
                {section.hint && (
                  <p className="text-[11px] text-faint">{section.hint}</p>
                )}
              </form>

              <div className="divide-y divide-border flex-1 max-h-[420px] overflow-y-auto">
                {items.length === 0 ? (
                  <p className="p-4 text-xs text-muted text-center">
                    No {section.title.toLowerCase()} to display.
                  </p>
                ) : (
                  items.map((opt) => {
                    const isEditing = editingId === opt.id;
                    return (
                      <div
                        key={opt.id}
                        className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-surface-2/50 transition-colors"
                      >
                        {isEditing ? (
                          <div className="flex items-center gap-1.5 flex-1 min-w-0">
                            <input
                              type="text"
                              autoFocus
                              value={editingLabel}
                              onChange={(e) => setEditingLabel(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  void handleSaveRename(opt);
                                } else if (e.key === "Escape") {
                                  setEditingId(null);
                                }
                              }}
                              aria-label={`Edit ${opt.label}`}
                              className="flex-1 min-w-0 rounded-sm border border-accent bg-surface px-2 py-1 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                            />
                            <button
                              type="button"
                              disabled={busyKey !== null}
                              onClick={() => void handleSaveRename(opt)}
                              title="Save"
                              aria-label="Save changes"
                              className="p-1.5 rounded-sm bg-accent text-accent-fg hover:bg-accent-hover disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={busyKey !== null}
                              onClick={() => setEditingId(null)}
                              title="Cancel"
                              aria-label="Cancel edit"
                              className="p-1.5 rounded-sm border border-border text-muted hover:text-foreground hover:bg-surface-2"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="min-w-0 flex items-center gap-2">
                              <span
                                className={`text-sm truncate ${
                                  opt.is_hidden
                                    ? "text-muted line-through"
                                    : "font-medium text-foreground"
                                }`}
                              >
                                {opt.label}
                              </span>
                              {opt.is_hidden && (
                                <StatusBadge label="Hidden" variant="neutral" />
                              )}
                            </div>

                            <div className="flex items-center gap-1 flex-shrink-0">
                              <button
                                type="button"
                                disabled={busyKey !== null}
                                onClick={() => {
                                  setEditingId(opt.id);
                                  setEditingLabel(opt.label);
                                  setError(null);
                                }}
                                title="Edit text"
                                aria-label={`Edit ${opt.label}`}
                                className="p-1.5 rounded-sm text-muted hover:text-foreground hover:bg-surface-2 disabled:opacity-50"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                disabled={busyKey !== null}
                                onClick={() => handleToggleHidden(opt)}
                                title={
                                  opt.is_hidden
                                    ? "Hidden from Buyers (click to show)"
                                    : "Visible to Buyers (click to hide)"
                                }
                                aria-label={
                                  opt.is_hidden
                                    ? `Show ${opt.label} to buyers`
                                    : `Hide ${opt.label} from buyers`
                                }
                                className="p-1.5 rounded-sm text-muted hover:text-foreground hover:bg-surface-2 disabled:opacity-50"
                              >
                                {opt.is_hidden ? (
                                  <EyeOff className="w-4 h-4" />
                                ) : (
                                  <Eye className="w-4 h-4" />
                                )}
                              </button>

                              <button
                                type="button"
                                disabled={busyKey !== null}
                                onClick={() => setDeleteTarget(opt)}
                                title="Delete option"
                                aria-label={`Remove ${opt.label}`}
                                className="p-1.5 rounded-sm text-muted hover:text-danger hover:bg-danger-soft disabled:opacity-50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Delete Option Confirmation Popup */}
      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!busyKey) setDeleteTarget(null);
        }}
        disableEscape={Boolean(busyKey)}
        labelledBy="delete-form-option-title"
        className="max-w-md overflow-hidden"
      >
        <div className="p-6 space-y-4">
          <h3
            id="delete-form-option-title"
            className="text-base font-semibold text-foreground"
          >
            Delete Option?
          </h3>
          <p className="text-sm text-muted">
            Are you sure you want to delete{" "}
            <span className="font-semibold text-foreground">
              &ldquo;{deleteTarget?.label}&rdquo;
            </span>
            ? If it is linked to past orders, it will be hidden from Buyers
            instead of permanently removed.
          </p>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={Boolean(busyKey)}
              onClick={() => setDeleteTarget(null)}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={Boolean(
                deleteTarget && busyKey === `del-${deleteTarget.id}`
              )}
              onClick={() => deleteTarget && void handleDelete(deleteTarget)}
              className="w-full sm:w-auto"
            >
              <Trash2 className="w-4 h-4" />
              Confirm Delete
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
