"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { updateOrderStatus } from "./actions";
import { ExternalLink, Eye, Filter, RefreshCw } from "lucide-react";

type OrderItem = {
  id: string;
  form_id: string;
  access_token: string;
  status: "pending" | "approved" | "rejected";
  answers: any;
  stage2: any;
  created_at: string;
  sheet_sync_status?: "pending" | "synced" | "failed";
  sheet_synced_at?: string | null;
  sheet_sync_error?: string | null;
};

function getSheetSyncBadge(status?: string) {
  if (status === "synced") {
    return <Badge variant="success">synced</Badge>;
  }
  if (status === "failed") {
    return <Badge variant="destructive">failed</Badge>;
  }
  return <Badge variant="warning">pending</Badge>;
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<OrderItem | null>(null);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [actionLoading, setActionLoading] = useState(false);
  const [resyncLoading, setResyncLoading] = useState(false);
  const supabase = createClient();

  const fetchOrders = async () => {
    setLoading(true);
    let query = supabase.from("orders").select("*").order("created_at", { ascending: false });

    if (statusFilter !== "all") {
      query = query.eq("status", statusFilter);
    }

    const { data, error } = await query;
    if (!error && data) {
      setOrders(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchOrders();
  }, [statusFilter]);

  const handleUpdateStatus = async (orderId: string, newStatus: "approved" | "rejected") => {
    setActionLoading(true);
    const res = await updateOrderStatus(orderId, newStatus);

    if (res.success) {
      const updatedFields = {
        status: newStatus,
        sheet_sync_status: res.sheet_sync_status,
        sheet_sync_error: res.sheet_sync_error ?? null,
      };
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, ...updatedFields } : o))
      );
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder({ ...selectedOrder, ...updatedFields });
      }
    }
    setActionLoading(false);
  };

  const handleResync = async (orderId: string) => {
    setResyncLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/resync`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && data.sheet_sync_status) {
        const updatedFields = {
          sheet_sync_status: data.sheet_sync_status,
          sheet_sync_error: data.error ?? null,
        };
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, ...updatedFields } : o))
        );
        if (selectedOrder && selectedOrder.id === orderId) {
          setSelectedOrder({ ...selectedOrder, ...updatedFields });
        }
        await fetchOrders();
      }
    } finally {
      setResyncLoading(false);
    }
  };

  const loadSignedUrl = async (storagePath: string) => {
    if (!storagePath || signedUrls[storagePath]) return;

    try {
      const res = await fetch("/api/admin/signed-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storagePath }),
      });
      const data = await res.json();
      if (data.signedUrl) {
        setSignedUrls((prev) => ({ ...prev, [storagePath]: data.signedUrl }));
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-lg shadow border border-gray-200">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Orders Approval Queue</h1>
          <p className="text-sm text-gray-600 mt-1">Review submitted orders and approve to unlock Stage 2.</p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-gray-500 flex-shrink-0" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="block w-full sm:w-auto pl-3 pr-10 py-2 text-base border border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden border border-gray-200">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center text-gray-500">No orders found matching the filter.</div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-gray-200">
              {orders.map((order) => {
                const statusColors = {
                  pending: "bg-amber-100 text-amber-800",
                  approved: "bg-green-100 text-green-800",
                  rejected: "bg-red-100 text-red-800",
                };
                return (
                  <div key={order.id} className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-mono font-semibold text-indigo-600 truncate">
                        {order.form_id}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {getSheetSyncBadge(order.sheet_sync_status)}
                        <span
                          className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${statusColors[order.status]}`}
                        >
                          {order.status}
                        </span>
                      </div>
                    </div>
                    <div className="text-sm font-medium text-gray-900">
                      {order.answers?.profile_name || "N/A"}{" "}
                      <span className="text-gray-500 font-normal">
                        ({order.answers?.brand || "N/A"})
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs text-gray-500">
                        {new Date(order.created_at).toLocaleDateString()}
                      </span>
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="text-indigo-600 hover:text-indigo-900 inline-flex items-center text-sm font-medium"
                      >
                        <Eye className="w-4 h-4 mr-1" /> Review
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Form ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Profile Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Brand</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sheet sync</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Submitted</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {orders.map((order) => {
                    const statusColors = {
                      pending: "bg-amber-100 text-amber-800",
                      approved: "bg-green-100 text-green-800",
                      rejected: "bg-red-100 text-red-800",
                    };
                    return (
                      <tr key={order.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-mono font-semibold text-indigo-600">
                          {order.form_id}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {order.answers?.profile_name || "N/A"}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {order.answers?.brand || "N/A"}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${statusColors[order.status]}`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          {getSheetSyncBadge(order.sheet_sync_status)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(order.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <button
                            onClick={() => setSelectedOrder(order)}
                            className="text-indigo-600 hover:text-indigo-900 inline-flex items-center"
                          >
                            <Eye className="w-4 h-4 mr-1" /> Review
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-6 shadow-xl">
            <div className="flex justify-between items-center border-b pb-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Order Review</h2>
                <p className="text-xs text-gray-500 font-mono">ID: {selectedOrder.id}</p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="text-gray-400 hover:text-gray-600 font-bold text-xl"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-sm">
              <div>
                <span className="font-semibold text-gray-700">Form ID:</span> {selectedOrder.form_id}
              </div>
              <div>
                <span className="font-semibold text-gray-700">Status:</span>{" "}
                <span className="uppercase font-bold text-indigo-600">{selectedOrder.status}</span>
              </div>
              <div>
                <span className="font-semibold text-gray-700">Submitted By:</span> {selectedOrder.answers?.your_name}
              </div>
              <div>
                <span className="font-semibold text-gray-700">Profile Name:</span> {selectedOrder.answers?.profile_name}
              </div>
              <div>
                <span className="font-semibold text-gray-700">Brand:</span> {selectedOrder.answers?.brand}
              </div>
              <div>
                <span className="font-semibold text-gray-700">Product Ordered:</span> {selectedOrder.answers?.product_ordered}
              </div>
              <div>
                <span className="font-semibold text-gray-700">Product Wanted:</span> {selectedOrder.answers?.product_wanted}
              </div>
              <div>
                <span className="font-semibold text-gray-700">ASIN:</span> {selectedOrder.answers?.asin}
              </div>
              <div>
                <span className="font-semibold text-gray-700">Platform:</span> {selectedOrder.answers?.platform}
              </div>
              <div>
                <span className="font-semibold text-gray-700">Deal Type:</span> {selectedOrder.answers?.deal_type}
              </div>
              <div>
                <span className="font-semibold text-gray-700">Order Amount:</span> ${selectedOrder.answers?.order_amount}
              </div>
              <div>
                <span className="font-semibold text-gray-700">Manager:</span> {selectedOrder.answers?.manager}
              </div>
              <div>
                <span className="font-semibold text-gray-700">Contact Number:</span> {selectedOrder.answers?.contact_number}
              </div>
              <div className="sm:col-span-2">
                <span className="font-semibold text-gray-700">Sheet Sync:</span>{" "}
                {getSheetSyncBadge(selectedOrder.sheet_sync_status)}
                {selectedOrder.sheet_sync_error && (
                  <p className="mt-1 text-xs text-red-600 break-words">
                    {selectedOrder.sheet_sync_error}
                  </p>
                )}
              </div>
              <div className="sm:col-span-2 break-all">
                <span className="font-semibold text-gray-700">Order Link:</span>{" "}
                <a href={selectedOrder.answers?.order_link} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline inline-flex items-center break-all">
                  {selectedOrder.answers?.order_link} <ExternalLink className="w-3 h-3 ml-1 flex-shrink-0" />
                </a>
              </div>
            </div>

            {/* Stage 1 Screenshot */}
            <div className="space-y-2 border-t pt-4">
              <h3 className="font-semibold text-gray-900">Order ID Screenshot (Stage 1)</h3>
              {selectedOrder.answers?.order_id_screenshot ? (
                <div>
                  {!signedUrls[selectedOrder.answers.order_id_screenshot] ? (
                    <button
                      onClick={() => loadSignedUrl(selectedOrder.answers.order_id_screenshot)}
                      className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-xs font-medium rounded text-gray-800"
                    >
                      Load Screenshot Securely
                    </button>
                  ) : (
                    <div className="space-y-2">
                      <img
                        src={signedUrls[selectedOrder.answers.order_id_screenshot]}
                        alt="Order ID Screenshot"
                        className="max-h-64 rounded border object-contain"
                      />
                      <a
                        href={signedUrls[selectedOrder.answers.order_id_screenshot]}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-indigo-600 hover:underline block"
                      >
                        Open full size in new tab ↗
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No screenshot provided.</p>
              )}
            </div>

            {/* Stage 2 Details if submitted */}
            {selectedOrder.stage2 && (
              <div className="space-y-4 border-t pt-4">
                <h3 className="font-semibold text-gray-900">Stage 2 (Post-Delivery) Details</h3>
                <div className="grid grid-cols-1 gap-2 text-sm">
                  <div>
                    <span className="font-semibold text-gray-700">Live Review Link:</span>{" "}
                    <a href={selectedOrder.stage2.live_review_link} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline">
                      {selectedOrder.stage2.live_review_link}
                    </a>
                  </div>
                </div>
              </div>
            )}

            {/* Approval Actions */}
            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 border-t pt-4">
              <button
                onClick={() => setSelectedOrder(null)}
                className="w-full sm:w-auto px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                Close
              </button>
              <button
                disabled={resyncLoading}
                onClick={() => handleResync(selectedOrder.id)}
                className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 border border-indigo-300 text-sm font-medium rounded-md text-indigo-700 bg-white hover:bg-indigo-50 disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 mr-1.5 ${resyncLoading ? "animate-spin" : ""}`} />
                {resyncLoading ? "Resyncing..." : "Resync to sheet"}
              </button>
              {selectedOrder.status !== "rejected" && (
                <button
                  disabled={actionLoading}
                  onClick={() => handleUpdateStatus(selectedOrder.id, "rejected")}
                  className="w-full sm:w-auto px-4 py-2 border border-red-300 text-sm font-medium rounded-md text-red-700 bg-white hover:bg-red-50"
                >
                  Reject Order
                </button>
              )}
              {selectedOrder.status !== "approved" && (
                <button
                  disabled={actionLoading}
                  onClick={() => handleUpdateStatus(selectedOrder.id, "approved")}
                  className="w-full sm:w-auto px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
                >
                  Approve Order (Unlocks Stage 2)
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
