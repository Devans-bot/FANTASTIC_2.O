"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  warning?: string;
  confirmLabel?: string;
  confirmVariant?: "danger" | "primary";
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  description,
  warning,
  confirmLabel = "Confirm",
  confirmVariant = "danger",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      disableEscape={loading}
      labelledBy="schema-confirm-title"
      className="p-6 space-y-4"
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
            confirmVariant === "danger"
              ? "bg-danger-soft text-danger"
              : "bg-accent-soft text-accent"
          }`}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="space-y-1.5">
          <h2
            id="schema-confirm-title"
            className="text-base font-semibold text-foreground"
          >
            {title}
          </h2>
          <p className="text-sm text-muted">{description}</p>
          {warning && (
            <p className="text-xs font-medium text-warning bg-warning-soft border border-warning/30 rounded-sm p-2.5">
              {warning}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
        <Button
          variant="secondary"
          disabled={loading}
          onClick={onCancel}
          className="w-full sm:w-auto"
        >
          Cancel
        </Button>
        <Button
          variant={confirmVariant === "danger" ? "destructive" : "primary"}
          loading={loading}
          onClick={onConfirm}
          className="w-full sm:w-auto"
        >
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
