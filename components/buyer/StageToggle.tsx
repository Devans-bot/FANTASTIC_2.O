"use client";

interface StageToggleProps {
  stage: 1 | 2;
  onChange: (stage: 1 | 2) => void;
}

export default function StageToggle({ stage, onChange }: StageToggleProps) {
  return (
    <div
      role="tablist"
      aria-label="Order phase"
      className="inline-flex rounded-lg border border-gray-200 bg-gray-100 p-1"
    >
      <button
        type="button"
        role="tab"
        aria-selected={stage === 1}
        onClick={() => onChange(1)}
        className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
          stage === 1
            ? "bg-white text-gray-900 shadow-sm"
            : "text-gray-600 hover:text-gray-900"
        }`}
      >
        Phase 1
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={stage === 2}
        onClick={() => onChange(2)}
        className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
          stage === 2
            ? "bg-white text-gray-900 shadow-sm"
            : "text-gray-600 hover:text-gray-900"
        }`}
      >
        Phase 2
      </button>
    </div>
  );
}
