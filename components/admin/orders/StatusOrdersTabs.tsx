"use client";

import { useEffect, useMemo, useState } from "react";
import AdminOrdersQueue from "@/components/admin/orders/AdminOrdersQueue";
import { Select } from "@/components/ui/select";
import type { AdminOrderItem } from "@/types/db";

interface StatusOrdersTabsProps {
  initialPhase1Approved: AdminOrderItem[];
  initialBothPhaseApproved: AdminOrderItem[];
  initialPaidOrders: AdminOrderItem[];
  initialRejectedOrders: AdminOrderItem[];
  hideBuyerContact?: boolean;
}

type StatusSubTab = "approved" | "paid" | "rejected";
type ApprovedFilter = "all" | "phase1_only" | "both_phases";
type RejectedFilter = "all" | "phase1_only" | "phase2_only";

export default function StatusOrdersTabs({
  initialPhase1Approved,
  initialBothPhaseApproved,
  initialPaidOrders,
  initialRejectedOrders,
  hideBuyerContact = false,
}: StatusOrdersTabsProps) {
  const [subTab, setSubTab] = useState<StatusSubTab>("approved");
  const [approvedFilter, setApprovedFilter] = useState<ApprovedFilter>("all");
  const [rejectedFilter, setRejectedFilter] = useState<RejectedFilter>("all");

  const [phase1Approved, setPhase1Approved] = useState<AdminOrderItem[]>(
    initialPhase1Approved
  );
  const [bothPhaseApproved, setBothPhaseApproved] = useState<AdminOrderItem[]>(
    initialBothPhaseApproved
  );
  const [paidOrders, setPaidOrders] =
    useState<AdminOrderItem[]>(initialPaidOrders);
  const [rejectedOrders, setRejectedOrders] = useState<AdminOrderItem[]>(
    initialRejectedOrders
  );

  useEffect(() => {
    setPhase1Approved(initialPhase1Approved);
  }, [initialPhase1Approved]);

  useEffect(() => {
    setBothPhaseApproved(initialBothPhaseApproved);
  }, [initialBothPhaseApproved]);

  useEffect(() => {
    setPaidOrders(initialPaidOrders);
  }, [initialPaidOrders]);

  useEffect(() => {
    setRejectedOrders(initialRejectedOrders);
  }, [initialRejectedOrders]);

  const allApprovedOrders = useMemo(
    () =>
      [...bothPhaseApproved, ...phase1Approved].sort((a, b) =>
        (b.submitted_at ?? "").localeCompare(a.submitted_at ?? "")
      ),
    [bothPhaseApproved, phase1Approved]
  );

  const visibleApprovedOrders = useMemo(() => {
    if (approvedFilter === "phase1_only") return phase1Approved;
    if (approvedFilter === "both_phases") return bothPhaseApproved;
    return allApprovedOrders;
  }, [approvedFilter, phase1Approved, bothPhaseApproved, allApprovedOrders]);

  const phase1RejectedCount = useMemo(
    () => rejectedOrders.filter((o) => o.rejected_phase !== 2).length,
    [rejectedOrders]
  );
  const phase2RejectedCount = useMemo(
    () => rejectedOrders.filter((o) => o.rejected_phase === 2).length,
    [rejectedOrders]
  );

  const visibleRejectedOrders = useMemo(() => {
    if (rejectedFilter === "phase1_only") {
      return rejectedOrders.filter((o) => o.rejected_phase !== 2);
    }
    if (rejectedFilter === "phase2_only") {
      return rejectedOrders.filter((o) => o.rejected_phase === 2);
    }
    return rejectedOrders;
  }, [rejectedFilter, rejectedOrders]);

  const handleOrderPaid = (orderId: string, paidAt: string) => {
    const moved = bothPhaseApproved.find((o) => o.id === orderId);
    setBothPhaseApproved((prev) => prev.filter((o) => o.id !== orderId));
    if (moved) {
      setPaidOrders((prev) => [
        { ...moved, is_paid: true, paid_at: paidAt },
        ...prev,
      ]);
    }
  };

  const handleOrderCompleted = (orderId: string, completedAt: string) => {
    const moved = phase1Approved.find((o) => o.id === orderId);
    setPhase1Approved((prev) => prev.filter((o) => o.id !== orderId));
    if (moved) {
      setBothPhaseApproved((prev) => [
        { ...moved, status: "completed", completed_at: completedAt },
        ...prev,
      ]);
    }
  };

  const handleOrderRejected = (orderId: string) => {
    const moved = phase1Approved.find((o) => o.id === orderId);
    setPhase1Approved((prev) => prev.filter((o) => o.id !== orderId));
    if (moved) {
      setRejectedOrders((prev) => [
        {
          ...moved,
          status: "rejected",
          rejected_phase: 2,
          rejected_at: new Date().toISOString(),
        },
        ...prev,
      ]);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="overflow-x-auto no-scrollbar">
          <div
            role="tablist"
            aria-label="Order status categories"
            className="inline-flex items-center gap-1 rounded-lg bg-surface-2 p-1.5 border border-border min-w-full sm:min-w-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === "approved"}
              onClick={() => setSubTab("approved")}
              className={`flex-1 sm:flex-initial whitespace-nowrap px-4 py-2 rounded-md text-[15px] font-semibold transition-all duration-150 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                subTab === "approved"
                  ? "bg-surface text-foreground border border-border shadow-sm"
                  : "border border-transparent text-muted hover:text-foreground hover:bg-surface/50"
              }`}
            >
              Approved{" "}
              <span className="font-mono text-xs text-muted ml-1">
                ({allApprovedOrders.length})
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subTab === "paid"}
              onClick={() => setSubTab("paid")}
              className={`flex-1 sm:flex-initial whitespace-nowrap px-4 py-2 rounded-md text-[15px] font-semibold transition-all duration-150 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                subTab === "paid"
                  ? "bg-surface text-foreground border border-border shadow-sm"
                  : "border border-transparent text-muted hover:text-foreground hover:bg-surface/50"
              }`}
            >
              Paid{" "}
              <span className="font-mono text-xs text-muted ml-1">
                ({paidOrders.length})
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subTab === "rejected"}
              onClick={() => setSubTab("rejected")}
              className={`flex-1 sm:flex-initial whitespace-nowrap px-4 py-2 rounded-md text-[15px] font-semibold transition-all duration-150 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                subTab === "rejected"
                  ? "bg-surface text-foreground border border-border shadow-sm"
                  : "border border-transparent text-muted hover:text-foreground hover:bg-surface/50"
              }`}
            >
              Rejected{" "}
              <span className="font-mono text-xs text-muted ml-1">
                ({rejectedOrders.length})
              </span>
            </button>
          </div>
        </div>

        {/* Sub-filter dropdown for Approved */}
        {subTab === "approved" && (
          <div className="sm:w-64">
            <Select
              aria-label="Filter approved orders by phase"
              value={approvedFilter}
              onChange={(e) =>
                setApprovedFilter(e.target.value as ApprovedFilter)
              }
            >
              <option value="all">
                All Approved ({allApprovedOrders.length})
              </option>
              <option value="phase1_only">
                Phase 1 Only Approved ({phase1Approved.length})
              </option>
              <option value="both_phases">
                Both Phase Approved ({bothPhaseApproved.length})
              </option>
            </Select>
          </div>
        )}

        {/* Sub-filter dropdown for Rejected */}
        {subTab === "rejected" && (
          <div className="sm:w-64">
            <Select
              aria-label="Filter rejected orders by phase"
              value={rejectedFilter}
              onChange={(e) =>
                setRejectedFilter(e.target.value as RejectedFilter)
              }
            >
              <option value="all">
                All Rejected ({rejectedOrders.length})
              </option>
              <option value="phase1_only">
                Phase 1 Only Rejected ({phase1RejectedCount})
              </option>
              <option value="phase2_only">
                Phase 2 Rejected ({phase2RejectedCount})
              </option>
            </Select>
          </div>
        )}
      </div>

      {subTab === "approved" && (
        <AdminOrdersQueue
          key={`status-approved-${approvedFilter}`}
          initialOrders={visibleApprovedOrders}
          emptyTitle="No approved orders found"
          emptyDescription="Orders approved in Phase 1 or both phases appear here until marked as paid."
          hideBuyerContact={hideBuyerContact}
          enableMarkPaid
          removeOnPaid
          showExpiry
          showSortControl
          onOrderPaid={handleOrderPaid}
          onOrderCompleted={handleOrderCompleted}
          onOrderRejected={handleOrderRejected}
        />
      )}

      {subTab === "paid" && (
        <AdminOrdersQueue
          key="status-paid"
          initialOrders={paidOrders}
          emptyTitle="No paid orders yet"
          emptyDescription="Submissions marked as paid will appear here with a permanent PAID watermark."
          hideBuyerContact={hideBuyerContact}
          showExpiry
          showSortControl
        />
      )}

      {subTab === "rejected" && (
        <AdminOrdersQueue
          key={`status-rejected-${rejectedFilter}`}
          initialOrders={visibleRejectedOrders}
          emptyTitle="No rejected orders"
          emptyDescription="Orders rejected during Phase 1 or Phase 2 review will appear here."
          hideBuyerContact={hideBuyerContact}
          showSortControl
        />
      )}
    </div>
  );
}
