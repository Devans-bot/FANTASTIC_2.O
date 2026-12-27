"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  createFormOption,
  deleteFormOption,
  toggleFormOptionHidden,
} from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/client";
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
  const supabase = useMemo(() => createClient(), []);
  const [options, setOptions] = useState<FormOption[]>(initialOptions);
  const [drafts, setDrafts] = useState<Record<FormOptionKind, string>>({
    manager: "",
    deal_type: "",
    platform: "",
  });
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
    const { data, error: err } = await createFormOption(
      supabase,
      kind,
      label,
      byKind[kind]
    );
    setBusyKey(null);

    if (err || !data) {
      setError(err ?? "Failed to add option.");
      return;
    }

    setOptions((prev) => [...prev, data]);
    setDrafts((prev) => ({ ...prev, [kind]: "" }));
    onToast(`Added "${data.label}" to Buyer dropdown.`);
  };

  const handleToggleHidden = async (opt: FormOption) => {
    setError(null);
    setBusyKey(`hide-${opt.id}`);
    const nextHidden = !opt.is_hidden;
    const { data, error: err } = await toggleFormOptionHidden(
      supabase,
      opt.id,
      nextHidden
    );
    setBusyKey(null);

    if (err || !data) {
      setError(err ?? "Failed to update visibility.");
      return;
    }

    setOptions((prev) => prev.map((o) => (o.id === opt.id ? data : o)));
    onToast(
      nextHidden
        ? `Hidden "${opt.label}" from Buyer form.`
        : `Unhidden "${opt.label}" — now visible to Buyers.`
    );
  };

  const handleDelete = async (opt: FormOption) => {
    setError(null);
    setBusyKey(`del-${opt.id}`);
    const { mode, error: err } = await deleteFormOption(supabase, opt.id);
    setBusyKey(null);

    if (err || !mode) {
      setError(err ?? "Failed to remove option.");
      return;
    }

    if (mode === "deleted") {
      setOptions((prev) => prev.filter((o) => o.id !== opt.id));
      onToast(`Removed "${opt.label}".`);
    } else {
      setOptions((prev) =>
        prev.map((o) => (o.id === opt.id ? { ...o, is_hidden: true } : o))
      );
      onToast(
        `"${opt.label}" is used by past orders — hidden from Buyer dropdown instead.`
      );
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {SECTIONS.map((section) => {
          const items = byKind[section.kind];
          const visibleCount = items.filter((i) => !i.is_hidden).length;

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
                    {visibleCount} visible · {items.length - visibleCount}{" "}
                    hidden
                  </p>
                </div>
              </div>

              <form
                onSubmit={(e) => handleAdd(section.kind, e)}
                className="p-3.5 border-b border-border space-y-2"
              >
                <div className="flex items-center gap-2">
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
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    loading={busyKey === `add-${section.kind}`}
                    disabled={!drafts[section.kind].trim()}
                    className="h-10 px-3 flex-shrink-0"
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
                    No {section.title.toLowerCase()} yet.
                  </p>
                ) : (
                  items.map((opt) => (
                    <div
                      key={opt.id}
                      className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-surface-2/50 transition-colors"
                    >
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
                          onClick={() => handleToggleHidden(opt)}
                          title={
                            opt.is_hidden
                              ? "Show to Buyers"
                              : "Hide from Buyers"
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
                          onClick={() => handleDelete(opt)}
                          title="Remove option"
                          aria-label={`Remove ${opt.label}`}
                          className="p-1.5 rounded-sm text-muted hover:text-danger hover:bg-danger-soft disabled:opacity-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
