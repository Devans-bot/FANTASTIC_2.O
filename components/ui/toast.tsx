"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export interface ToastProps {
  message: string | null;
  tone?: "success" | "danger" | "info";
  onDismiss?: () => void;
}

export function Toast({ message, tone = "success", onDismiss }: ToastProps) {
  if (!message) return null;

  const Icon =
    tone === "danger" ? AlertCircle : tone === "info" ? Info : CheckCircle2;

  const iconTone =
    tone === "danger"
      ? "text-danger"
      : tone === "info"
      ? "text-info"
      : "text-success";

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex items-center gap-2.5 rounded-lg border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground shadow-sm max-w-sm"
    >
      <Icon className={`w-4 h-4 flex-shrink-0 ${iconTone}`} />
      <span className="flex-1">{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="text-muted hover:text-foreground p-0.5 rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
