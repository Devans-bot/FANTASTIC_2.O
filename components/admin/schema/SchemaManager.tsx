"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertCircle, RefreshCw, X } from "lucide-react";
import ConfirmDialog from "@/components/admin/schema/ConfirmDialog";
import BuyerOptionsPreview from "@/components/admin/schema/BuyerOptionsPreview";
import FormOptionsEditor from "@/components/admin/schema/FormOptionsEditor";
import SchemaStats from "@/components/admin/schema/SchemaStats";
import SchemaTable from "@/components/admin/schema/SchemaTable";
import SchemaToolbar from "@/components/admin/schema/SchemaToolbar";
import PageHeader from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Toast } from "@/components/ui/toast";
import {
  createAsinOrder,
  createBrand,
  createProduct,
  deleteAsinOrder,
  deleteBrand,
  deleteProduct,
  fetchAllFormOptions,
  fetchSchemaHierarchy,
  renameAsinOrder,
  renameBrand,
  renameProduct,
  toggleBrandHidden,
  toggleProductHidden,
  toggleAsinOrderHidden,
  type SchemaBrandNode,
  type SchemaProductNode,
} from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/client";
import type { AsinOrder, FormOption } from "@/types/db";

type PendingConfirm =
  | { kind: "delete-brand"; brand: SchemaBrandNode }
  | { kind: "delete-product"; brand: SchemaBrandNode; product: SchemaProductNode }
  | {
      kind: "delete-asin";
      brand: SchemaBrandNode;
      product: SchemaProductNode;
      asin: AsinOrder;
    };

interface SchemaManagerProps {
  initialBrands: SchemaBrandNode[];
  initialFormOptions?: FormOption[];
  currentUserId: string;
}

