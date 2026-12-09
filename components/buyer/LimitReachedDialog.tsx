"use client";

import { AlertTriangle } from "lucide-react";

interface LimitReachedDialogProps {
  open: boolean;
  onClose: () => void;
}

export default function LimitReachedDialog({
  open,
  onClose,
}: LimitReachedDialogProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="limit-reached-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-xl border border-gray-200 text-center space-y-4">
        <div className="mx-auto w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h2
          id="limit-reached-title"
          className="text-lg font-bold text-gray-900"
        >
          Order form limit reached
        </h2>
        <p className="text-sm text-gray-600">
          This ASIN has reached its maximum submission limit while your order was
          being submitted.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="w-full inline-flex justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          Back to Dashboard
        </button>
      </div>
    </div>
  );
}
