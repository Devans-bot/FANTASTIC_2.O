"use client";

import { NumberStepper } from "@/components/ui/number-stepper";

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
  return (
    <NumberStepper
      id={id}
      value={value}
      onChange={onChange}
      min={min}
    />
  );
}
