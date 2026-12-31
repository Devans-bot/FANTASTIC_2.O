"use client";

import { useEffect, useState } from "react";
import AdminOrdersQueue from "@/components/admin/orders/AdminOrdersQueue";
import type { AdminOrderItem } from "@/types/db";

interface ReviewOrdersTabsProps {
  phase1Orders: AdminOrderItem[];
  phase2Orders: AdminOrderItem[];
  hideBuyerContact?: boolean;
}

export default function ReviewOrdersTabs({
  phase1Orders: initialPhase1,
  phase2Orders: initialPhase2,
  hideBuyerContact = false,
}: ReviewOrdersTabsProps) {
  const [phaseTab, setPhaseTab] = useState<"phase1" | "phase2">("phase1");
  const [phase1Orders, setPhase1Orders] =
    useState<AdminOrderItem[]>(initialPhase1);
  const [phase2Orders, setPhase2Orders] =
    useState<AdminOrderItem[]>(initialPhase2);

  useEffect(() => {
    setPhase1Orders(initialPhase1);
  }, [initialPhase1]);

  useEffect(() => {
    setPhase2Orders(initialPhase2);
  }, [initialPhase2]);

  const removeFromPhase1 = (orderId: string) => {
    setPhase1Orders((prev) => prev.filter((o) => o.id !== orderId));
  };

  const removeFromPhase2 = (orderId: string) => {
    setPhase2Orders((prev) => prev.filter((o) => o.id !== orderId));
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-border overflow-x-auto no-scrollbar">
        <div
          role="tablist"
          aria-label="Review phase"
          className="flex items-center gap-1 min-w-max -mb-px"
        >
          <button
            type="button"
            role="tab"
            aria-selected={phaseTab === "phase1"}
            onClick={() => setPhaseTab("phase1")}
            className={`inline-flex items-center gap-2 whitespace-nowrap px-4 py-3 text-sm border-b-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-t-sm ${
              phaseTab === "phase1"
                ? "border-accent text-accent font-semibold"
                : "border-transparent text-muted font-medium hover:text-foreground hover:border-border-strong"
            }`}
          >
            <span>Phase 1 Review</span>
            <span
              className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-mono tabular-nums ${
                phaseTab === "phase1"
                  ? "bg-accent-soft text-accent font-semibold"
                  : "bg-surface-2 text-muted"
              }`}
            >
              {phase1Orders.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={phaseTab === "phase2"}
            onClick={() => setPhaseTab("phase2")}
            className={`inline-flex items-center gap-2 whitespace-nowrap px-4 py-3 text-sm border-b-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-t-sm ${
              phaseTab === "phase2"
                ? "border-accent text-accent font-semibold"
                : "border-transparent text-muted font-medium hover:text-foreground hover:border-border-strong"
            }`}
          >
            <span>Phase 2 Review</span>
            <span
              className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-mono tabular-nums ${
                phaseTab === "phase2"
                  ? "bg-accent-soft text-accent font-semibold"
                  : "bg-surface-2 text-muted"
              }`}
            >
              {phase2Orders.length}
            </span>
          </button>
        </div>
      </div>

      {phaseTab === "phase1" ? (
        <AdminOrdersQueue
          key="phase1"
          initialOrders={phase1Orders}
          emptyTitle="No pending Phase 1 forms to review"
          emptyDescription="New buyer Phase 1 forms awaiting approval will appear here."
          removeOnApprove
          hideBuyerContact={hideBuyerContact}
          onOrderApproved={removeFromPhase1}
          onOrderRejected={removeFromPhase1}
        />
      ) : (
        <AdminOrdersQueue
          key="phase2"
          initialOrders={phase2Orders}
          emptyTitle="No pending Phase 2 forms to review"
          emptyDescription="Approved orders with submitted Phase 2 post-delivery forms will appear here."
          removeOnComplete
          hideBuyerContact={hideBuyerContact}
          onOrderCompleted={removeFromPhase2}
          onOrderRejected={removeFromPhase2}
        />
      )}
    </div>
  );
}
