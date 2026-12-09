"use client";

import InlineEdit from "@/components/admin/schema/InlineEdit";
import RowActions from "@/components/admin/schema/RowActions";
import StatusBadge from "@/components/common/StatusBadge";
import type { AsinOrder } from "@/types/db";

interface AsinRowProps {
  asin: AsinOrder;
  parentHidden: boolean;
  isRenaming: boolean;
  validateCode: (code: string) => string | null;
  onStartRename: () => void;
  onSaveRename: (code: string) => void;
  onCancelRename: () => void;
  onToggleHidden: () => void;
  onDelete: () => void;
}

export default function AsinRow({
  asin,
  parentHidden,
  isRenaming,
  validateCode,
  onStartRename,
  onSaveRename,
  onCancelRename,
  onToggleHidden,
  onDelete,
}: AsinRowProps) {
  const effectivelyHidden = asin.is_hidden || parentHidden;
  const isFull = asin.submission_count >= asin.submission_limit;
  const pct =
    asin.submission_limit > 0
      ? Math.min(
          100,
          Math.round((asin.submission_count / asin.submission_limit) * 100)
        )
      : 0;

  const visibilityBadge = asin.is_hidden ? (
    <StatusBadge label="Hidden" variant="warning" />
  ) : parentHidden ? (
    <StatusBadge label="Hidden by parent" variant="outline" />
  ) : (
    <StatusBadge label="Visible" variant="success" />
  );

  const slotsNode = (
    <div className="flex items-center gap-2">
      <span className="text-xs font-semibold text-gray-800 w-10">
        {asin.submission_count}/{asin.submission_limit}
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
  );

  return (
    <>
      {/* Desktop Table Row */}
      <tr
        className={`hidden sm:table-row bg-white hover:bg-gray-50 transition-colors ${
          effectivelyHidden ? "opacity-60" : ""
        }`}
      >
        <td className="py-2.5 pl-16 pr-3 text-sm">
          {isRenaming ? (
            <InlineEdit
              initialValue={asin.asin}
              uppercase
              validate={validateCode}
              onSave={onSaveRename}
              onCancel={onCancelRename}
              ariaLabel={`Rename ASIN ${asin.asin}`}
            />
          ) : (
            <span className="font-mono font-medium text-gray-900">
              {asin.asin}
            </span>
          )}
        </td>

        <td className="py-2.5 px-3 text-xs text-gray-400">—</td>

        <td className="py-2.5 px-3">{slotsNode}</td>

        <td className="py-2.5 px-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {visibilityBadge}
            {isFull && (
              <StatusBadge label="Submission Full" variant="destructive" />
            )}
          </div>
        </td>

        <td className="py-2.5 pl-3 pr-4 text-right">
          <RowActions
            itemLabel={`ASIN ${asin.asin}`}
            isHidden={asin.is_hidden}
            onRename={onStartRename}
            onToggleHidden={onToggleHidden}
            onDelete={onDelete}
          />
        </td>
      </tr>

      {/* Mobile Stacked Card */}
      <div
        className={`sm:hidden ml-8 border-l-2 border-gray-300 bg-white rounded-r-md border border-gray-200 p-3 space-y-2 ${
          effectivelyHidden ? "opacity-60" : ""
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            {isRenaming ? (
              <InlineEdit
                initialValue={asin.asin}
                uppercase
                validate={validateCode}
                onSave={onSaveRename}
                onCancel={onCancelRename}
                ariaLabel={`Rename ASIN ${asin.asin}`}
              />
            ) : (
              <p className="font-mono text-sm font-semibold text-gray-900">
                {asin.asin}
              </p>
            )}
          </div>
          <RowActions
            itemLabel={`ASIN ${asin.asin}`}
            isHidden={asin.is_hidden}
            onRename={onStartRename}
            onToggleHidden={onToggleHidden}
            onDelete={onDelete}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>{slotsNode}</div>
          <div className="flex flex-wrap items-center gap-1">
            {visibilityBadge}
            {isFull && (
              <StatusBadge label="Submission Full" variant="destructive" />
            )}
          </div>
        </div>
      </div>
    </>
  );
}
