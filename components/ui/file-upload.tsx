"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { validateScreenshotFile } from "@/lib/storage";

interface FileUploadProps {
  id?: string;
  label?: string;
  required?: boolean;
  file: File | null;
  onChange: (file: File | null) => void;
  error?: string | null;
  disabled?: boolean;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function FileUpload({
  id = "order-screenshot",
  label = "Order ID Screenshot",
  required = true,
  file,
  onChange,
  error,
  disabled = false,
}: FileUploadProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const processFile = (selected: File | null) => {
    if (!selected) return;
    const validationErr = validateScreenshotFile(selected);
    if (validationErr) {
      setLocalError(validationErr);
      onChange(null);
      return;
    }
    setLocalError(null);
    onChange(selected);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    e.target.value = "";
    processFile(selected);
  };

  const displayError = localError || error;

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-[13px] font-medium text-foreground"
      >
        {label}
        {required && (
          <span className="text-accent ml-0.5" aria-hidden="true">
            *
          </span>
        )}
      </label>

      {file && previewUrl ? (
        <div className="rounded-lg border border-border bg-surface-2 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={previewUrl}
                alt={`${label} preview`}
                className="h-12 w-12 rounded-sm border border-border bg-surface object-cover flex-shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {file.name}
                </p>
                <p className="text-xs font-mono text-muted">
                  {formatFileSize(file.size)}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={disabled}
              onClick={() => setConfirmRemove(true)}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold text-danger bg-danger-soft hover:opacity-90 disabled:opacity-50 flex-shrink-0 min-h-[36px]"
            >
              <X className="w-3.5 h-3.5" /> Remove
            </button>
          </div>
          <img
            src={previewUrl}
            alt={`${label} full preview`}
            className="max-h-56 w-auto rounded-sm border border-border bg-surface object-contain"
          />
        </div>
      ) : (
        <label
          htmlFor={id}
          onDragOver={(e) => {
            if (disabled) return;
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (disabled) return;
            const dropped = e.dataTransfer.files?.[0] ?? null;
            processFile(dropped);
          }}
          className={cn(
            "flex flex-col items-center justify-center w-full min-h-[140px] border-[1.5px] border-dashed rounded-lg transition-colors px-4 py-6 text-center",
            disabled
              ? "bg-surface-2 border-border cursor-not-allowed opacity-60"
              : dragging
              ? "bg-accent-soft border-accent cursor-pointer"
              : "bg-surface-2 border-border-strong hover:bg-accent-soft hover:border-accent cursor-pointer",
            displayError && !disabled ? "border-danger" : ""
          )}
        >
          <div className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center text-accent mb-2.5">
            <Upload className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-foreground">
            Upload {label}
          </p>
          <p className="text-xs text-muted mt-1">
            JPG, PNG or WebP, up to 5 MB
          </p>
          <input
            id={id}
            type="file"
            disabled={disabled}
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileSelect}
            className="hidden"
          />
        </label>
      )}

      {displayError && (
        <p
          role="alert"
          className="text-xs text-danger inline-flex items-center gap-1"
        >
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{displayError}</span>
        </p>
      )}

      <Dialog
        open={confirmRemove}
        onClose={() => setConfirmRemove(false)}
        labelledBy={`remove-file-title-${id}`}
        className="max-w-sm overflow-hidden"
      >
        <div className="p-6 space-y-4">
          <h3
            id={`remove-file-title-${id}`}
            className="text-base font-semibold text-foreground"
          >
            Remove Screenshot?
          </h3>
          <p className="text-sm text-muted">
            Are you sure you want to remove{" "}
            <span className="font-semibold text-foreground">
              {file?.name ?? label}
            </span>
            ?
          </p>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setConfirmRemove(false)}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                setConfirmRemove(false);
                setLocalError(null);
                onChange(null);
              }}
              className="w-full sm:w-auto"
            >
              Confirm Remove
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
