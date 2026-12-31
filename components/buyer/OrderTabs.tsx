"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import OrderCard from "@/components/buyer/OrderCard";
import EmptyState from "@/components/common/EmptyState";
import { Toast } from "@/components/ui/toast";
import type { BuyerOrderSummary } from "@/types/db";

const BUYER_TABS = [
  { key: "all", label: "All Orders", emptyTitle: "No orders yet" },
  { key: "pending", label: "Pending", emptyTitle: "No pending orders" },
  {
    key: "approved",
    label: "Approved Phase 1",
    emptyTitle: "No Phase 1 approved orders",
  },
  {
    key: "completed",
    label: "Completed",
    emptyTitle: "No completed orders yet",
  },
  {
    key: "paid",
    label: "Paid",
    emptyTitle: "No paid orders yet",
  },
  {
    key: "rejected",
    label: "Rejected",
    emptyTitle: "No rejected orders",
  },
] as const;

type BuyerTabKey = (typeof BUYER_TABS)[number]["key"];

interface OrderTabsProps {
  orders: BuyerOrderSummary[];
}

export default function OrderTabs({ orders }: OrderTabsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<BuyerTabKey>("all");
  const [showToast, setShowToast] = useState(
    searchParams.get("submitted") === "1"
  );

  useEffect(() => {
    if (searchParams.get("submitted") === "1") {
      setShowToast(true);
      const timer = setTimeout(() => {
        setShowToast(false);
        router.replace("/dashboard");
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [searchParams, router]);

  const counts = useMemo(() => {
    return {
      all: orders.length,
      pending: orders.filter((o) => o.status === "pending").length,
      approved: orders.filter((o) => o.status === "approved").length,
      completed: orders.filter((o) => o.status === "completed" && !o.is_paid)
        .length,
      paid: orders.filter((o) => Boolean(o.is_paid)).length,
      rejected: orders.filter((o) => o.status === "rejected").length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (activeTab === "all") return orders;
    if (activeTab === "paid") return orders.filter((o) => Boolean(o.is_paid));
    if (activeTab === "completed")
      return orders.filter((o) => o.status === "completed" && !o.is_paid);
    return orders.filter((o) => o.status === activeTab);
  }, [orders, activeTab]);

  const currentTab =
    BUYER_TABS.find((t) => t.key === activeTab) ?? BUYER_TABS[0];

  return (
    <section aria-label="Order categories" className="space-y-4">
      <Toast
        message={showToast ? "Order submitted for approval" : null}
        tone="success"
        onDismiss={() => {
          setShowToast(false);
          router.replace("/dashboard");
        }}
      />

      {/* Segmented Pills */}
      <div className="overflow-x-auto no-scrollbar">
        <div
          role="tablist"
          aria-label="Buyer order tabs"
          className="inline-flex items-center gap-1 rounded-lg bg-surface-2 p-1.5 border border-border min-w-full sm:min-w-0"
        >
          {BUYER_TABS.map((tab) => {
            const isActive = tab.key === activeTab;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.key)}
                className={`whitespace-nowrap px-4 py-2 rounded-md text-[15px] font-semibold transition-all duration-150 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isActive
                    ? "bg-surface text-foreground border border-border shadow-sm"
                    : "border border-transparent text-muted hover:text-foreground hover:bg-surface/50"
                }`}
              >
                {tab.label}{" "}
                <span className="font-mono text-xs text-muted ml-1">
                  ({counts[tab.key]})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div role="tabpanel">
        {filteredOrders.length === 0 ? (
          <EmptyState
            title={currentTab.emptyTitle}
            description={
              activeTab === "all"
                ? "Click Create New Order to submit your first order."
                : "Orders in this status will appear here."
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredOrders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
