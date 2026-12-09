"use client";

import { useState } from "react";
import AdminOrdersQueue from "@/components/admin/orders/AdminOrdersQueue";
import type { AdminOrderItem } from "@/types/db";

interface ReviewOrdersTabsProps {
  phase1Orders: AdminOrderItem[];
  phase2Orders: AdminOrderItem[];
}

export default function ReviewOrdersTabs({
  phase1Orders,
  phase2Orders,
}: ReviewOrdersTabsProps) {
  const [phaseTab, setPhaseTab] = useState<"phase1" | "phase2">("phase1");

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto no-scrollbar">
        <div
          role="tablist"
          aria-label="Review phase"
          className="inline-flex items-center gap-1 rounded-lg bg-surface-2 p-1.5 border border-border min-w-full sm:min-w-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={phaseTab === "phase1"}
            onClick={() => setPhaseTab("phase1")}
            className={`flex-1 sm:flex-initial whitespace-nowrap px-4 py-2 rounded-md text-[15px] font-semibold transition-all duration-150 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              phaseTab === "phase1"
                ? "bg-surface text-foreground border border-border shadow-sm"
                : "border border-transparent text-muted hover:text-foreground hover:bg-surface/50"
            }`}
          >
            Phase 1 Review{" "}
            <span className="font-mono text-xs text-muted ml-1">
              ({phase1Orders.length})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={phaseTab === "phase2"}
            onClick={() => setPhaseTab("phase2")}
            className={`flex-1 sm:flex-initial whitespace-nowrap px-4 py-2 rounded-md text-[15px] font-semibold transition-all duration-150 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              phaseTab === "phase2"
                ? "bg-surface text-foreground border border-border shadow-sm"
                : "border border-transparent text-muted hover:text-foreground hover:bg-surface/50"
            }`}
          >
            Phase 2 Review{" "}
            <span className="font-mono text-xs text-muted ml-1">
              ({phase2Orders.length})
            </span>
          </button>
        </div>
      </div>

      {phaseTab === "phase1" ? (
        <AdminOrdersQueue
          key="phase1"
          initialOrders={phase1Orders}
          emptyTitle="No pending Phase 1 orders to review"
          emptyDescription="New buyer Phase 1 submissions awaiting approval will appear here."
          removeOnApprove
        />
      ) : (
        <AdminOrdersQueue
          key="phase2"
          initialOrders={phase2Orders}
          emptyTitle="No Phase 2 submissions to review"
          emptyDescription="Approved orders with submitted Phase 2 post-delivery forms will appear here."
          removeOnComplete
        />
      )}
    </div>
  );
}
