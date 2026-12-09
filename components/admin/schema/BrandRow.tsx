"use client";

import { ChevronDown, ChevronRight } from "lucide-react";
import InlineEdit from "@/components/admin/schema/InlineEdit";
import RowActions from "@/components/admin/schema/RowActions";
import StatusBadge from "@/components/common/StatusBadge";
import type { SchemaBrandNode } from "@/lib/queries/admin";

interface BrandRowProps {
  brand: SchemaBrandNode;
  isExpanded: boolean;
  isRenaming: boolean;
  validateName: (name: string) => string | null;
  onToggleExpand: () => void;
  onAddProduct: () => void;
  onStartRename: () => void;
  onSaveRename: (name: string) => void;
  onCancelRename: () => void;
  onToggleHidden: () => void;
  onDelete: () => void;
}

export default function BrandRow({
  brand,
  isExpanded,
  isRenaming,
  validateName,
  onToggleExpand,
  onAddProduct,
  onStartRename,
  onSaveRename,
  onCancelRename,
  onToggleHidden,
  onDelete,
}: BrandRowProps) {
  const productCount = brand.products.length;
  const asinCount = brand.products.reduce((acc, p) => acc + p.asins.length, 0);
  const itemsLabel = `${productCount} ${
    productCount === 1 ? "product" : "products"
  } / ${asinCount} ${asinCount === 1 ? "ASIN" : "ASINs"}`;

  const statusBadge = brand.is_hidden ? (
    <StatusBadge label="Hidden" variant="warning" />
  ) : (
    <StatusBadge label="Visible" variant="success" />
  );

  return (
    <>
      {/* Desktop Table Row */}
      <tr
        className={`hidden sm:table-row bg-indigo-50/40 hover:bg-indigo-50/70 transition-colors ${
          brand.is_hidden ? "opacity-60" : ""
        }`}
      >
        <td className="py-3 pl-4 pr-3 text-sm">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleExpand}
              aria-label={
                isExpanded ? `Collapse ${brand.name}` : `Expand ${brand.name}`
              }
              aria-expanded={isExpanded}
              className="p-0.5 rounded text-gray-600 hover:text-gray-900 hover:bg-indigo-100"
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>

            {isRenaming ? (
              <InlineEdit
                initialValue={brand.name}
                validate={validateName}
                onSave={onSaveRename}
                onCancel={onCancelRename}
                ariaLabel={`Rename brand ${brand.name}`}
              />
            ) : (
              <button
                type="button"
                onClick={onToggleExpand}
                className="font-bold text-gray-900 text-left hover:text-indigo-700"
              >
                {brand.name}
              </button>
            )}
          </div>
        </td>

        <td className="py-3 px-3 text-xs font-medium text-gray-700">
          {itemsLabel}
        </td>
        <td className="py-3 px-3 text-xs text-gray-400">—</td>
        <td className="py-3 px-3">{statusBadge}</td>
        <td className="py-3 pl-3 pr-4 text-right">
          <RowActions
            itemLabel={`brand ${brand.name}`}
            isHidden={brand.is_hidden}
            addLabel="+ Add product"
            onAddChild={onAddProduct}
            onRename={onStartRename}
            onToggleHidden={onToggleHidden}
            onDelete={onDelete}
          />
        </td>
      </tr>

      {/* Mobile Stacked Card */}
      <div
        className={`sm:hidden border-l-4 border-indigo-500 bg-white rounded-r-md border border-gray-200 p-3.5 space-y-2 shadow-sm ${
          brand.is_hidden ? "opacity-60" : ""
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={onToggleExpand}
              aria-label={
                isExpanded ? `Collapse ${brand.name}` : `Expand ${brand.name}`
              }
              className="p-0.5 rounded text-gray-600"
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>

            {isRenaming ? (
              <InlineEdit
                initialValue={brand.name}
                validate={validateName}
                onSave={onSaveRename}
                onCancel={onCancelRename}
                ariaLabel={`Rename brand ${brand.name}`}
              />
            ) : (
              <button
                type="button"
                onClick={onToggleExpand}
                className="font-bold text-sm text-gray-900 truncate text-left"
              >
                {brand.name}
              </button>
            )}
          </div>

          <RowActions
            itemLabel={`brand ${brand.name}`}
            isHidden={brand.is_hidden}
            addLabel="+ Add product"
            onAddChild={onAddProduct}
            onRename={onStartRename}
            onToggleHidden={onToggleHidden}
            onDelete={onDelete}
          />
        </div>

        <div className="flex items-center justify-between text-xs text-gray-600">
          <span>{itemsLabel}</span>
          {statusBadge}
        </div>
      </div>
    </>
  );
}
