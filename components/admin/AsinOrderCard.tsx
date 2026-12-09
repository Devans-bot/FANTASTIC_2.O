import StatusBadge from "@/components/common/StatusBadge";
import type { AsinOrderWithRelations } from "@/types/db";

interface AsinOrderCardProps {
  order: AsinOrderWithRelations;
}

export default function AsinOrderCard({ order }: AsinOrderCardProps) {
  const productName = order.products?.name ?? "Unknown Product";
  const brandName = order.products?.brands?.name ?? "Unknown Brand";
  const isFull = order.submission_count >= order.submission_limit;
  const isHidden =
    order.is_hidden ||
    Boolean(order.products?.is_hidden) ||
    Boolean(order.products?.brands?.is_hidden);

  return (
    <article className="bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
            ASIN
          </p>
          <h2 className="text-lg font-bold font-mono text-gray-900 truncate">
            {order.asin}
          </h2>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {isHidden && <StatusBadge label="Hidden" variant="warning" />}
          {isFull && (
            <StatusBadge label="Submission Full" variant="destructive" />
          )}
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-1.5 text-sm border-t border-gray-100 pt-3">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-gray-500">Brand</dt>
          <dd className="font-medium text-gray-900 truncate">{brandName}</dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-gray-500">Product</dt>
          <dd className="font-medium text-gray-900 truncate">{productName}</dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-gray-500">Submissions</dt>
          <dd className="font-semibold text-gray-900">
            {order.submission_count}/{order.submission_limit}
          </dd>
        </div>
      </dl>
    </article>
  );
}
