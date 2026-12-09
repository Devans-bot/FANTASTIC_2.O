"use client";

import { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, RefreshCw, X } from "lucide-react";
import ConfirmDialog from "@/components/admin/schema/ConfirmDialog";
import SchemaStats from "@/components/admin/schema/SchemaStats";
import SchemaTable from "@/components/admin/schema/SchemaTable";
import SchemaToolbar from "@/components/admin/schema/SchemaToolbar";
import {
  createAsinOrder,
  createBrand,
  createProduct,
  deleteAsinOrder,
  deleteBrand,
  deleteProduct,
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
import type { AsinOrder } from "@/types/db";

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
  currentUserId: string;
}

export default function SchemaManager({
  initialBrands,
  currentUserId,
}: SchemaManagerProps) {
  const supabase = createClient();

  const [brands, setBrands] = useState<SchemaBrandNode[]>(initialBrands);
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
    const { data, error: err } = await fetchSchemaHierarchy(supabase);
    if (err) {
      setError(err);
    } else {
      setBrands(data);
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
    if (!pendingConfirm) return;
    setError(null);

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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            Article Schema Management
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Overview of every brand, its products, and their ASINs in Supabase.
          </p>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={handleRefresh}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw
            className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-2 rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="text-red-500 hover:text-red-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-lg bg-gray-900 text-white px-4 py-2.5 text-sm shadow-lg"
        >
          <CheckCircle2 className="w-4 h-4 text-green-400" />
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss toast"
            className="text-gray-400 hover:text-white ml-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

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

      {/* Confirmation Dialog */}
      {confirmProps && (
        <ConfirmDialog
          open={Boolean(pendingConfirm)}
          title={confirmProps.title}
          description={confirmProps.description}
          warning={confirmProps.warning}
          confirmLabel={confirmProps.confirmLabel}
          confirmVariant={confirmProps.confirmVariant}
          onConfirm={handleExecuteConfirm}
          onCancel={() => setPendingConfirm(null)}
        />
      )}
    </div>
  );
}
