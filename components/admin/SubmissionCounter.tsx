"use client";

import { Minus, Plus } from "lucide-react";

interface SubmissionCounterProps {
  id?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
}

export default function SubmissionCounter({
  id = "submission-limit",
  value,
  onChange,
  min = 1,
}: SubmissionCounterProps) {
  const handleDecrement = () => {
    onChange(Math.max(min, value - 1));
  };

  const handleIncrement = () => {
    onChange(Math.max(min, value + 1));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === "") {
      onChange(min);
      return;
    }
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isNaN(parsed)) {
      onChange(Math.max(min, parsed));
    }
  };

  return (
    <div className="inline-flex items-center rounded-md border border-gray-300 bg-white shadow-sm">
      <button
        type="button"
        onClick={handleDecrement}
        disabled={value <= min}
        aria-label="Decrease submission limit"
        className="px-3 py-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed rounded-l-md border-r border-gray-300"
      >
        <Minus className="w-4 h-4" />
      </button>

      <input
        id={id}
        type="number"
        min={min}
        value={value}
        onChange={handleInputChange}
        aria-label="Submission limit"
        className="w-20 text-center py-2 text-sm font-medium text-gray-900 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
      />

      <button
        type="button"
        onClick={handleIncrement}
        aria-label="Increase submission limit"
        className="px-3 py-2 text-gray-600 hover:bg-gray-50 rounded-r-md border-l border-gray-300"
      >
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
}
