"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Eye, Search } from "lucide-react";
import OrderReviewModal from "@/components/admin/orders/OrderReviewModal";
import EmptyState from "@/components/common/EmptyState";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { AsinPill } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Toast } from "@/components/ui/toast";
import { downloadCsv } from "@/lib/csv";
import { formatDate, formatINR } from "@/lib/format";
import type { AdminOrderItem, OrderStatus } from "@/types/db";

interface AdminOrdersQueueProps {
  initialOrders: AdminOrderItem[];
  emptyTitle: string;
  emptyDescription: string;
  showStatusFilter?: boolean;
  removeOnApprove?: boolean;
  removeOnComplete?: boolean;
  hideBuyerContact?: boolean;
  enableMarkPaid?: boolean;
  removeOnPaid?: boolean;
  showExpiry?: boolean;
  showSortControl?: boolean;
  onOrderApproved?: (orderId: string, approvedAt: string) => void;
  onOrderCompleted?: (orderId: string, completedAt: string) => void;
  onOrderRejected?: (orderId: string) => void;
  onOrderPaid?: (orderId: string, paidAt: string) => void;
}

function getExpiryLabel(expiresAt: string | null): string | null {
  if (!expiresAt) return null;
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (days <= 0) return "Expires today";
  return `${days}d left`;
}

function getStatusBadge(order: AdminOrderItem) {
  if (order.is_paid) {
    return <StatusBadge label="Paid" variant="success" />;
  }
  if (order.status === "rejected") {
    const label =
      order.rejected_phase === 2
        ? "Phase 2 Rejected"
        : order.rejected_phase === 1
          ? "Phase 1 Rejected"
          : "Rejected";
    return <StatusBadge label={label} variant="destructive" />;
  }
  if (order.status === "completed") {
    return <StatusBadge label="Completed" variant="success" />;
  }
  if (order.status === "approved") {
    return <StatusBadge label="Approved Phase 1" variant="info" />;
  }
  return <StatusBadge label="Pending" variant="warning" />;
}

