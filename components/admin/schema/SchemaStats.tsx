import { StatCard } from "@/components/ui/data-table";
import type { SchemaBrandNode } from "@/lib/queries/admin";

interface SchemaStatsProps {
  brands: SchemaBrandNode[];
}

export default function SchemaStats({ brands }: SchemaStatsProps) {
  let productCount = 0;
  let asinCount = 0;
  let hiddenCount = 0;
  let fullCount = 0;

  for (const brand of brands) {
    if (brand.is_hidden) hiddenCount += 1;
    productCount += brand.products.length;
    for (const product of brand.products) {
      if (product.is_hidden) hiddenCount += 1;
      asinCount += product.asins.length;
      for (const asin of product.asins) {
        if (asin.is_hidden) hiddenCount += 1;
        if (asin.submission_count >= asin.submission_limit) {
          fullCount += 1;
        }
      }
    }
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      <StatCard label="Brands" value={brands.length} hint="Active catalog" />
      <StatCard label="Products" value={productCount} hint="Across all brands" />
      <StatCard label="ASINs" value={asinCount} hint="Tracked slots" />
      <StatCard
        label="Hidden items"
        value={hiddenCount}
        tone="warning"
        hint="Excluded from buyers"
      />
      <StatCard
        label="Full ASINs"
        value={fullCount}
        tone="danger"
        hint="Reached slot limit"
      />
    </div>
  );
}
