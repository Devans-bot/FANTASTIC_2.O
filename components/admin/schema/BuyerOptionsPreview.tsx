"use client";

import { useEffect, useMemo, useState } from "react";
import { Eye } from "lucide-react";
import { AsinPill, ProgressBar } from "@/components/ui/data-table";
import { FormField } from "@/components/ui/form-field";
import { Select } from "@/components/ui/select";
import type { SchemaBrandNode } from "@/lib/queries/admin";

interface BuyerOptionsPreviewProps {
  brands: SchemaBrandNode[];
}

export default function BuyerOptionsPreview({
  brands,
}: BuyerOptionsPreviewProps) {
  const visibleBrands = useMemo(
    () => brands.filter((b) => !b.is_hidden),
    [brands]
  );

  const [selectedBrandId, setSelectedBrandId] = useState("");
  const [selectedProductId, setSelectedProductId] = useState("");

  useEffect(() => {
    if (
      selectedBrandId &&
      !visibleBrands.some((b) => b.id === selectedBrandId)
    ) {
      setSelectedBrandId("");
      setSelectedProductId("");
    }
  }, [visibleBrands, selectedBrandId]);

  const selectedBrand = useMemo(
    () => visibleBrands.find((b) => b.id === selectedBrandId) ?? null,
    [visibleBrands, selectedBrandId]
  );

  const visibleProducts = useMemo(
    () => (selectedBrand ? selectedBrand.products.filter((p) => !p.is_hidden) : []),
    [selectedBrand]
  );

  useEffect(() => {
    if (
      selectedProductId &&
      !visibleProducts.some((p) => p.id === selectedProductId)
    ) {
      setSelectedProductId("");
    }
  }, [visibleProducts, selectedProductId]);

  const openAsins = useMemo(() => {
    if (!selectedBrand) return [];
    const prodList = selectedProductId
      ? visibleProducts.filter((p) => p.id === selectedProductId)
      : visibleProducts;

    return prodList.flatMap((p) =>
      p.asins
        .filter((a) => !a.is_hidden && a.submission_count < a.submission_limit)
        .map((a) => ({
          ...a,
          productName: p.name,
        }))
    );
  }, [selectedBrand, selectedProductId, visibleProducts]);

  return (
    <section
      aria-label="What buyers will see"
      className="bg-surface rounded-lg border border-border p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-accent-soft text-accent flex items-center justify-center flex-shrink-0">
            <Eye className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">
              What Buyers Will See
            </h2>
            <p className="text-xs text-muted">
              Live preview of visible brands, products, and open ASINs available
              in the buyer order form.
            </p>
          </div>
        </div>
        <span className="text-xs font-mono text-muted">
          {visibleBrands.length} visible{" "}
          {visibleBrands.length === 1 ? "brand" : "brands"}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField id="preview-buyer-brand" label="Brand">
          <Select
            id="preview-buyer-brand"
            value={selectedBrandId}
            onChange={(e) => {
              setSelectedBrandId(e.target.value);
              setSelectedProductId("");
            }}
          >
            <option value="">Select Brand...</option>
            {visibleBrands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField id="preview-buyer-product" label="Product">
          <Select
            id="preview-buyer-product"
            disabled={!selectedBrandId}
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
          >
            <option value="">
              {!selectedBrandId
                ? "Select a Brand first..."
                : visibleProducts.length === 0
                ? "No visible products"
                : "All visible products"}
            </option>
            {visibleProducts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <div className="space-y-2">
        <p className="text-[13px] font-medium text-foreground">
          Open ASINs Available to Buyers
        </p>

        {!selectedBrandId ? (
          <div className="rounded-md border border-dashed border-border bg-surface-2/40 px-4 py-5 text-center text-xs text-muted">
            Select a Brand above to preview the ASIN options buyers will see.
          </div>
        ) : openAsins.length === 0 ? (
          <div className="rounded-md border border-dashed border-border bg-surface-2/40 px-4 py-5 text-center text-xs text-muted">
            No open, visible ASINs for this selection.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {openAsins.map((item) => (
              <div
                key={item.id}
                className="rounded-md border border-border bg-surface-2/50 px-3.5 py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0 space-y-1">
                  <AsinPill asin={item.asin} />
                  <p className="text-xs text-muted truncate">
                    {item.productName}
                  </p>
                </div>
                <ProgressBar
                  used={item.submission_count}
                  limit={item.submission_limit}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
