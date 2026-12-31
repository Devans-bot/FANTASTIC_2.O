"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  IndianRupee,
  Package,
  Plus,
  Search,
} from "lucide-react";
import OrderCard from "@/components/buyer/OrderCard";
import EmptyState from "@/components/common/EmptyState";
import StatusBadge from "@/components/common/StatusBadge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AsinPill } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import { Toast } from "@/components/ui/toast";
import { formatDate, formatINR } from "@/lib/format";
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

function getStatusVariant(order: BuyerOrderSummary) {
  if (order.is_paid || order.status === "completed") return "success" as const;
  if (order.status === "approved") return "info" as const;
  if (order.status === "rejected") return "destructive" as const;
  return "warning" as const;
}

function getStatusLabel(order: BuyerOrderSummary) {
  if (order.is_paid) return "Paid";
  if (order.status === "approved") return "Approved Phase 1";
  if (order.status === "completed") return "Completed";
  if (order.status === "rejected") {
    return order.rejected_phase === 2
      ? "Phase 2 Rejected"
      : order.rejected_phase === 1
        ? "Phase 1 Rejected"
        : "Rejected";
  }
  return "Pending";
}

export default function OrderTabs({ orders }: OrderTabsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawTab = searchParams.get("tab") as BuyerTabKey | null;
  const activeTab: BuyerTabKey =
    rawTab && BUYER_TABS.some((t) => t.key === rawTab) ? rawTab : "all";
  const [search, setSearch] = useState("");
  const [showToast, setShowToast] = useState(
    searchParams.get("submitted") === "1"
  );

  const navigateToTab = (tab: BuyerTabKey) => {
    router.push(tab === "all" ? "/dashboard" : `/dashboard?tab=${tab}`);
  };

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

  const stats = useMemo(() => {
    const pending = orders.filter((o) => o.status === "pending").length;
    const actionNeeded = orders.filter((o) => o.status === "approved").length;
    const paidList = orders.filter((o) => Boolean(o.is_paid));
    const totalPaidAmount = paidList.reduce(
      (sum, o) => sum + Number(o.order_amount ?? 0),
      0
    );
    return {
      total: orders.length,
      pending,
      actionNeeded,
      paidCount: paidList.length,
      totalPaidAmount,
    };
  }, [orders]);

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
    const tabFiltered =
      activeTab === "all"
        ? orders
        : activeTab === "paid"
          ? orders.filter((o) => Boolean(o.is_paid))
          : activeTab === "completed"
            ? orders.filter((o) => o.status === "completed" && !o.is_paid)
            : orders.filter((o) => o.status === activeTab);

    const q = search.trim().toLowerCase();
    if (!q) return tabFiltered;

    return tabFiltered.filter(
      (o) =>
        o.asin.toLowerCase().includes(q) ||
        o.brand_name.toLowerCase().includes(q) ||
        o.product_wanted_name.toLowerCase().includes(q) ||
        o.id.toLowerCase().includes(q)
    );
  }, [orders, activeTab, search]);

  const currentTab =
    BUYER_TABS.find((t) => t.key === activeTab) ?? BUYER_TABS[0];

  const hasSearch = search.trim().length > 0;

  return (
    <div className="space-y-8 sm:space-y-10">
      <Toast
        message={showToast ? "Order submitted for approval" : null}
        tone="success"
        onDismiss={() => {
          setShowToast(false);
          router.replace("/dashboard");
        }}
      />

      {/* Summary KPI Cards */}
      <section
        aria-label="Order summary"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6"
      >
        <Card className="p-6 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.04em] text-muted">
              Total Orders
            </span>
            <span className="w-8 h-8 rounded-md bg-surface-2 text-muted inline-flex items-center justify-center border border-border">
              <Package className="w-4 h-4" />
            </span>
          </div>
          <div>
            <p className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {stats.total}
            </p>
            <p className="text-xs text-muted mt-1">All submitted forms</p>
          </div>
        </Card>

        <Card className="p-6 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.04em] text-muted">
              Pending
            </span>
            <span className="w-8 h-8 rounded-md bg-warning-soft text-warning inline-flex items-center justify-center border border-warning/20">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div>
            <p className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {stats.pending}
            </p>
            <p className="text-xs text-muted mt-1">Awaiting Phase 1 review</p>
          </div>
        </Card>

        <button
          type="button"
          onClick={() => navigateToTab("approved")}
          className="text-left rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Card className="p-6 h-full flex flex-col justify-between gap-3 hover:border-border-strong transition-colors">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.04em] text-muted">
                Action Needed
              </span>
              <span className="w-8 h-8 rounded-md bg-info-soft text-info inline-flex items-center justify-center border border-info/20">
                <CheckCircle2 className="w-4 h-4" />
              </span>
            </div>
            <div>
              <p className="text-2xl font-semibold font-mono tabular-nums text-foreground">
                {stats.actionNeeded}
              </p>
              <p className="text-xs text-muted mt-1">
                Approved Phase 1 · submit Phase 2
              </p>
            </div>
          </Card>
        </button>

        <Card className="p-6 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.04em] text-muted">
              Total Paid
            </span>
            <span className="w-8 h-8 rounded-md bg-success-soft text-success inline-flex items-center justify-center border border-success/20">
              <IndianRupee className="w-4 h-4" />
            </span>
          </div>
          <div>
            <p className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {formatINR(stats.totalPaidAmount)}
            </p>
            <p className="text-xs text-muted mt-1">
              {stats.paidCount} {stats.paidCount === 1 ? "order" : "orders"}{" "}
              paid
            </p>
          </div>
        </Card>
      </section>

      {/* Search & Orders Table/Cards */}
      <section aria-label="Order list" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-foreground">
              {currentTab.label}
            </h2>
            <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-2 rounded-full text-xs font-mono tabular-nums bg-surface-2 text-muted border border-border">
              {counts[activeTab]}
            </span>
          </div>

          {/* Client-side Search */}
          <div className="w-full sm:w-80 flex-shrink-0">
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ASIN, brand, or order ID..."
              aria-label="Search orders by ASIN, brand, or order ID"
              leftIcon={<Search className="w-4 h-4" />}
            />
          </div>
        </div>

        {/* Empty State vs Data */}
        {filteredOrders.length === 0 ? (
          <EmptyState
            title={
              hasSearch
                ? "No matching orders"
                : currentTab.emptyTitle
            }
            description={
              hasSearch
                ? `No orders matched "${search.trim()}" in ${currentTab.label}.`
                : activeTab === "all"
                  ? "Submit your first order to track Phase 1 approval, Phase 2 delivery, and payouts."
                  : `You don't have any orders in ${currentTab.label} right now.`
            }
            action={
              hasSearch ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setSearch("")}
                >
                  Clear search
                </Button>
              ) : activeTab === "all" ? (
                <Link
                  href="/dashboard/orders/new"
                  className={buttonClasses({ variant: "primary", size: "sm" })}
                >
                  <Plus className="w-4 h-4" />
                  Create New Order
                </Link>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => navigateToTab("all")}
                >
                  View all orders
                </Button>
              )
            }
          />
        ) : (
          <>
            {/* Mobile Cards (< md) */}
            <div className="grid grid-cols-1 gap-4 md:hidden">
              {filteredOrders.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
            </div>

            {/* Desktop Roomy Table (md+) */}
            <Card className="hidden md:block overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-border">
                  <thead className="bg-surface-2/70">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.04em] text-muted">
                        ASIN
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.04em] text-muted">
                        Brand &amp; Product
                      </th>
                      <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-[0.04em] text-muted">
                        Amount
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.04em] text-muted">
                        Status
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.04em] text-muted">
                        Date
                      </th>
                      <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-[0.04em] text-muted">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border bg-surface">
                    {filteredOrders.map((order) => (
                      <tr
                        key={order.id}
                        className="hover:bg-surface-2/50 transition-colors"
                      >
                        <td className="px-6 py-4 whitespace-nowrap align-middle">
                          <AsinPill asin={order.asin} />
                        </td>
                        <td className="px-6 py-4 align-middle">
                          <p className="text-sm font-semibold text-foreground">
                            {order.brand_name}
                          </p>
                          <p className="text-xs text-muted mt-0.5 truncate max-w-xs">
                            {order.product_wanted_name}
                          </p>
                          {order.status === "rejected" &&
                            order.rejection_note && (
                              <p className="mt-1.5 inline-flex items-center gap-1 text-xs text-danger">
                                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                                <span className="truncate max-w-xs">
                                  {order.rejection_note}
                                </span>
                              </p>
                            )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right align-middle text-sm font-semibold font-mono tabular-nums text-foreground">
                          {formatINR(order.order_amount)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap align-middle">
                          <StatusBadge
                            label={getStatusLabel(order)}
                            variant={getStatusVariant(order)}
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap align-middle text-xs text-muted">
                          {formatDate(order.submitted_at)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right align-middle">
                          <Link
                            href={`/dashboard/orders/${order.id}`}
                            className="inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold text-accent hover:bg-accent-soft transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <span>
                              {order.status === "approved" &&
                              !order.phase2_submitted_at
                                ? "Submit Phase 2"
                                : "View details"}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}
      </section>
    </div>
  );
}
