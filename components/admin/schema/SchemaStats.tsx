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

  const stats = [
    { label: "Brands", value: brands.length, tone: "text-gray-900" },
    { label: "Products", value: productCount, tone: "text-gray-900" },
    { label: "ASINs", value: asinCount, tone: "text-gray-900" },
    { label: "Hidden items", value: hiddenCount, tone: "text-amber-700" },
    { label: "Full ASINs", value: fullCount, tone: "text-red-600" },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="bg-white rounded-lg border border-gray-200 shadow-sm px-4 py-3"
        >
          <p className="text-xs font-medium text-gray-500">{stat.label}</p>
          <p className={`text-2xl font-bold mt-0.5 ${stat.tone}`}>
            {stat.value}
          </p>
        </div>
      ))}
    </div>
  );
}