export default function AdminOrdersQueue({
  initialOrders,
  emptyTitle,
  emptyDescription,
  showStatusFilter = false,
  removeOnApprove = false,
  removeOnComplete = false,
  hideBuyerContact = false,
  enableMarkPaid = false,
  removeOnPaid = false,
  showExpiry = false,
  showSortControl = false,
  onOrderApproved,
  onOrderCompleted,
  onOrderRejected,
  onOrderPaid,
}: AdminOrdersQueueProps) {
  const router = useRouter();
  const [orders, setOrders] = useState<AdminOrderItem[]>(initialOrders);

  useEffect(() => {
    setOrders(initialOrders);
  }, [initialOrders]);
  const [search, setSearch] = useState("");
  const [brandFilter, setBrandFilter] = useState("");
  const [productFilter, setProductFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | OrderStatus>("");
  const [sortBy, setSortBy] = useState<"latest" | "date" | "near_expiry">(
    "latest"
  );
  const [selectedOrder, setSelectedOrder] = useState<AdminOrderItem | null>(
    null
  );
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3000);
  };

  const brandNames = useMemo(() => {
    return Array.from(new Set(orders.map((o) => o.brand_name))).sort((a, b) =>
      a.localeCompare(b)
    );
  }, [orders]);

  const productNames = useMemo(() => {
    const source = brandFilter
      ? orders.filter((o) => o.brand_name === brandFilter)
      : orders;
    return Array.from(
      new Set(source.map((o) => o.product_wanted_name))
    ).sort((a, b) => a.localeCompare(b));
  }, [orders, brandFilter]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...orders]
      .filter((order) => {
        if (brandFilter && order.brand_name !== brandFilter) return false;
        if (productFilter && order.product_wanted_name !== productFilter)
          return false;
        if (statusFilter && order.status !== statusFilter) return false;
        if (!q) return true;
        return (
          order.asin.toLowerCase().includes(q) ||
          (order.order_number ?? "").toLowerCase().includes(q) ||
          order.brand_name.toLowerCase().includes(q) ||
          order.product_ordered_name.toLowerCase().includes(q) ||
          order.product_wanted_name.toLowerCase().includes(q) ||
          order.profile_name.toLowerCase().includes(q) ||
          (!hideBuyerContact &&
            (order.buyer_email ?? "").toLowerCase().includes(q)) ||
          (order.buyer_name ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === "date") {
          return (a.submitted_at ?? "").localeCompare(b.submitted_at ?? "");
        }
        if (sortBy === "near_expiry") {
          const aExp = a.expires_at
            ? Date.parse(a.expires_at)
            : Number.POSITIVE_INFINITY;
          const bExp = b.expires_at
            ? Date.parse(b.expires_at)
            : Number.POSITIVE_INFINITY;
          if (aExp !== bExp) return aExp - bExp;
          return (a.submitted_at ?? "").localeCompare(b.submitted_at ?? "");
        }
        return (b.submitted_at ?? "").localeCompare(a.submitted_at ?? "");
      });
  }, [
    orders,
    search,
    brandFilter,
    productFilter,
    statusFilter,
    hideBuyerContact,
    sortBy,
  ]);

  const handleApproved = (orderId: string, approvedAt: string) => {
    setOrders((prev) =>
      removeOnApprove
        ? prev.filter((o) => o.id !== orderId)
        : prev.map((o) =>
            o.id === orderId
              ? { ...o, status: "approved", approved_at: approvedAt }
              : o
          )
    );
    setSelectedOrder(null);
    onOrderApproved?.(orderId, approvedAt);
    showToast("Order approved (Phase 1)");
    router.refresh();
  };

  const handleCompleted = (orderId: string, completedAt: string) => {
    setOrders((prev) =>
      removeOnComplete
        ? prev.filter((o) => o.id !== orderId)
        : prev.map((o) =>
            o.id === orderId
              ? { ...o, status: "completed", completed_at: completedAt }
              : o
          )
    );
    setSelectedOrder(null);
    onOrderCompleted?.(orderId, completedAt);
    showToast("Order marked completed");
    router.refresh();
  };

  const handleRejected = (orderId: string) => {
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    setSelectedOrder(null);
    onOrderRejected?.(orderId);
    showToast("Order rejected and removed");
    router.refresh();
  };

  const handlePaid = (orderId: string, paidAt: string) => {
    setOrders((prev) =>
      removeOnPaid
        ? prev.filter((o) => o.id !== orderId)
        : prev.map((o) =>
            o.id === orderId ? { ...o, is_paid: true, paid_at: paidAt } : o
          )
    );
    setSelectedOrder(null);
    onOrderPaid?.(orderId, paidAt);
    showToast("Order marked as Paid");
    router.refresh();
  };

  const handleExportCsv = () => {
    const headers = [
      "ASIN",
      "Order ID",
      "Brand",
      "Product Ordered",
      "Product Wanted",
      "Profile Name",
      "Buyer",
      "Amount (INR)",
      "Platform",
      "Deal Type",
      "Deliverables",
      "Manager",
      ...(hideBuyerContact ? [] : ["Contact"]),
      "Order Link",
      "Live Review Link",
      "Status",
      "Paid",
      "Date Added",
    ];
    downloadCsv(
      `buyer-orders-${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      filteredOrders.map((o) => [
        o.asin,
        o.order_number ?? "",
        o.brand_name,
        o.product_ordered_name,
        o.product_wanted_name,
        o.profile_name,
        hideBuyerContact
          ? o.buyer_name || o.profile_name
          : o.buyer_email || o.buyer_name || o.buyer_id,
        o.order_amount,
        o.platform_label,
        o.deal_type_label,
        o.deliverables ?? "",
        o.manager_label,
        ...(hideBuyerContact ? [] : [o.contact_number ?? ""]),
        o.order_link,
        o.live_review_link ?? "",
        o.status,
        o.is_paid ? "Yes" : "No",
        o.submitted_at,
      ])
    );
  };

  return (
    <div className="space-y-4">
      <Toast
        message={toast}
        tone="success"
        onDismiss={() => setToast(null)}
      />

      {/* Search & Brand / Product / Status / Sort Filters */}
      <div className="bg-surface rounded-lg border border-border p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
        <div
          className={showStatusFilter || showSortControl ? "" : "lg:col-span-2"}
        >
          <label
            htmlFor="queue-search-asin"
            className="block text-[12px] font-semibold uppercase tracking-[0.04em] text-muted mb-1.5"
          >
            Search
          </label>
          <Input
            id="queue-search-asin"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ASIN, product, or brand..."
            aria-label="Search by ASIN, product, or brand"
            leftIcon={<Search className="w-4 h-4" />}
          />
        </div>

        <div>
          <label
            htmlFor="queue-filter-brand"
            className="block text-[12px] font-semibold uppercase tracking-[0.04em] text-muted mb-1.5"
          >
            Brand
          </label>
          <Select
            id="queue-filter-brand"
            value={brandFilter}
            onChange={(e) => {
              setBrandFilter(e.target.value);
              setProductFilter("");
            }}
            aria-label="Filter by brand"
          >
            <option value="">All Brands</option>
            {brandNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label
            htmlFor="queue-filter-product"
            className="block text-[12px] font-semibold uppercase tracking-[0.04em] text-muted mb-1.5"
          >
            Product
          </label>
          <Select
            id="queue-filter-product"
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            aria-label="Filter by product"
          >
            <option value="">All Products</option>
            {productNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </Select>
        </div>

        {showStatusFilter && (
          <div>
            <label
              htmlFor="queue-filter-status"
              className="block text-[12px] font-semibold uppercase tracking-[0.04em] text-muted mb-1.5"
            >
              Status
            </label>
            <Select
              id="queue-filter-status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "" | OrderStatus)
              }
              aria-label="Filter by order status"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved Phase 1</option>
              <option value="completed">Completed</option>
            </Select>
          </div>
        )}

        {showSortControl && (
          <div>
            <label
              htmlFor="queue-sort-by"
              className="block text-[12px] font-semibold uppercase tracking-[0.04em] text-muted mb-1.5"
            >
              Sort By
            </label>
            <Select
              id="queue-sort-by"
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as "latest" | "date" | "near_expiry"
                )
              }
              aria-label="Sort orders"
            >
              <option value="latest">Latest First</option>
              <option value="date">Date (Oldest First)</option>
              <option value="near_expiry">Near Expiry (90-Day Timeline)</option>
            </Select>
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <Button
          variant="ghost"
          size="sm"
          disabled={filteredOrders.length === 0}
          onClick={handleExportCsv}
          className="border border-border"
        >
          <Download className="w-4 h-4" />
          Export CSV ({filteredOrders.length})
        </Button>
      </div>

      {filteredOrders.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="bg-surface rounded-lg border border-border overflow-hidden">
          {/* Mobile Stacked Cards */}
          <div className="md:hidden divide-y divide-border">
            {filteredOrders.map((order) => (
              <div key={order.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <AsinPill asin={order.asin} />
                    <p className="text-xs text-muted truncate">
                      <span className="font-bold text-foreground">
                        {order.brand_name}
                      </span>{" "}
                      · {order.product_wanted_name}
                    </p>
                  </div>
                  {getStatusBadge(order)}
                </div>

                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <dt className="text-faint">Profile</dt>
                    <dd className="font-medium text-foreground truncate">
                      {order.profile_name}
                    </dd>
                  </div>
                  <div className="text-right">
                    <dt className="text-faint">Amount</dt>
                    <dd className="font-semibold font-mono tabular-nums text-foreground">
                      {formatINR(order.order_amount)}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-faint">Buyer</dt>
                    <dd className="text-muted truncate">
                      {hideBuyerContact
                        ? order.buyer_name || "—"
                        : order.buyer_email || order.buyer_name || "—"}
                    </dd>
                  </div>
                </dl>

                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <div className="flex items-center gap-2 text-xs text-muted">
                    <span>{formatDate(order.submitted_at)}</span>
                    {showExpiry && getExpiryLabel(order.expires_at) && (
                      <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                        · {getExpiryLabel(order.expires_at)}
                      </span>
                    )}
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setSelectedOrder(order)}
                  >
                    <Eye className="w-3.5 h-3.5" /> Review
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop List Table */}
          <div className="hidden md:block overflow-x-auto max-h-[70vh] overflow-y-auto">
            <table className="min-w-full divide-y divide-border">
              <thead className="bg-surface-2 sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-3.5 text-left text-[12px] font-bold uppercase tracking-[0.04em] text-muted">
                    ASIN
                  </th>
                  <th className="px-4 py-3 text-left text-[12px] font-bold uppercase tracking-[0.04em] text-muted">
                    Brand / Product
                  </th>
                  <th className="px-4 py-3 text-left text-[12px] font-bold uppercase tracking-[0.04em] text-muted">
                    Buyer / Profile
                  </th>
                  <th className="px-4 py-3 text-right text-[12px] font-bold uppercase tracking-[0.04em] text-muted">
                    Amount
                  </th>
                  <th className="px-4 py-3 text-left text-[12px] font-bold uppercase tracking-[0.04em] text-muted">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-[12px] font-bold uppercase tracking-[0.04em] text-muted">
                    Date Added
                  </th>
                  <th className="px-4 py-3 text-right text-[12px] font-bold uppercase tracking-[0.04em] text-muted">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-surface">
                {filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="h-14 hover:bg-surface-2 transition-colors"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <AsinPill asin={order.asin} />
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <p className="font-bold text-foreground">
                        {order.brand_name}
                      </p>
                      <p className="text-xs text-muted">
                        {order.product_wanted_name}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <p className="font-medium text-foreground">
                        {order.profile_name}
                      </p>
                      {!hideBuyerContact && (order.buyer_email || (order.buyer_name && order.buyer_name !== order.profile_name)) && (
                        <p className="text-xs text-muted">
                          {order.buyer_email || order.buyer_name}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-semibold font-mono tabular-nums text-foreground">
                      {formatINR(order.order_amount)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        {getStatusBadge(order)}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-muted">
                      <p>{formatDate(order.submitted_at)}</p>
                      {showExpiry && getExpiryLabel(order.expires_at) && (
                        <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400 mt-0.5">
                          {getExpiryLabel(order.expires_at)}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedOrder(order)}
                      >
                        <Eye className="w-4 h-4" /> Review
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <OrderReviewModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onApproved={handleApproved}
        onCompleted={handleCompleted}
        onRejected={handleRejected}
        onPaid={handlePaid}
        hideBuyerContact={hideBuyerContact}
        enableMarkPaid={enableMarkPaid}
      />
    </div>
  );
}
