"use client";

import { useState, useEffect } from "react";
import { Upload, X, CheckCircle, AlertCircle } from "lucide-react";

type FileUploadProps = {
  fieldKey: string;
  label: string;
  formId: string;
  required: boolean;
  value: string; // storagePath
  onChange: (storagePath: string) => void;
};

export default function FileUpload({ fieldKey, label, formId, required, value, onChange }: FileUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    // If there's an initial value (e.g. preview or already uploaded), create object URL if local or handle accordingly
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);

    // Client validation
    const validImageTypes = ["image/jpeg", "image/png", "image/webp"];
    const validVideoTypes = ["video/mp4", "video/quicktime"];
    const isValidType = validImageTypes.includes(file.type) || validVideoTypes.includes(file.type);

    if (!isValidType) {
      setError("Invalid type. Allowed: JPEG, PNG, WEBP, MP4, MOV.");
      return;
    }

    const isVideo = validVideoTypes.includes(file.type);
    const maxSize = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > maxSize) {
      setError(`File too large. Max size is ${isVideo ? "50MB" : "10MB"}.`);
      return;
    }

    // Set preview
    const localUrl = URL.createObjectURL(file);
    setPreviewUrl(localUrl);

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("fieldKey", fieldKey);
    formData.append("formId", formId);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Upload failed");
      }

      onChange(data.storagePath);
    } catch (err: any) {
      setError(err.message);
      setPreviewUrl(null);
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = () => {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    onChange("");
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">
        {label} {required && <span className="text-red-500">*</span>}
      </label>

      {value ? (
        <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-md">
          <div className="flex items-center space-x-2 text-sm text-green-800">
            <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
            <span className="truncate max-w-xs">{value.split("/").pop()}</span>
          </div>
          <button
            type="button"
            onClick={handleRemove}
            className="text-xs text-red-600 hover:text-red-800 font-medium inline-flex items-center"
          >
            <X className="w-3.5 h-3.5 mr-1" /> Replace / Remove
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-center w-full">
          <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100">
            <div className="flex flex-col items-center justify-center pt-5 pb-6 px-4 text-center">
              <Upload className="w-8 h-8 mb-2 text-gray-400" />
              <p className="text-sm text-gray-500">
                <span className="font-semibold">Click to upload</span> or drag and drop
              </p>
              <p className="text-xs text-gray-400 mt-1">PNG, JPG, WEBP (max 10MB) or MP4, MOV (max 50MB)</p>
            </div>
            <input type="file" className="hidden" accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime" onChange={handleFileChange} />
          </label>
        </div>
      )}

      {uploading && <p className="text-xs text-indigo-600">Uploading file to secure storage...</p>}
      {error && (
        <p className="text-xs text-red-600 flex items-center">
          <AlertCircle className="w-3.5 h-3.5 mr-1 flex-shrink-0" /> {error}
        </p>
      )}
    </div>
  );
}
