"use client";

import { ChevronsDownUp, ChevronsUpDown, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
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
    <div className="bg-surface rounded-lg border border-border p-4 space-y-3">
      <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="flex-1 max-w-md">
            <Input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search brand, product, or ASIN..."
              aria-label="Search brand, product, or ASIN"
              leftIcon={<Search className="w-4 h-4" />}
            />
          </div>

          <div className="sm:w-52">
            <Select
              value={brandFilter}
              onChange={(e) => onBrandFilterChange(e.target.value)}
              aria-label="Filter by brand"
            >
              <option value="">All Brands</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                  {b.is_hidden ? " (Hidden)" : ""}
                </option>
              ))}
            </Select>
          </div>

          <Checkbox
            label="Show hidden"
            checked={showHidden}
            onChange={(e) => onShowHiddenChange(e.target.checked)}
            className="px-1"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onExpandAll}>
            <ChevronsUpDown className="w-4 h-4" />
            Expand all
          </Button>
          <Button variant="secondary" size="sm" onClick={onCollapseAll}>
            <ChevronsDownUp className="w-4 h-4" />
            Collapse all
          </Button>
          <Button
            variant="primary"
            onClick={onAddBrandClick}
            className="w-full sm:w-auto"
          >
            <Plus className="w-4 h-4" />
            Add brand
          </Button>
        </div>
      </div>
    </div>
  );
}
