"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Eye,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import OrderReviewModal from "@/components/admin/orders/OrderReviewModal";
import EmptyState from "@/components/common/EmptyState";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { AsinPill } from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Toast } from "@/components/ui/toast";
import { formatDate, formatINR } from "@/lib/format";
import {
  createManager,
  fetchOrdersByManagerId,
  removeManager,
  restoreManager,
  type ManagerWithCount,
} from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/client";
import type { AdminOrderItem, OrderStatus } from "@/types/db";

interface ManagerManagerProps {
  initialManagers: ManagerWithCount[];
  hideBuyerContact?: boolean;
}

function getOrderStatusBadge(order: AdminOrderItem) {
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
  const status: OrderStatus = order.status;
  if (status === "completed") {
    return <StatusBadge label="Completed" variant="success" />;
  }
  if (status === "approved") {
    return <StatusBadge label="Approved Phase 1" variant="info" />;
  }
  return <StatusBadge label="Pending" variant="warning" />;
}

export default function ManagerManager({
  initialManagers,
  hideBuyerContact = false,
}: ManagerManagerProps) {
  const supabase = useMemo(() => createClient(), []);
  const [managers, setManagers] = useState<ManagerWithCount[]>(initialManagers);
  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  // Add modal
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Remove modal
  const [removeTarget, setRemoveTarget] = useState<ManagerWithCount | null>(
    null
  );
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  // Linked orders modal
  const [selectedManager, setSelectedManager] =
    useState<ManagerWithCount | null>(null);
  const [linkedOrders, setLinkedOrders] = useState<AdminOrderItem[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [reviewOrder, setReviewOrder] = useState<AdminOrderItem | null>(null);

  // Linked orders filter & sort state
  const [orderSearch, setOrderSearch] = useState("");
  const [orderBrandFilter, setOrderBrandFilter] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("");
  const [orderSortBy, setOrderSortBy] = useState<
    "latest" | "oldest" | "amount_desc" | "amount_asc" | "near_expiry"
  >("latest");

  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  useEffect(() => {
    setManagers(initialManagers);
  }, [initialManagers]);

  useEffect(() => {
    if (!selectedManager) return;
    let cancelled = false;
    setLoadingOrders(true);
    setOrdersError(null);
    setLinkedOrders([]);
    setOrderSearch("");
    setOrderBrandFilter("");
    setOrderStatusFilter("");
    setOrderSortBy("latest");

    async function load() {
      if (!selectedManager) return;
      const { data, error } = await fetchOrdersByManagerId(
        supabase,
        selectedManager.id,
        { includeBuyerContact: !hideBuyerContact }
      );
      if (cancelled) return;
      if (error) {
        setOrdersError(error);
      } else {
        setLinkedOrders(data);
      }
      setLoadingOrders(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [selectedManager, supabase, hideBuyerContact]);

  const activeCount = useMemo(
    () => managers.filter((m) => !m.is_hidden).length,
    [managers]
  );
  const archivedCount = useMemo(
    () => managers.filter((m) => m.is_hidden).length,
    [managers]
  );

  const visibleManagers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return managers.filter((m) => {
      if (!showArchived && m.is_hidden) return false;
      if (showArchived && !m.is_hidden) return false;
      if (!q) return true;
      return m.label.toLowerCase().includes(q);
    });
  }, [managers, search, showArchived]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    setAdding(true);

    const { data, error } = await createManager(supabase, newName, managers);
    setAdding(false);

    if (error || !data) {
      setAddError(error ?? "Failed to add manager.");
      return;
    }

    setManagers((prev) => [...prev, data]);
    setAddOpen(false);
    setNewName("");
    showToast(`Added manager "${data.label}" to Buyer dropdown.`);
  };

  const handleRemove = async () => {
    if (!removeTarget) return;
    setRemoveError(null);
    setRemoving(true);

    const { mode, error } = await removeManager(supabase, removeTarget.id);
    setRemoving(false);

    if (error || !mode) {
      setRemoveError(error ?? "Failed to remove manager.");
      return;
    }

    if (mode === "deleted") {
      setManagers((prev) => prev.filter((m) => m.id !== removeTarget.id));
      showToast(`Removed "${removeTarget.label}".`);
    } else {
      setManagers((prev) =>
        prev.map((m) =>
          m.id === removeTarget.id ? { ...m, is_hidden: true } : m
        )
      );
      showToast(
        `"${removeTarget.label}" removed from Buyer dropdown (archived to keep existing orders intact).`
      );
    }

    setRemoveTarget(null);
  };

  const handleRestore = async (manager: ManagerWithCount) => {
    const { error } = await restoreManager(supabase, manager.id);
    if (error) {
      showToast(`Failed to restore: ${error}`);
      return;
    }
    setManagers((prev) =>
      prev.map((m) => (m.id === manager.id ? { ...m, is_hidden: false } : m))
    );
    showToast(`Restored "${manager.label}" to Buyer dropdown.`);
  };

  const orderBrandOptions = useMemo(() => {
    return Array.from(new Set(linkedOrders.map((o) => o.brand_name))).sort(
      (a, b) => a.localeCompare(b)
    );
  }, [linkedOrders]);

  const filteredLinkedOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return [...linkedOrders]
      .filter((order) => {
        if (orderBrandFilter && order.brand_name !== orderBrandFilter) {
          return false;
        }
        if (orderStatusFilter) {
          if (orderStatusFilter === "paid" && !order.is_paid) return false;
          if (
            orderStatusFilter === "completed_unpaid" &&
            !(order.status === "completed" && !order.is_paid)
          ) {
            return false;
          }
          if (orderStatusFilter === "pending" && order.status !== "pending") {
            return false;
          }
          if (orderStatusFilter === "approved" && order.status !== "approved") {
            return false;
          }
          if (
            orderStatusFilter === "rejected_p1" &&
            !(order.status === "rejected" && order.rejected_phase !== 2)
          ) {
            return false;
          }
          if (
            orderStatusFilter === "rejected_p2" &&
            !(order.status === "rejected" && order.rejected_phase === 2)
          ) {
            return false;
          }
        }
        if (!q) return true;
        return (
          order.asin.toLowerCase().includes(q) ||
          order.brand_name.toLowerCase().includes(q) ||
          order.product_ordered_name.toLowerCase().includes(q) ||
          order.product_wanted_name.toLowerCase().includes(q) ||
          order.profile_name.toLowerCase().includes(q) ||
          (order.buyer_name ?? "").toLowerCase().includes(q) ||
          (!hideBuyerContact &&
            (order.buyer_email ?? "").toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (orderSortBy === "oldest") {
          return (a.submitted_at ?? "").localeCompare(b.submitted_at ?? "");
        }
        if (orderSortBy === "amount_desc") {
          return b.order_amount - a.order_amount;
        }
        if (orderSortBy === "amount_asc") {
          return a.order_amount - b.order_amount;
        }
        if (orderSortBy === "near_expiry") {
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
    linkedOrders,
    orderSearch,
    orderBrandFilter,
    orderStatusFilter,
    orderSortBy,
    hideBuyerContact,
  ]);

  const hasOrderFilters = Boolean(
    orderSearch.trim() ||
      orderBrandFilter ||
      orderStatusFilter ||
      orderSortBy !== "latest"
  );

  const linkedTotalAmount = useMemo(
    () => filteredLinkedOrders.reduce((sum, o) => sum + o.order_amount, 0),
    [filteredLinkedOrders]
  );

  return (
    <div className="space-y-6">
      <Toast message={toast} tone="success" onDismiss={() => setToast(null)} />

      {/* Top Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1 rounded-lg bg-surface-2 p-1 border border-border">
            <button
              type="button"
              onClick={() => setShowArchived(false)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                !showArchived
                  ? "bg-surface text-foreground border border-border shadow-sm"
                  : "text-muted hover:text-foreground"
              }`}
            >
              Active ({activeCount})
            </button>
            {archivedCount > 0 && (
              <button
                type="button"
                onClick={() => setShowArchived(true)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  showArchived
                    ? "bg-surface text-foreground border border-border shadow-sm"
                    : "text-muted hover:text-foreground"
                }`}
              >
                Removed / Archived ({archivedCount})
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="sm:w-64">
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search manager or MN code..."
              leftIcon={<Search className="w-4 h-4" />}
            />
          </div>

          <Button
            variant="primary"
            onClick={() => {
              setAddError(null);
              setNewName("");
              setAddOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            Add Manager
          </Button>
        </div>
      </div>

      {/* Manager List */}
      {visibleManagers.length === 0 ? (
        <EmptyState
          title={
            showArchived ? "No archived managers" : "No managers added yet"
          }
          description={
            showArchived
              ? "Removed managers that had linked orders appear here."
              : "Add a manager to display them in the Buyer order form dropdown."
          }
        />
      ) : (
        <div className="bg-surface rounded-lg border border-border overflow-hidden">
          <div className="divide-y divide-border">
            {visibleManagers.map((manager) => (
              <div
                key={manager.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-2/60 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setSelectedManager(manager)}
                  className="flex items-center gap-3 text-left min-w-0 flex-1 group focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
                >
                  <div className="w-9 h-9 rounded-full bg-accent-soft text-accent flex items-center justify-center flex-shrink-0 border border-border">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-foreground group-hover:text-accent transition-colors truncate">
                        {manager.label}
                      </p>
                      {manager.is_hidden && (
                        <StatusBadge label="Hidden from Buyers" variant="neutral" />
                      )}
                    </div>
                    <p className="text-xs text-muted mt-0.5">
                      {manager.order_count}{" "}
                      {manager.order_count === 1 ? "linked order" : "linked orders"}{" "}
                      · Click to view orders
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-faint group-hover:text-foreground flex-shrink-0 hidden sm:block" />
                </button>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setSelectedManager(manager)}
                    className="flex-1 sm:flex-initial"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Orders ({manager.order_count})
                  </Button>

                  {manager.is_hidden ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleRestore(manager)}
                      className="flex-1 sm:flex-initial"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Restore
                    </Button>
                  ) : (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        setRemoveError(null);
                        setRemoveTarget(manager);
                      }}
                      className="flex-1 sm:flex-initial"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Manager Modal */}
      <Dialog
        open={addOpen}
        onClose={() => !adding && setAddOpen(false)}
        disableEscape={adding}
        labelledBy="add-manager-title"
        className="max-w-md overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2
            id="add-manager-title"
            className="text-base font-semibold text-foreground"
          >
            Add Manager
          </h2>
          <button
            type="button"
            disabled={adding}
            onClick={() => setAddOpen(false)}
            aria-label="Close modal"
            className="text-muted hover:text-foreground p-1 rounded-sm hover:bg-surface-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleAdd} className="p-6 space-y-4">
          {addError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-3.5 py-2.5 text-sm text-danger"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{addError}</span>
            </div>
          )}

          <FormField id="manager-name" label="Manager Name" required>
            <Input
              id="manager-name"
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Priya Sharma"
            />
          </FormField>

          <div className="rounded-md bg-surface-2 border border-border px-3.5 py-2.5 text-xs text-muted space-y-1">
            <p>
              A unique random code (e.g. <span className="font-mono font-semibold text-foreground">MN98</span>) is
              automatically appended.
            </p>
            <p>
              Buyer dropdown preview:{" "}
              <span className="font-semibold text-foreground">
                {newName.trim() ? `${newName.trim()} - MN##` : "Name - MN##"}
              </span>
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={adding}
              onClick={() => setAddOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={adding}>
              {!adding && <CheckCircle2 className="w-4 h-4" />}
              {adding ? "Adding..." : "Add Manager"}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Remove Manager Confirmation Modal */}
      <Dialog
        open={Boolean(removeTarget)}
        onClose={() => !removing && setRemoveTarget(null)}
        disableEscape={removing}
        labelledBy="remove-manager-title"
        className="max-w-md overflow-hidden"
      >
        <div className="p-6 space-y-4">
          <h2
            id="remove-manager-title"
            className="text-base font-semibold text-foreground"
          >
            Remove Manager?
          </h2>

          {removeError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-3.5 py-2.5 text-sm text-danger"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{removeError}</span>
            </div>
          )}

          <p className="text-sm text-muted">
            Remove{" "}
            <span className="font-semibold text-foreground">
              {removeTarget?.label}
            </span>{" "}
            from the Buyer manager dropdown?
            {removeTarget && removeTarget.order_count > 0 && (
              <>
                {" "}
                Because this manager has{" "}
                <strong>{removeTarget.order_count}</strong> linked{" "}
                {removeTarget.order_count === 1 ? "order" : "orders"}, they will
                be hidden from buyers and archived so past orders stay intact.
              </>
            )}
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={removing}
              onClick={() => setRemoveTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={removing}
              onClick={handleRemove}
            >
              Remove Manager
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Linked Orders Modal */}
      <Dialog
        open={Boolean(selectedManager)}
        onClose={() => setSelectedManager(null)}
        disableEscape={Boolean(reviewOrder)}
        labelledBy="manager-orders-title"
        className="max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-border flex-shrink-0">
          <div>
            <h2
              id="manager-orders-title"
              className="text-base font-semibold text-foreground"
            >
              {selectedManager?.label}
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Orders where buyers selected this manager ·{" "}
              <span className="font-semibold text-foreground">
                {filteredLinkedOrders.length}
              </span>
              {filteredLinkedOrders.length !== linkedOrders.length
                ? ` of ${linkedOrders.length}`
                : ""}{" "}
              {linkedOrders.length === 1 ? "order" : "orders"}
              {filteredLinkedOrders.length > 0 && (
                <>
                  {" "}
                  · Total{" "}
                  <span className="font-mono font-semibold text-foreground">
                    {formatINR(linkedTotalAmount)}
                  </span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedManager(null)}
            aria-label="Close modal"
            className="text-muted hover:text-foreground p-1.5 rounded-sm hover:bg-surface-2"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {loadingOrders ? (
            <div className="flex items-center justify-center gap-2 text-sm text-muted py-10">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading linked orders...
            </div>
          ) : ordersError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-4 py-3 text-sm text-danger"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>Failed to load linked orders: {ordersError}</span>
            </div>
          ) : linkedOrders.length === 0 ? (
            <EmptyState
              title="No linked orders yet"
              description="Orders submitted by buyers selecting this manager will appear here."
            />
          ) : (
            <div className="space-y-4">
              {/* Filter & Sort Controls */}
              <div className="rounded-lg border border-border bg-surface-2/50 p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                <div>
                  <label
                    htmlFor="manager-order-search"
                    className="block text-[11px] font-semibold uppercase tracking-[0.04em] text-muted mb-1"
                  >
                    Search
                  </label>
                  <Input
                    id="manager-order-search"
                    type="search"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search by ASIN, product, or brand..."
                    leftIcon={<Search className="w-3.5 h-3.5" />}
                  />
                </div>

                <div>
                  <label
                    htmlFor="manager-order-brand"
                    className="block text-[11px] font-semibold uppercase tracking-[0.04em] text-muted mb-1"
                  >
                    Brand
                  </label>
                  <Select
                    id="manager-order-brand"
                    value={orderBrandFilter}
                    onChange={(e) => setOrderBrandFilter(e.target.value)}
                  >
                    <option value="">All Brands</option>
                    {orderBrandOptions.map((brand) => (
                      <option key={brand} value={brand}>
                        {brand}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label
                    htmlFor="manager-order-status"
                    className="block text-[11px] font-semibold uppercase tracking-[0.04em] text-muted mb-1"
                  >
                    Status
                  </label>
                  <Select
                    id="manager-order-status"
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value)}
                  >
                    <option value="">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved Phase 1</option>
                    <option value="completed_unpaid">Completed (Unpaid)</option>
                    <option value="paid">Paid</option>
                    <option value="rejected_p1">Phase 1 Rejected</option>
                    <option value="rejected_p2">Phase 2 Rejected</option>
                  </Select>
                </div>

                <div>
                  <label
                    htmlFor="manager-order-sort"
                    className="block text-[11px] font-semibold uppercase tracking-[0.04em] text-muted mb-1"
                  >
                    Sort By
                  </label>
                  <Select
                    id="manager-order-sort"
                    value={orderSortBy}
                    onChange={(e) =>
                      setOrderSortBy(
                        e.target.value as
                          | "latest"
                          | "oldest"
                          | "amount_desc"
                          | "amount_asc"
                          | "near_expiry"
                      )
                    }
                  >
                    <option value="latest">Latest First</option>
                    <option value="oldest">Date (Oldest First)</option>
                    <option value="amount_desc">Amount: High to Low</option>
                    <option value="amount_asc">Amount: Low to High</option>
                    <option value="near_expiry">Near Expiry (90d)</option>
                  </Select>
                </div>
              </div>

              {hasOrderFilters && (
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setOrderSearch("");
                      setOrderBrandFilter("");
                      setOrderStatusFilter("");
                      setOrderSortBy("latest");
                    }}
                  >
                    Reset filters
                  </Button>
                </div>
              )}

              {filteredLinkedOrders.length === 0 ? (
                <EmptyState
                  title="No matching orders"
                  description="Try clearing or adjusting your filters."
                />
              ) : (
                <div className="rounded-lg border border-border overflow-hidden">
                  {/* Mobile Cards */}
                  <div className="md:hidden divide-y divide-border">
                    {filteredLinkedOrders.map((order) => (
                  <div key={order.id} className="p-4 space-y-2.5">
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
                      {getOrderStatusBadge(order)}
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted truncate">
                        {order.profile_name}
                        {!hideBuyerContact && order.buyer_email
                          ? ` (${order.buyer_email})`
                          : ""}
                      </span>
                      <span className="font-mono font-semibold text-foreground">
                        {formatINR(order.order_amount)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-border">
                      <span className="text-[11px] text-faint">
                        {formatDate(order.submitted_at)}
                      </span>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setReviewOrder(order)}
                      >
                        <Eye className="w-3.5 h-3.5" /> Review
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="min-w-full divide-y divide-border">
                  <thead className="bg-surface-2">
                    <tr>
                      <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.04em] text-muted">
                        ASIN
                      </th>
                      <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.04em] text-muted">
                        Brand / Product
                      </th>
                      <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.04em] text-muted">
                        Profile / Buyer
                      </th>
                      <th className="px-4 py-2.5 text-right text-[11px] font-bold uppercase tracking-[0.04em] text-muted">
                        Amount
                      </th>
                      <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.04em] text-muted">
                        Status
                      </th>
                      <th className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.04em] text-muted">
                        Submitted
                      </th>
                      <th className="px-4 py-2.5 text-right text-[11px] font-bold uppercase tracking-[0.04em] text-muted">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border bg-surface">
                    {filteredLinkedOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-surface-2/60">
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
                          {!hideBuyerContact &&
                            (order.buyer_email ||
                              (order.buyer_name &&
                                order.buyer_name !== order.profile_name)) && (
                              <p className="text-xs text-muted">
                                {order.buyer_email || order.buyer_name}
                              </p>
                            )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-mono font-semibold text-foreground">
                          {formatINR(order.order_amount)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {getOrderStatusBadge(order)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-xs text-muted">
                          {formatDate(order.submitted_at)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setReviewOrder(order)}
                          >
                            <Eye className="w-3.5 h-3.5" /> Review
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
              )}
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-border bg-surface-2/50 flex justify-end flex-shrink-0">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSelectedManager(null)}
          >
            Close
          </Button>
        </div>
      </Dialog>

      {/* Nested Order Review Modal */}
      <OrderReviewModal
        order={reviewOrder}
        onClose={() => setReviewOrder(null)}
        hideBuyerContact={hideBuyerContact}
        enableMarkPaid
        onApproved={(orderId, approvedAt) => {
          setLinkedOrders((prev) =>
            prev.map((o) =>
              o.id === orderId
                ? { ...o, status: "approved", approved_at: approvedAt }
                : o
            )
          );
          setReviewOrder(null);
          showToast("Order approved (Phase 1)");
        }}
        onCompleted={(orderId, completedAt) => {
          setLinkedOrders((prev) =>
            prev.map((o) =>
              o.id === orderId
                ? { ...o, status: "completed", completed_at: completedAt }
                : o
            )
          );
          setReviewOrder(null);
          showToast("Order marked completed");
        }}
        onPaid={(orderId, paidAt) => {
          setLinkedOrders((prev) =>
            prev.map((o) =>
              o.id === orderId ? { ...o, is_paid: true, paid_at: paidAt } : o
            )
          );
          setReviewOrder(null);
          showToast("Order marked as Paid");
        }}
        onRejected={(orderId) => {
          setLinkedOrders((prev) => prev.filter((o) => o.id !== orderId));
          if (selectedManager) {
            setManagers((prev) =>
              prev.map((m) =>
                m.id === selectedManager.id
                  ? { ...m, order_count: Math.max(0, m.order_count - 1) }
                  : m
              )
            );
          }
          setReviewOrder(null);
          showToast("Order rejected and removed");
        }}
      />
    </div>
  );
}
