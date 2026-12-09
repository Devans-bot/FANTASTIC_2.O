"use client";

import { ChevronDown, ChevronRight } from "lucide-react";
import InlineEdit from "@/components/admin/schema/InlineEdit";
import RowActions from "@/components/admin/schema/RowActions";
import StatusBadge from "@/components/common/StatusBadge";
import type { SchemaProductNode } from "@/lib/queries/admin";

interface ProductRowProps {
  product: SchemaProductNode;
  brandHidden: boolean;
  isExpanded: boolean;
  isRenaming: boolean;
  validateName: (name: string) => string | null;
  onToggleExpand: () => void;
  onAddAsin: () => void;
  onStartRename: () => void;
  onSaveRename: (name: string) => void;
  onCancelRename: () => void;
  onToggleHidden: () => void;
  onDelete: () => void;
}

export default function ProductRow({
  product,
  brandHidden,
  isExpanded,
  isRenaming,
  validateName,
  onToggleExpand,
  onAddAsin,
  onStartRename,
  onSaveRename,
  onCancelRename,
  onToggleHidden,
  onDelete,
}: ProductRowProps) {
  const effectivelyHidden = product.is_hidden || brandHidden;
  const asinCount = product.asins.length;
  const itemsLabel = `${asinCount} ${asinCount === 1 ? "ASIN" : "ASINs"}`;

  const statusBadge = product.is_hidden ? (
    <StatusBadge label="Hidden" variant="warning" />
  ) : brandHidden ? (
    <StatusBadge label="Hidden by parent" variant="outline" />
  ) : (
    <StatusBadge label="Visible" variant="success" />
  );

  return (
    <>
      {/* Desktop Table Row */}
      <tr
        className={`hidden sm:table-row bg-gray-50/70 hover:bg-gray-100/70 transition-colors ${
          effectivelyHidden ? "opacity-60" : ""
        }`}
      >
        <td className="py-2.5 pl-9 pr-3 text-sm">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleExpand}
              aria-label={
                isExpanded
                  ? `Collapse ${product.name}`
                  : `Expand ${product.name}`
              }
              aria-expanded={isExpanded}
              className="p-0.5 rounded text-gray-500 hover:text-gray-800 hover:bg-gray-200/70"
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>

            {isRenaming ? (
              <InlineEdit
                initialValue={product.name}
                validate={validateName}
                onSave={onSaveRename}
                onCancel={onCancelRename}
                ariaLabel={`Rename product ${product.name}`}
              />
            ) : (
              <button
                type="button"
                onClick={onToggleExpand}
                className="font-medium text-gray-900 text-left hover:text-indigo-700"
              >
                {product.name}
              </button>
            )}
          </div>
        </td>

        <td className="py-2.5 px-3 text-xs text-gray-600">{itemsLabel}</td>
        <td className="py-2.5 px-3 text-xs text-gray-400">—</td>
        <td className="py-2.5 px-3">{statusBadge}</td>
        <td className="py-2.5 pl-3 pr-4 text-right">
          <RowActions
            itemLabel={`product ${product.name}`}
            isHidden={product.is_hidden}
            addLabel="+ Add ASIN"
            onAddChild={onAddAsin}
            onRename={onStartRename}
            onToggleHidden={onToggleHidden}
            onDelete={onDelete}
          />
        </td>
      </tr>

      {/* Mobile Stacked Card */}
      <div
        className={`sm:hidden ml-4 border-l-2 border-indigo-200 bg-gray-50 rounded-r-md border border-gray-200 p-3 space-y-2 ${
          effectivelyHidden ? "opacity-60" : ""
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={onToggleExpand}
              aria-label={
                isExpanded
                  ? `Collapse ${product.name}`
                  : `Expand ${product.name}`
              }
              className="p-0.5 rounded text-gray-500"
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>

            {isRenaming ? (
              <InlineEdit
                initialValue={product.name}
                validate={validateName}
                onSave={onSaveRename}
                onCancel={onCancelRename}
                ariaLabel={`Rename product ${product.name}`}
              />
            ) : (
              <button
                type="button"
                onClick={onToggleExpand}
                className="font-medium text-sm text-gray-900 truncate text-left"
              >
                {product.name}
              </button>
            )}
          </div>

          <RowActions
            itemLabel={`product ${product.name}`}
            isHidden={product.is_hidden}
            addLabel="+ Add ASIN"
            onAddChild={onAddAsin}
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
