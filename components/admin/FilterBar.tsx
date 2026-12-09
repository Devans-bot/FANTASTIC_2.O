"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Download, Search, X } from "lucide-react";
import EmptyState from "@/components/common/EmptyState";
import StatusBadge from "@/components/common/StatusBadge";
import { downloadCsv } from "@/lib/csv";
import { formatDate } from "@/lib/format";
import type { AsinOrderWithRelations, Brand, Product } from "@/types/db";

interface FilterBarProps {
  orders: AsinOrderWithRelations[];
  brands: Brand[];
  products: Product[];
}

export default function FilterBar({ orders, brands, products }: FilterBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [asinSearch, setAsinSearch] = useState("");
  const [selectedBrandId, setSelectedBrandId] = useState("");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [showToast, setShowToast] = useState(
    searchParams.get("created") === "1"
  );

  useEffect(() => {
    if (searchParams.get("created") === "1") {
      setShowToast(true);
      const timer = setTimeout(() => {
        setShowToast(false);
        router.replace("/admin/orders");
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [searchParams, router]);

  const productsForBrand = useMemo(() => {
    if (!selectedBrandId) return [];
    return products.filter((p) => p.brand_id === selectedBrandId);
  }, [products, selectedBrandId]);

  const filteredOrders = useMemo(() => {
    const q = asinSearch.trim().toLowerCase();
    return [...orders]
      .sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""))
      .filter((order) => {
        const brandId = order.products?.brands?.id;
        const productId = order.products?.id;

        if (q && !order.asin.toLowerCase().includes(q)) {
          return false;
        }
        if (selectedBrandId && brandId !== selectedBrandId) {
          return false;
        }
        if (selectedProductId && productId !== selectedProductId) {
          return false;
        }
        return true;
      });
  }, [orders, asinSearch, selectedBrandId, selectedProductId]);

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
      {showToast && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800 shadow-sm"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
            <span>ASIN order created successfully.</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowToast(false);
              router.replace("/admin/orders");
            }}
            aria-label="Dismiss notification"
            className="text-green-600 hover:text-green-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
        <div>
          <label
            htmlFor="filter-asin"
            className="block text-xs font-medium uppercase tracking-wide text-gray-500 mb-1"
          >
            Search ASIN
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="filter-asin"
              type="search"
              value={asinSearch}
              onChange={(e) => setAsinSearch(e.target.value)}
              placeholder="Search by ASIN..."
              className="block w-full rounded-md border border-gray-300 bg-white pl-9 pr-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="filter-brand"
            className="block text-xs font-medium uppercase tracking-wide text-gray-500 mb-1"
          >
            Brand
          </label>
          <select
            id="filter-brand"
            value={selectedBrandId}
            onChange={(e) => handleBrandChange(e.target.value)}
            className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">All Brands</option>
            {brands.map((brand) => (
              <option key={brand.id} value={brand.id}>
                {brand.name}
                {brand.is_hidden ? " (Hidden)" : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-product"
            className="block text-xs font-medium uppercase tracking-wide text-gray-500 mb-1"
          >
            Product
          </label>
          <select
            id="filter-product"
            value={selectedProductId}
            disabled={!selectedBrandId}
            onChange={(e) => setSelectedProductId(e.target.value)}
            className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-gray-100 disabled:text-gray-400"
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
          </select>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={filteredOrders.length === 0}
            onClick={handleExportCsv}
            className="w-full lg:w-auto inline-flex items-center justify-center gap-1.5 rounded-md border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-40"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* List View */}
      {filteredOrders.length === 0 ? (
        <EmptyState
          title="No ASIN orders found"
          description="Try clearing your search/filters or create a new ASIN order."
        />
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
          {/* Mobile List */}
          <div className="md:hidden divide-y divide-gray-200">
            {filteredOrders.map((order) => {
              const productName = order.products?.name ?? "Unknown Product";
              const brandName =
                order.products?.brands?.name ?? "Unknown Brand";
              const isFull = order.submission_count >= order.submission_limit;
              const isHidden =
                order.is_hidden ||
                Boolean(order.products?.is_hidden) ||
                Boolean(order.products?.brands?.is_hidden);
              const pct =
                order.submission_limit > 0
                  ? Math.min(
                      100,
                      Math.round(
                        (order.submission_count / order.submission_limit) * 100
                      )
                    )
                  : 0;

              return (
                <div key={order.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-sm font-bold text-gray-900">
                        {order.asin}
                      </p>
                      <p className="text-xs text-gray-600 truncate">
                        {brandName} · {productName}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1">
                      {isHidden && (
                        <StatusBadge label="Hidden" variant="warning" />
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

                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-800">
                        {order.submission_count}/{order.submission_limit}
                      </span>
                      <div className="w-20 h-1.5 rounded-full bg-gray-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isFull ? "bg-red-500" : "bg-indigo-600"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                    <span>{formatDate(order.created_at)}</span>
                  </div>
                </div>
              );
            })}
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
                    Brand
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Product
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Submissions
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Date Added
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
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
                  const pct =
                    order.submission_limit > 0
                      ? Math.min(
                          100,
                          Math.round(
                            (order.submission_count / order.submission_limit) *
                              100
                          )
                        )
                      : 0;

                  return (
                    <tr key={order.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-sm font-semibold text-gray-900">
                        {order.asin}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-800">
                        {brandName}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                        {productName}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-gray-800 w-10">
                            {order.submission_count}/{order.submission_limit}
                          </span>
                          <div className="w-20 h-1.5 rounded-full bg-gray-200 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                isFull ? "bg-red-500" : "bg-indigo-600"
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {isHidden && (
                            <StatusBadge label="Hidden" variant="warning" />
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
                      <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-500">
                        {formatDate(order.created_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
