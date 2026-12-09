"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Upload, X } from "lucide-react";
import { validateScreenshotFile } from "@/lib/storage";

interface ScreenshotUploadProps {
  id?: string;
  label?: string;
  file: File | null;
  onChange: (file: File | null) => void;
  error?: string | null;
  disabled?: boolean;
}

export default function ScreenshotUpload({
  id = "order-screenshot",
  label = "Order ID Screenshot",
  file,
  onChange,
  error,
  disabled = false,
}: ScreenshotUploadProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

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

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    e.target.value = "";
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

  const displayError = localError || error;

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium text-gray-700">
        {label} <span className="text-red-500">*</span>
      </label>

      {file && previewUrl ? (
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-gray-700 truncate">
              {file.name}
            </span>
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                setLocalError(null);
                onChange(null);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-800 disabled:opacity-50"
            >
              <X className="w-3.5 h-3.5" /> Remove
            </button>
          </div>
          <img
            src={previewUrl}
            alt="Order ID screenshot preview"
            className="max-h-56 w-auto rounded border border-gray-200 bg-white object-contain"
          />
        </div>
      ) : (
        <label
          htmlFor={id}
          className={`flex flex-col items-center justify-center w-full h-36 border-2 border-dashed rounded-lg transition-colors ${
            disabled
              ? "bg-gray-100 border-gray-200 cursor-not-allowed"
              : "bg-gray-50 border-gray-300 hover:bg-gray-100 cursor-pointer"
          }`}
        >
          <div className="flex flex-col items-center justify-center px-4 text-center">
            <Upload className="w-7 h-7 mb-2 text-gray-400" />
            <p className="text-sm text-gray-600">
              <span className="font-semibold text-indigo-600">
                Click to choose image
              </span>
            </p>
            <p className="text-xs text-gray-400 mt-1">
              JPEG, PNG, or WEBP only (max 5 MB)
            </p>
          </div>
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
          className="text-xs text-red-600 inline-flex items-center gap-1"
        >
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{displayError}</span>
        </p>
      )}
    </div>
  );
}
