"use client";

import { ChevronsDownUp, ChevronsUpDown, Plus, Search } from "lucide-react";
import type { SchemaBrandNode } from "@/lib/queries/admin";

interface SchemaToolbarProps {
  search: string;
  onSearchChange: (val: string) => void;
  brandFilter: string;
  onBrandFilterChange: (brandId: string) => void;
  brands: SchemaBrandNode[];
  showHidden: boolean;
  onShowHiddenChange: (val: boolean) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onAddBrandClick: () => void;
}

export default function SchemaToolbar({
  search,
  onSearchChange,
  brandFilter,
  onBrandFilterChange,
  brands,
  showHidden,
  onShowHiddenChange,
  onExpandAll,
  onCollapseAll,
  onAddBrandClick,
}: SchemaToolbarProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 space-y-3">
      <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search brand, product, or ASIN..."
              aria-label="Search brand, product, or ASIN"
              className="w-full rounded-md border border-gray-300 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Brand Filter */}
          <select
            value={brandFilter}
            onChange={(e) => onBrandFilterChange(e.target.value)}
            aria-label="Filter by brand"
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">All Brands</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
                {b.is_hidden ? " (Hidden)" : ""}
              </option>
            ))}
          </select>

          {/* Show hidden toggle */}
          <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none px-1">
            <input
              type="checkbox"
              checked={showHidden}
              onChange={(e) => onShowHiddenChange(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Show hidden</span>
          </label>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExpandAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-gray-300 bg-white text-xs sm:text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <ChevronsUpDown className="w-4 h-4" />
            Expand all
          </button>
          <button
            type="button"
            onClick={onCollapseAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-gray-300 bg-white text-xs sm:text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <ChevronsDownUp className="w-4 h-4" />
            Collapse all
          </button>
          <button
            type="button"
            onClick={onAddBrandClick}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-indigo-600 text-xs sm:text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
          >
            <Plus className="w-4 h-4" />
            Add brand
          </button>
        </div>
      </div>
    </div>
  );
}
