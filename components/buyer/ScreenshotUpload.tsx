"use client";

import { FileUpload } from "@/components/ui/file-upload";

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
  return (
    <FileUpload
      id={id}
      label={label}
      required
      file={file}
      onChange={onChange}
      error={error}
      disabled={disabled}
    />
  );
}
