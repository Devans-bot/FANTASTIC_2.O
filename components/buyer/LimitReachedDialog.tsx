"use client";

import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

interface LimitReachedDialogProps {
  open: boolean;
  onClose: () => void;
}

export default function LimitReachedDialog({
  open,
  onClose,
}: LimitReachedDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      labelledBy="limit-reached-title"
      className="p-6 text-center space-y-4"
    >
      <div className="mx-auto w-12 h-12 rounded-full bg-surface-2 border border-border text-muted flex items-center justify-center">
        <AlertCircle className="w-6 h-6" />
      </div>
      <h2
        id="limit-reached-title"
        className="text-lg font-semibold text-foreground"
      >
        Order form limit reached
      </h2>
      <p className="text-sm text-muted">
        This ASIN has reached its maximum submission limit while your order was
        being submitted.
      </p>
      <Button variant="primary" onClick={onClose} className="w-full">
        Back to Dashboard
      </Button>
    </Dialog>
  );
}
