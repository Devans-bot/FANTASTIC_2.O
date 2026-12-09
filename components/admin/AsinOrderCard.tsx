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
    <article className="bg-surface rounded-lg border border-border shadow-sm p-5 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            ASIN
          </p>
          <h2 className="text-lg font-semibold font-mono text-foreground truncate">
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

      <dl className="grid grid-cols-1 gap-1.5 text-sm border-t border-border pt-3">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-muted">Brand</dt>
          <dd className="font-medium text-foreground truncate">{brandName}</dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-muted">Product</dt>
          <dd className="font-medium text-foreground truncate">{productName}</dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-muted">Submissions</dt>
          <dd className="font-semibold font-mono tabular-nums text-foreground">
            {order.submission_count}/{order.submission_limit}
          </dd>
        </div>
      </dl>
    </article>
  );
}
