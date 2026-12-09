"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, X } from "lucide-react";
import OrderCard from "@/components/buyer/OrderCard";
import EmptyState from "@/components/common/EmptyState";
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
      completed: orders.filter((o) => o.status === "completed").length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (activeTab === "all") return orders;
    return orders.filter((o) => o.status === activeTab);
  }, [orders, activeTab]);

  const currentTab =
    BUYER_TABS.find((t) => t.key === activeTab) ?? BUYER_TABS[0];

  return (
    <section aria-label="Order categories" className="space-y-4">
      {showToast && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800 shadow-sm"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
            <span>Order submitted for approval</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowToast(false);
              router.replace("/dashboard");
            }}
            aria-label="Dismiss notification"
            className="text-green-600 hover:text-green-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="border-b border-gray-200">
        <div
          role="tablist"
          aria-label="Buyer order tabs"
          className="flex space-x-6 overflow-x-auto"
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
                className={`whitespace-nowrap py-3 px-1 border-b-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "border-indigo-600 text-indigo-600"
                    : "border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-300"
                }`}
              >
                {tab.label} ({counts[tab.key]})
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
