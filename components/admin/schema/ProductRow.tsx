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
    <StatusBadge label="Hidden" variant="neutral" />
  ) : brandHidden ? (
    <StatusBadge label="Hidden by parent" variant="outline" />
  ) : (
    <StatusBadge label="Visible" variant="success" />
  );

  return (
    <>
      {/* Desktop Table Row */}
      <tr
        className={`hidden sm:table-row bg-surface-2/70 hover:bg-surface-2 transition-colors ${
          effectivelyHidden ? "opacity-60" : ""
        }`}
      >
        <td className="py-2.5 pl-9 pr-3 text-sm border-l-2 border-border">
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
              className="p-0.5 rounded-sm text-muted hover:text-foreground hover:bg-border/70"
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
                className="font-medium text-foreground text-left hover:text-accent"
              >
                {product.name}
              </button>
            )}
          </div>
        </td>

        <td className="py-2.5 px-3 text-xs text-muted">{itemsLabel}</td>
        <td className="py-2.5 px-3 text-xs text-faint">—</td>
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
        className={`sm:hidden ml-4 border-l-2 border-accent/50 bg-surface-2 rounded-r-md border border-border p-3 space-y-2 ${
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
              className="p-0.5 rounded-sm text-muted"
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
                className="font-medium text-sm text-foreground truncate text-left"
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

        <div className="flex items-center justify-between text-xs text-muted">
          <span>{itemsLabel}</span>
          {statusBadge}
        </div>
      </div>
    </>
  );
}
