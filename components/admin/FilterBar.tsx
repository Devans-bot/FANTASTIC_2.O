"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, Download, Search } from "lucide-react";
import AsinOrderDetailModal from "@/components/admin/AsinOrderDetailModal";
import EmptyState from "@/components/common/EmptyState";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { AsinPill, ProgressBar } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Toast } from "@/components/ui/toast";
import { downloadCsv } from "@/lib/csv";
import { formatDate } from "@/lib/format";
import type { AsinOrderWithRelations, Brand, Product } from "@/types/db";

interface FilterBarProps {
  orders: AsinOrderWithRelations[];
  brands: Brand[];
  products: Product[];
  emptyTitle?: string;
  emptyDescription?: string;
  basePath?: "/admin" | "/employee";
  hideBuyerContact?: boolean;
  approvedPhase1AsinIds?: string[];
}

export default function FilterBar({
  orders,
  brands,
  products,
  emptyTitle = "No ASIN orders found",
  emptyDescription = "Try clearing your search/filters or create a new order limit.",
  basePath = "/admin",
  hideBuyerContact = false,
  approvedPhase1AsinIds,
}: FilterBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [asinSearch, setAsinSearch] = useState("");
  const [selectedBrandId, setSelectedBrandId] = useState("");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [onlyApprovedPhase1, setOnlyApprovedPhase1] = useState(false);
  const [selectedOrder, setSelectedOrder] =
    useState<AsinOrderWithRelations | null>(null);
  const [showToast, setShowToast] = useState(
    searchParams.get("created") === "1"
  );

  useEffect(() => {
    if (searchParams.get("created") === "1") {
      setShowToast(true);
      const timer = setTimeout(() => {
        setShowToast(false);
        router.replace(`${basePath}/orders`);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [searchParams, router, basePath]);

  const productsForBrand = useMemo(() => {
    if (!selectedBrandId) return [];
    return products.filter((p) => p.brand_id === selectedBrandId);
  }, [products, selectedBrandId]);

  const approvedPhase1Set = useMemo(
    () => new Set(approvedPhase1AsinIds ?? []),
    [approvedPhase1AsinIds]
  );

  const approvedPhase1MatchCount = useMemo(
    () => orders.filter((o) => approvedPhase1Set.has(o.id)).length,
    [orders, approvedPhase1Set]
  );

  const filteredOrders = useMemo(() => {
    const q = asinSearch.trim().toLowerCase();
    return [...orders]
      .sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""))
      .filter((order) => {
        const brandId = order.products?.brands?.id;
        const productId = order.products?.id;

        if (onlyApprovedPhase1 && !approvedPhase1Set.has(order.id)) {
          return false;
        }
        if (q) {
          const asinMatch = order.asin.toLowerCase().includes(q);
          const productMatch = (order.products?.name ?? "")
            .toLowerCase()
            .includes(q);
          const brandMatch = (order.products?.brands?.name ?? "")
            .toLowerCase()
            .includes(q);
          if (!asinMatch && !productMatch && !brandMatch) {
            return false;
          }
        }
        if (selectedBrandId && brandId !== selectedBrandId) {
          return false;
        }
        if (selectedProductId && productId !== selectedProductId) {
          return false;
        }
        return true;
      });
  }, [
    orders,
    asinSearch,
    selectedBrandId,
    selectedProductId,
    onlyApprovedPhase1,
    approvedPhase1Set,
  ]);

  const handleBrandChange = (brandId: string) => {
    setSelectedBrandId(brandId);
    setSelectedProductId("");
  };

  const handleExportCsv = () => {
    downloadCsv(
      `asin-orders-${new Date().toISOString().slice(0, 10)}.csv`,
      ["ASIN", "Brand", "Product", "Used", "Limit", "Status", "Date Added"],
      filteredOrders.map((order) => {
        const isFull = order.submission_count >= order.submission_limit;
        const isHidden =
          order.is_hidden ||
          Boolean(order.products?.is_hidden) ||
          Boolean(order.products?.brands?.is_hidden);
        const statusText = isHidden
          ? isFull
            ? "Hidden, Full"
            : "Hidden"
          : isFull
          ? "Submission Full"
          : "Open";
        return [
          order.asin,
          order.products?.brands?.name ?? "",
          order.products?.name ?? "",
          order.submission_count,
          order.submission_limit,
          statusText,
          order.created_at,
        ];
      })
    );
  };

  return (
    <div className="space-y-6">
      <Toast
        message={showToast ? "Order limit created successfully." : null}
        tone="success"
        onDismiss={() => {
          setShowToast(false);
          router.replace(`${basePath}/orders`);
        }}
      />

      {/* Search & Filters */}
      <div className="bg-surface rounded-lg border border-border p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
        <div>
          <label
            htmlFor="filter-asin"
            className="block text-[12px] font-semibold uppercase tracking-[0.04em] text-muted mb-1.5"
          >
            Search
          </label>
          <Input
            id="filter-asin"
            type="search"
            value={asinSearch}
            onChange={(e) => setAsinSearch(e.target.value)}
            placeholder="Search by ASIN, product, or brand..."
            aria-label="Search by ASIN, product, or brand"
            leftIcon={<Search className="w-4 h-4" />}
          />
        </div>

        <div>
          <label
            htmlFor="filter-brand"
            className="block text-[12px] font-semibold uppercase tracking-[0.04em] text-muted mb-1.5"
          >
            Brand
          </label>
          <Select
            id="filter-brand"
            value={selectedBrandId}
            onChange={(e) => handleBrandChange(e.target.value)}
          >
            <option value="">All Brands</option>
            {brands.map((brand) => (
              <option key={brand.id} value={brand.id}>
                {brand.name}
                {brand.is_hidden ? " (Hidden)" : ""}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label
            htmlFor="filter-product"
            className="block text-[12px] font-semibold uppercase tracking-[0.04em] text-muted mb-1.5"
          >
            Product
          </label>
          <Select
            id="filter-product"
            value={selectedProductId}
            disabled={!selectedBrandId}
            onChange={(e) => setSelectedProductId(e.target.value)}
          >
            <option value="">
              {selectedBrandId ? "All Products" : "Select a brand first"}
            </option>
            {productsForBrand.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
                {product.is_hidden ? " (Hidden)" : ""}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {approvedPhase1AsinIds !== undefined && (
            <Button
              type="button"
              variant={onlyApprovedPhase1 ? "primary" : "secondary"}
              onClick={() => setOnlyApprovedPhase1((prev) => !prev)}
              className="w-full sm:w-auto h-11 whitespace-nowrap"
            >
              Approved Phase 1 ({approvedPhase1MatchCount})
            </Button>
          )}
          <Button
            variant="ghost"
            disabled={filteredOrders.length === 0}
            onClick={handleExportCsv}
            className="w-full sm:w-auto h-11 border border-border"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* List View */}
      {filteredOrders.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="bg-surface rounded-lg border border-border overflow-hidden">
          {/* Mobile Stacked Cards (< 720px / md) */}
          <div className="md:hidden divide-y divide-border">
            {filteredOrders.map((order) => {
              const productName = order.products?.name ?? "Unknown Product";
              const brandName =
                order.products?.brands?.name ?? "Unknown Brand";
              const isFull = order.submission_count >= order.submission_limit;
              const isHidden =
                order.is_hidden ||
                Boolean(order.products?.is_hidden) ||
                Boolean(order.products?.brands?.is_hidden);

              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => setSelectedOrder(order)}
                  className="w-full text-left p-4 space-y-3 hover:bg-surface-2/60 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <AsinPill asin={order.asin} />
                      <p className="text-xs text-muted truncate">
                        <span className="font-bold text-foreground">
                          {brandName}
                        </span>{" "}
                        · {productName}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1">
                      {isHidden && (
                        <StatusBadge label="Hidden" variant="neutral" />
                      )}
                      {isFull ? (
                        <StatusBadge
                          label="Submission Full"
                          variant="destructive"
                        />
                      ) : (
                        <StatusBadge label="Open" variant="success" />
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted pt-1">
                    <ProgressBar
                      used={order.submission_count}
                      limit={order.submission_limit}
                    />
                    <span className="inline-flex items-center gap-1 text-accent font-medium">
                      {formatDate(order.created_at)}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Desktop List Table */}
          <div className="hidden md:block overflow-x-auto max-h-[70vh] overflow-y-auto">
            <table className="min-w-full divide-y divide-border">
              <thead className="bg-surface-2 sticky top-0 z-10">
                <tr>
                  <th className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">
                    ASIN
                  </th>
                  <th className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">
                    Brand
                  </th>
                  <th className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">
                    Product
                  </th>
                  <th className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">
                    Submissions
                  </th>
                  <th className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">
                    Status
                  </th>
                  <th className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">
                    Date Added
                  </th>
                  <th className="px-5 py-3.5 w-8" aria-label="Details" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-surface">
                {filteredOrders.map((order) => {
                  const productName = order.products?.name ?? "Unknown Product";
                  const brandName =
                    order.products?.brands?.name ?? "Unknown Brand";
                  const isFull =
                    order.submission_count >= order.submission_limit;
                  const isHidden =
                    order.is_hidden ||
                    Boolean(order.products?.is_hidden) ||
                    Boolean(order.products?.brands?.is_hidden);

                  return (
                    <tr
                      key={order.id}
                      onClick={() => setSelectedOrder(order)}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedOrder(order);
                        }
                      }}
                      className="hover:bg-surface-2/60 cursor-pointer transition-colors focus:outline-none focus-visible:bg-surface-2"
                    >
                      <td className="px-5 py-4 whitespace-nowrap">
                        <AsinPill asin={order.asin} />
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-sm font-semibold text-foreground">
                        {brandName}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-sm text-muted">
                        {productName}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <ProgressBar
                          used={order.submission_count}
                          limit={order.submission_limit}
                        />
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {isHidden && (
                            <StatusBadge label="Hidden" variant="neutral" />
                          )}
                          {isFull ? (
                            <StatusBadge
                              label="Submission Full"
                              variant="destructive"
                            />
                          ) : (
                            <StatusBadge label="Open" variant="success" />
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-xs text-muted">
                        {formatDate(order.created_at)}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-right text-faint">
                        <ChevronRight className="w-4 h-4 inline-block" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <AsinOrderDetailModal
        asinOrder={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        hideBuyerContact={hideBuyerContact}
      />
    </div>
  );
}