export default function SchemaManager({
  initialBrands,
  initialFormOptions = [],
  currentUserId,
}: SchemaManagerProps) {
  const supabase = createClient();

  const [editorTab, setEditorTab] = useState<"catalog" | "dropdowns">(
    "catalog"
  );
  const [brands, setBrands] = useState<SchemaBrandNode[]>(initialBrands);
  const [formOptions, setFormOptions] =
    useState<FormOption[]>(initialFormOptions);

  useEffect(() => {
    setBrands(initialBrands);
  }, [initialBrands]);

  useEffect(() => {
    setFormOptions(initialFormOptions);
  }, [initialFormOptions]);
  const [expandedBrands, setExpandedBrands] = useState<Set<string>>(
    () => new Set(initialBrands.map((b) => b.id))
  );
  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(() => {
    const ids = new Set<string>();
    for (const b of initialBrands) {
      for (const p of b.products) ids.add(p.id);
    }
    return ids;
  });

  const [search, setSearch] = useState("");
  const [brandFilter, setBrandFilter] = useState("");
  const [showHidden, setShowHidden] = useState(true);

  const [addingBrand, setAddingBrand] = useState(false);
  const [addingProductForBrandId, setAddingProductForBrandId] = useState<
    string | null
  >(null);
  const [addingAsinForProductId, setAddingAsinForProductId] = useState<
    string | null
  >(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(
    null
  );

  const [refreshing, setRefreshing] = useState(false);
  const [mutating, setMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2500);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    const [brandsRes, optionsRes] = await Promise.all([
      fetchSchemaHierarchy(supabase),
      fetchAllFormOptions(supabase),
    ]);
    if (brandsRes.error || optionsRes.error) {
      setError(brandsRes.error || optionsRes.error);
    } else {
      setBrands(brandsRes.data);
      setFormOptions(optionsRes.data);
      showToast("Refreshed");
    }
    setRefreshing(false);
  };

  // Validators
  const validateBrandName = (name: string, excludeId?: string) => {
    const trimmed = name.trim();
    if (!trimmed) return "Brand name is required.";
    const exists = brands.some(
      (b) =>
        b.id !== excludeId && b.name.toLowerCase() === trimmed.toLowerCase()
    );
    return exists ? "Already exists" : null;
  };

  const validateProductName = (
    brandId: string,
    name: string,
    excludeId?: string
  ) => {
    const trimmed = name.trim();
    if (!trimmed) return "Product name is required.";
    const brand = brands.find((b) => b.id === brandId);
    if (!brand) return "Brand not found.";
    const exists = brand.products.some(
      (p) =>
        p.id !== excludeId && p.name.toLowerCase() === trimmed.toLowerCase()
    );
    return exists ? "Already exists" : null;
  };

  const validateAsinCode = (code: string, excludeId?: string) => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return "ASIN code is required.";
    for (const b of brands) {
      for (const p of b.products) {
        if (p.asins.some((a) => a.id !== excludeId && a.asin === normalized)) {
          return "Already exists";
        }
      }
    }
    return null;
  };

  // Filtering + search auto-expand
  const { visibleBrands, effectiveExpandedBrands, effectiveExpandedProducts } =
    useMemo(() => {
      const q = search.trim().toLowerCase();
      const autoBrands = new Set(expandedBrands);
      const autoProducts = new Set(expandedProducts);

      const filtered = brands
        .filter((brand) => {
          if (brandFilter && brand.id !== brandFilter) return false;
          if (!showHidden && brand.is_hidden) return false;
          return true;
        })
        .map((brand) => {
          const brandMatches = q
            ? brand.name.toLowerCase().includes(q)
            : false;

          const filteredProducts = brand.products
            .filter((p) => showHidden || !p.is_hidden)
            .map((product) => {
              const productMatches = q
                ? product.name.toLowerCase().includes(q)
                : false;

              const filteredAsins = product.asins
                .filter((a) => showHidden || !a.is_hidden)
                .filter((a) =>
                  !q || brandMatches || productMatches
                    ? true
                    : a.asin.toLowerCase().includes(q)
                );

              if (
                q &&
                !brandMatches &&
                !productMatches &&
                filteredAsins.length === 0
              ) {
                return null;
              }

              if (q && (productMatches || filteredAsins.length > 0)) {
                autoBrands.add(brand.id);
                if (filteredAsins.length > 0) {
                  autoProducts.add(product.id);
                }
              }

              return { ...product, asins: filteredAsins };
            })
            .filter((p): p is SchemaProductNode => p !== null);

          if (q && !brandMatches && filteredProducts.length === 0) {
            return null;
          }

          if (q && brandMatches) {
            autoBrands.add(brand.id);
          }

          return { ...brand, products: filteredProducts };
        })
        .filter((b): b is SchemaBrandNode => b !== null);

      return {
        visibleBrands: filtered,
        effectiveExpandedBrands: autoBrands,
        effectiveExpandedProducts: autoProducts,
      };
    }, [brands, brandFilter, showHidden, search, expandedBrands, expandedProducts]);

  const handleToggleBrand = (brandId: string) => {
    setExpandedBrands((prev) => {
      const next = new Set(prev);
      if (next.has(brandId)) next.delete(brandId);
      else next.add(brandId);
      return next;
    });
  };

  const handleToggleProduct = (productId: string) => {
    setExpandedProducts((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  };

  const handleExpandAll = () => {
    setExpandedBrands(new Set(brands.map((b) => b.id)));
    const prodIds = new Set<string>();
    for (const b of brands) {
      for (const p of b.products) prodIds.add(p.id);
    }
    setExpandedProducts(prodIds);
  };

  const handleCollapseAll = () => {
    setExpandedBrands(new Set());
    setExpandedProducts(new Set());
  };

  const clearAddStates = () => {
    setAddingBrand(false);
    setAddingProductForBrandId(null);
    setAddingAsinForProductId(null);
  };

  // DB mutations
  const handleConfirmAddBrand = async (name: string) => {
    setError(null);
    const { data, error: err } = await createBrand(supabase, name);
    if (err || !data) {
      setError(err ?? "Failed to create brand.");
      return;
    }
    setBrands((prev) =>
      [...prev, { ...data, products: [] }].sort((a, b) =>
        a.name.localeCompare(b.name)
      )
    );
    setExpandedBrands((prev) => new Set(prev).add(data.id));
    clearAddStates();
    showToast("Brand added");
  };

  const handleConfirmAddProduct = async (brandId: string, name: string) => {
    setError(null);
    const { data, error: err } = await createProduct(supabase, brandId, name);
    if (err || !data) {
      setError(err ?? "Failed to create product.");
      return;
    }
    setBrands((prev) =>
      prev.map((b) =>
        b.id === brandId
          ? {
              ...b,
              products: [...b.products, { ...data, asins: [] }].sort((a, c) =>
                a.name.localeCompare(c.name)
              ),
            }
          : b
      )
    );
    setExpandedBrands((prev) => new Set(prev).add(brandId));
    setExpandedProducts((prev) => new Set(prev).add(data.id));
    clearAddStates();
    showToast("Product added");
  };

  const handleConfirmAddAsin = async (
    brandId: string,
    productId: string,
    code: string,
    limit: number
  ) => {
    setError(null);
    const res = await createAsinOrder(supabase, {
      productId,
      asin: code,
      submissionLimit: limit,
      createdBy: currentUserId,
    });
    if (res.error || !res.id) {
      setError(res.error ?? "Failed to create ASIN order.");
      return;
    }
    const normalized = code.trim().toUpperCase();
    const newAsin: AsinOrder = {
      id: res.id,
      product_id: productId,
      asin: normalized,
      submission_limit: limit,
      submission_count: 0,
      is_hidden: false,
      created_by: currentUserId,
      created_at: new Date().toISOString(),
    };
    setBrands((prev) =>
      prev.map((b) =>
        b.id === brandId
          ? {
              ...b,
              products: b.products.map((p) =>
                p.id === productId
                  ? {
                      ...p,
                      asins: [...p.asins, newAsin].sort((a, c) =>
                        a.asin.localeCompare(c.asin)
                      ),
                    }
                  : p
              ),
            }
          : b
      )
    );
    setExpandedBrands((prev) => new Set(prev).add(brandId));
    setExpandedProducts((prev) => new Set(prev).add(productId));
    clearAddStates();
    showToast("ASIN added");
  };

  const handleRenameBrand = async (brandId: string, name: string) => {
    setError(null);
    const { data, error: err } = await renameBrand(supabase, brandId, name);
    if (err || !data) {
      setError(err ?? "Failed to rename brand.");
      return;
    }
    setBrands((prev) =>
      prev
        .map((b) => (b.id === brandId ? { ...b, name: data.name } : b))
        .sort((a, b) => a.name.localeCompare(b.name))
    );
    setRenamingId(null);
    showToast("Renamed");
  };

  const handleRenameProduct = async (
    brandId: string,
    productId: string,
    name: string
  ) => {
    setError(null);
    const { data, error: err } = await renameProduct(supabase, productId, name);
    if (err || !data) {
      setError(err ?? "Failed to rename product.");
      return;
    }
    setBrands((prev) =>
      prev.map((b) =>
        b.id === brandId
          ? {
              ...b,
              products: b.products
                .map((p) =>
                  p.id === productId ? { ...p, name: data.name } : p
                )
                .sort((a, c) => a.name.localeCompare(c.name)),
            }
          : b
      )
    );
    setRenamingId(null);
    showToast("Renamed");
  };

  const handleRenameAsin = async (
    brandId: string,
    productId: string,
    asinId: string,
    code: string
  ) => {
    setError(null);
    const { data, error: err } = await renameAsinOrder(supabase, asinId, code);
    if (err || !data) {
      setError(err ?? "Failed to rename ASIN.");
      return;
    }
    setBrands((prev) =>
      prev.map((b) =>
        b.id === brandId
          ? {
              ...b,
              products: b.products.map((p) =>
                p.id === productId
                  ? {
                      ...p,
                      asins: p.asins
                        .map((a) =>
                          a.id === asinId ? { ...a, asin: data.asin } : a
                        )
                        .sort((a, c) => a.asin.localeCompare(c.asin)),
                    }
                  : p
              ),
            }
          : b
      )
    );
    setRenamingId(null);
    showToast("Renamed");
  };

  const handleToggleBrandHidden = async (brandId: string) => {
    const target = brands.find((b) => b.id === brandId);
    if (!target) return;
    setError(null);
    const { data, error: err } = await toggleBrandHidden(
      supabase,
      brandId,
      !target.is_hidden
    );
    if (err || !data) {
      setError(err ?? "Failed to update brand visibility.");
      return;
    }
    setBrands((prev) =>
      prev.map((b) =>
        b.id === brandId ? { ...b, is_hidden: data.is_hidden } : b
      )
    );
    showToast(data.is_hidden ? "Hidden" : "Visible");
  };

  const handleToggleProductHidden = async (
    brandId: string,
    productId: string
  ) => {
    const brand = brands.find((b) => b.id === brandId);
    const target = brand?.products.find((p) => p.id === productId);
    if (!target) return;
    setError(null);
    const { data, error: err } = await toggleProductHidden(
      supabase,
      productId,
      !target.is_hidden
    );
    if (err || !data) {
      setError(err ?? "Failed to update product visibility.");
      return;
    }
    setBrands((prev) =>
      prev.map((b) =>
        b.id === brandId
          ? {
              ...b,
              products: b.products.map((p) =>
                p.id === productId ? { ...p, is_hidden: data.is_hidden } : p
              ),
            }
          : b
      )
    );
    showToast(data.is_hidden ? "Hidden" : "Visible");
  };

  const handleToggleAsinHidden = async (
    brandId: string,
    productId: string,
    asinId: string
  ) => {
    const brand = brands.find((b) => b.id === brandId);
    const product = brand?.products.find((p) => p.id === productId);
    const target = product?.asins.find((a) => a.id === asinId);
    if (!target) return;
    setError(null);
    const { data, error: err } = await toggleAsinOrderHidden(
      supabase,
      asinId,
      !target.is_hidden
    );
    if (err || !data) {
      setError(err ?? "Failed to update ASIN visibility.");
      return;
    }
    setBrands((prev) =>
      prev.map((b) =>
        b.id === brandId
          ? {
              ...b,
              products: b.products.map((p) =>
                p.id === productId
                  ? {
                      ...p,
                      asins: p.asins.map((a) =>
                        a.id === asinId
                          ? { ...a, is_hidden: data.is_hidden }
                          : a
                      ),
                    }
                  : p
              ),
            }
          : b
      )
    );
    showToast(data.is_hidden ? "Hidden" : "Visible");
  };

  const handleExecuteConfirm = async () => {
    if (!pendingConfirm || mutating) return;
    setMutating(true);
    setError(null);

    try {
      if (pendingConfirm.kind === "delete-brand") {
        const targetId = pendingConfirm.brand.id;
        const { error: err } = await deleteBrand(supabase, targetId);
        setPendingConfirm(null);
        if (err) {
          setError(err);
          return;
        }
        setBrands((prev) => prev.filter((b) => b.id !== targetId));
        if (brandFilter === targetId) setBrandFilter("");
        showToast("Deleted");
        return;
      }

      if (pendingConfirm.kind === "delete-product") {
        const { brand, product } = pendingConfirm;
        const { error: err } = await deleteProduct(supabase, product.id);
        setPendingConfirm(null);
        if (err) {
          setError(err);
          return;
        }
        setBrands((prev) =>
          prev.map((b) =>
            b.id === brand.id
              ? { ...b, products: b.products.filter((p) => p.id !== product.id) }
              : b
          )
        );
        showToast("Deleted");
        return;
      }

      if (pendingConfirm.kind === "delete-asin") {
        const { brand, product, asin } = pendingConfirm;
        const { error: err } = await deleteAsinOrder(supabase, asin.id);
        setPendingConfirm(null);
        if (err) {
          setError(err);
          return;
        }
        setBrands((prev) =>
          prev.map((b) =>
            b.id === brand.id
              ? {
                  ...b,
                  products: b.products.map((p) =>
                    p.id === product.id
                      ? { ...p, asins: p.asins.filter((a) => a.id !== asin.id) }
                      : p
                  ),
                }
              : b
          )
        );
        showToast("Deleted");
      }
    } finally {
      setMutating(false);
    }
  };

  const confirmProps = (() => {
    if (!pendingConfirm) return null;
    if (pendingConfirm.kind === "delete-brand") {
      const { brand } = pendingConfirm;
      const pCount = brand.products.length;
      const aCount = brand.products.reduce((acc, p) => acc + p.asins.length, 0);
      return {
        title: `Delete brand "${brand.name}"?`,
        description: `This will also delete ${pCount} ${
          pCount === 1 ? "product" : "products"
        } and ${aCount} ${aCount === 1 ? "ASIN" : "ASINs"}.`,
        confirmLabel: "Delete brand",
        confirmVariant: "danger" as const,
      };
    }
    if (pendingConfirm.kind === "delete-product") {
      const { product } = pendingConfirm;
      const aCount = product.asins.length;
      return {
        title: `Delete product "${product.name}"?`,
        description: `This will also delete ${aCount} ${
          aCount === 1 ? "ASIN" : "ASINs"
        } under this product.`,
        confirmLabel: "Delete product",
        confirmVariant: "danger" as const,
      };
    }
    const { asin } = pendingConfirm;
    return {
      title: `Delete ASIN "${asin.asin}"?`,
      description: "This will permanently delete this ASIN order.",
      warning:
        asin.submission_count > 0
          ? `This ASIN already has ${asin.submission_count} submission${
              asin.submission_count === 1 ? "" : "s"
            } and may be blocked by existing orders. Hide it instead if in use.`
          : undefined,
      confirmLabel: "Delete ASIN",
      confirmVariant: "danger" as const,
    };
  })();

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="Form Data Editor"
        subtitle="Manage buyer form catalog (Brands, Products, ASINs) and dropdown options (Managers, Deal Types, Platforms)."
        actions={
          <Button
            variant="secondary"
            disabled={refreshing}
            onClick={handleRefresh}
            className="w-full sm:w-auto"
          >
            <RefreshCw
              className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </Button>
        }
      />

      {/* Section Switcher */}
      <div className="overflow-x-auto no-scrollbar">
        <div
          role="tablist"
          aria-label="Form data editor sections"
          className="inline-flex items-center gap-1 rounded-lg bg-surface-2 p-1.5 border border-border min-w-full sm:min-w-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={editorTab === "catalog"}
            onClick={() => setEditorTab("catalog")}
            className={`flex-1 sm:flex-initial whitespace-nowrap px-4 py-2 rounded-md text-[14px] font-semibold transition-all duration-150 min-h-[38px] ${
              editorTab === "catalog"
                ? "bg-surface text-foreground border border-border shadow-sm"
                : "border border-transparent text-muted hover:text-foreground hover:bg-surface/50"
            }`}
          >
            Brands, Products &amp; ASINs
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={editorTab === "dropdowns"}
            onClick={() => setEditorTab("dropdowns")}
            className={`flex-1 sm:flex-initial whitespace-nowrap px-4 py-2 rounded-md text-[14px] font-semibold transition-all duration-150 min-h-[38px] ${
              editorTab === "dropdowns"
                ? "bg-surface text-foreground border border-border shadow-sm"
                : "border border-transparent text-muted hover:text-foreground hover:bg-surface/50"
            }`}
          >
            Buyer Dropdowns (Manager / Deal Type / Platform)
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-2 rounded-md bg-danger-soft border border-danger/30 px-4 py-3 text-sm text-danger"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="text-danger hover:opacity-80"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Toast */}
      <Toast
        message={toast}
        tone="success"
        onDismiss={() => setToast(null)}
      />

      {editorTab === "dropdowns" ? (
        <FormOptionsEditor
          initialOptions={formOptions}
          onToast={showToast}
        />
      ) : (
        <>
          {/* Live Stats */}
          <SchemaStats brands={brands} />

      {/* Toolbar */}
      <SchemaToolbar
        search={search}
        onSearchChange={setSearch}
        brandFilter={brandFilter}
        onBrandFilterChange={setBrandFilter}
        brands={brands}
        showHidden={showHidden}
        onShowHiddenChange={setShowHidden}
        onExpandAll={handleExpandAll}
        onCollapseAll={handleCollapseAll}
        onAddBrandClick={() => {
          clearAddStates();
          setAddingBrand(true);
        }}
      />

      {/* 3-Level Expandable Table */}
      <SchemaTable
        brands={visibleBrands}
        expandedBrands={effectiveExpandedBrands}
        expandedProducts={effectiveExpandedProducts}
        addingBrand={addingBrand}
        addingProductForBrandId={addingProductForBrandId}
        addingAsinForProductId={addingAsinForProductId}
        renamingId={renamingId}
        onToggleBrand={handleToggleBrand}
        onToggleProduct={handleToggleProduct}
        onStartAddProduct={(brandId) => {
          clearAddStates();
          setExpandedBrands((prev) => new Set(prev).add(brandId));
          setAddingProductForBrandId(brandId);
        }}
        onStartAddAsin={(brandId, productId) => {
          clearAddStates();
          setExpandedBrands((prev) => new Set(prev).add(brandId));
          setExpandedProducts((prev) => new Set(prev).add(productId));
          setAddingAsinForProductId(productId);
        }}
        onCancelAdd={clearAddStates}
        onConfirmAddBrand={handleConfirmAddBrand}
        onConfirmAddProduct={handleConfirmAddProduct}
        onConfirmAddAsin={handleConfirmAddAsin}
        validateBrandName={validateBrandName}
        validateProductName={validateProductName}
        validateAsinCode={validateAsinCode}
        onStartRename={(id) => {
          clearAddStates();
          setRenamingId(id);
        }}
        onCancelRename={() => setRenamingId(null)}
        onRenameBrand={handleRenameBrand}
        onRenameProduct={handleRenameProduct}
        onRenameAsin={handleRenameAsin}
        onToggleBrandHidden={handleToggleBrandHidden}
        onToggleProductHidden={handleToggleProductHidden}
        onToggleAsinHidden={handleToggleAsinHidden}
        onDeleteBrand={(brand) =>
          setPendingConfirm({ kind: "delete-brand", brand })
        }
        onDeleteProduct={(brand, product) =>
          setPendingConfirm({ kind: "delete-product", brand, product })
        }
        onDeleteAsin={(brand, product, asin) =>
          setPendingConfirm({ kind: "delete-asin", brand, product, asin })
        }
      />

          {/* Live Buyer Options Preview */}
          <BuyerOptionsPreview brands={brands} />
        </>
      )}

      {/* Confirmation Dialog */}
      {confirmProps && (
        <ConfirmDialog
          open={Boolean(pendingConfirm)}
          title={confirmProps.title}
          description={confirmProps.description}
          warning={confirmProps.warning}
          confirmLabel={confirmProps.confirmLabel}
          confirmVariant={confirmProps.confirmVariant}
          loading={mutating}
          onConfirm={handleExecuteConfirm}
          onCancel={() => {
            if (!mutating) setPendingConfirm(null);
          }}
        />
      )}
    </div>
  );
}
