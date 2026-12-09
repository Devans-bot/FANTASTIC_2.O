"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Download, Eye, Search, X } from "lucide-react";
import OrderReviewModal from "@/components/admin/orders/OrderReviewModal";
import EmptyState from "@/components/common/EmptyState";
import StatusBadge from "@/components/common/StatusBadge";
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
}

function getStatusBadge(status: OrderStatus) {
  if (status === "completed") {
    return <StatusBadge label="Completed" variant="success" />;
  }
  if (status === "approved") {
    return <StatusBadge label="Approved Phase 1" variant="default" />;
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
}: AdminOrdersQueueProps) {
  const [orders, setOrders] = useState<AdminOrderItem[]>(initialOrders);
  const [search, setSearch] = useState("");
  const [brandFilter, setBrandFilter] = useState("");
  const [productFilter, setProductFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | OrderStatus>("");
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
      .sort((a, b) => (b.submitted_at ?? "").localeCompare(a.submitted_at ?? ""))
      .filter((order) => {
        if (brandFilter && order.brand_name !== brandFilter) return false;
        if (productFilter && order.product_wanted_name !== productFilter)
          return false;
        if (statusFilter && order.status !== statusFilter) return false;
        if (!q) return true;
        return (
          order.asin.toLowerCase().includes(q) ||
          order.brand_name.toLowerCase().includes(q) ||
          order.product_wanted_name.toLowerCase().includes(q) ||
          order.profile_name.toLowerCase().includes(q) ||
          (order.buyer_email ?? "").toLowerCase().includes(q) ||
          (order.buyer_name ?? "").toLowerCase().includes(q)
        );
      });
  }, [orders, search, brandFilter, productFilter, statusFilter]);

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
    showToast("Order approved (Phase 1)");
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
    showToast("Order marked completed");
  };

  const handleRejected = (orderId: string) => {
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    setSelectedOrder(null);
    showToast("Order rejected and removed");
  };

  const handleExportCsv = () => {
    downloadCsv(
      `buyer-orders-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "ASIN",
        "Brand",
        "Product Ordered",
        "Product Wanted",
        "Profile Name",
        "Buyer",
        "Amount (INR)",
        "Platform",
        "Deal Type",
        "Manager",
        "Contact",
        "Order Link",
        "Live Review Link",
        "Status",
        "Date Added",
      ],
      filteredOrders.map((o) => [
        o.asin,
        o.brand_name,
        o.product_ordered_name,
        o.product_wanted_name,
        o.profile_name,
        o.buyer_email || o.buyer_name || o.buyer_id,
        o.order_amount,
        o.platform_label,
        o.deal_type_label,
        o.manager_label,
        o.contact_number,
        o.order_link,
        o.live_review_link ?? "",
        o.status,
        o.submitted_at,
      ])
    );
  };

  return (
    <div className="space-y-4">
      {toast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-lg bg-gray-900 text-white px-4 py-2.5 text-sm shadow-lg"
        >
          <CheckCircle2 className="w-4 h-4 text-green-400" />
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss toast"
            className="text-gray-400 hover:text-white ml-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Search & Brand / Product / Status Filters */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className={showStatusFilter ? "" : "lg:col-span-2"}>
          <label
            htmlFor="queue-search-asin"
            className="block text-xs font-medium uppercase tracking-wide text-gray-500 mb-1"
          >
            Search ASIN
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="queue-search-asin"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ASIN..."
              aria-label="Search by ASIN"
              className="w-full rounded-md border border-gray-300 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="queue-filter-brand"
            className="block text-xs font-medium uppercase tracking-wide text-gray-500 mb-1"
          >
            Brand
          </label>
          <select
            id="queue-filter-brand"
            value={brandFilter}
            onChange={(e) => {
              setBrandFilter(e.target.value);
              setProductFilter("");
            }}
            aria-label="Filter by brand"
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">All Brands</option>
            {brandNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="queue-filter-product"
            className="block text-xs font-medium uppercase tracking-wide text-gray-500 mb-1"
          >
            Product
          </label>
          <select
            id="queue-filter-product"
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            aria-label="Filter by product"
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">All Products</option>
            {productNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        {showStatusFilter && (
          <div>
            <label
              htmlFor="queue-filter-status"
              className="block text-xs font-medium uppercase tracking-wide text-gray-500 mb-1"
            >
              Status
            </label>
            <select
              id="queue-filter-status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "" | OrderStatus)
              }
              aria-label="Filter by order status"
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved Phase 1</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={filteredOrders.length === 0}
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-40"
        >
          <Download className="w-4 h-4" />
          Export CSV ({filteredOrders.length})
        </button>
      </div>

      {filteredOrders.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
          {/* Mobile List */}
          <div className="md:hidden divide-y divide-gray-200">
            {filteredOrders.map((order) => (
              <div key={order.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono font-bold text-sm text-gray-900">
                      {order.asin}
                    </p>
                    <p className="text-xs text-gray-600">
                      {order.brand_name} · {order.product_wanted_name}
                    </p>
                  </div>
                  {getStatusBadge(order.status)}
                </div>

                <div className="text-xs text-gray-600 space-y-1">
                  <p>
                    <span className="text-gray-500">Profile:</span>{" "}
                    <span className="font-medium text-gray-900">
                      {order.profile_name}
                    </span>
                  </p>
                  <p>
                    <span className="text-gray-500">Buyer:</span>{" "}
                    {order.buyer_email || order.buyer_name || "—"}
                  </p>
                  <p>
                    <span className="text-gray-500">Amount:</span>{" "}
                    <span className="font-semibold text-gray-900">
                      {formatINR(order.order_amount)}
                    </span>
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                  <span className="text-xs text-gray-500">
                    {formatDate(order.submitted_at)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(order)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800"
                  >
                    <Eye className="w-3.5 h-3.5" /> Review
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop List Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                    ASIN
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Brand / Product
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Buyer / Profile
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Amount
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Date Added
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-sm font-semibold text-gray-900">
                      {order.asin}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <p className="font-medium text-gray-900">
                        {order.brand_name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {order.product_wanted_name}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <p className="font-medium text-gray-900">
                        {order.profile_name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {order.buyer_email || order.buyer_name || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-semibold text-gray-900">
                      {formatINR(order.order_amount)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {getStatusBadge(order.status)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-500">
                      {formatDate(order.submitted_at)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800"
                      >
                        <Eye className="w-4 h-4" /> Review
                      </button>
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
      />
    </div>
  );
}
