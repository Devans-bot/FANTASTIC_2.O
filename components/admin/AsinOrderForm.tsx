"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import ManageableSelect, {
  type ManageableItem,
} from "@/components/admin/ManageableSelect";
import SubmissionCounter from "@/components/admin/SubmissionCounter";
import {
  checkAsinExists,
  createAsinOrder,
  createBrand,
  createProduct,
  deleteBrand,
  deleteProduct,
  fetchProducts,
  renameBrand,
  renameProduct,
  toggleBrandHidden,
  toggleProductHidden,
} from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/client";
import type { Brand, Product } from "@/types/db";

interface AsinOrderFormProps {
  initialBrands: Brand[];
  currentUserId: string;
}

export default function AsinOrderForm({
  initialBrands,
  currentUserId,
}: AsinOrderFormProps) {
  const router = useRouter();
  const supabase = createClient();

  const [brands, setBrands] = useState<Brand[]>(initialBrands);
  const [selectedBrandId, setSelectedBrandId] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState("");

  const [asin, setAsin] = useState("");
  const [asinStatus, setAsinStatus] = useState<
    "idle" | "checking" | "available" | "duplicate"
  >("idle");
  const [submissionLimit, setSubmissionLimit] = useState(1);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load products whenever brand changes
  useEffect(() => {
    if (!selectedBrandId) {
      setProducts([]);
      setSelectedProductId("");
      return;
    }

    let cancelled = false;
    async function load() {
      setLoadingProducts(true);
      setSelectedProductId("");
      const { data, error: prodError } = await fetchProducts(
        supabase,
        selectedBrandId
      );
      if (cancelled) return;
      if (prodError) {
        setError(prodError);
      } else {
        setProducts(data);
      }
      setLoadingProducts(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [selectedBrandId, supabase]);

  // Debounced background ASIN uniqueness check
  useEffect(() => {
    const normalized = asin.trim().toUpperCase();
    if (!normalized) {
      setAsinStatus("idle");
      return;
    }

    setAsinStatus("checking");
    const timer = setTimeout(async () => {
      const { exists } = await checkAsinExists(supabase, normalized);
      setAsinStatus(exists ? "duplicate" : "available");
    }, 350);

    return () => clearTimeout(timer);
  }, [asin, supabase]);

  const handleAddBrand = async (
    name: string
  ): Promise<{ item: ManageableItem | null; error: string | null }> => {
    const { data, error: err } = await createBrand(supabase, name);
    if (data) {
      setBrands((prev) =>
        [...prev, data].sort((a, b) => a.name.localeCompare(b.name))
      );
    }
    return { item: data, error: err };
  };

  const handleRenameBrand = async (id: string, name: string) => {
    const { data, error: err } = await renameBrand(supabase, id, name);
    if (data) {
      setBrands((prev) =>
        prev
          .map((b) => (b.id === id ? data : b))
          .sort((a, b) => a.name.localeCompare(b.name))
      );
    }
    return { error: err };
  };

  const handleToggleBrandHidden = async (id: string, isHidden: boolean) => {
    const { data, error: err } = await toggleBrandHidden(supabase, id, isHidden);
    if (data) {
      setBrands((prev) => prev.map((b) => (b.id === id ? data : b)));
    }
    return { error: err };
  };

  const handleDeleteBrand = async (id: string) => {
    const { error: err } = await deleteBrand(supabase, id);
    if (!err) {
      setBrands((prev) => prev.filter((b) => b.id !== id));
    }
    return { error: err };
  };

  const handleAddProduct = async (
    name: string
  ): Promise<{ item: ManageableItem | null; error: string | null }> => {
    if (!selectedBrandId) {
      return { item: null, error: "Select a brand first." };
    }
    const { data, error: err } = await createProduct(
      supabase,
      selectedBrandId,
      name
    );
    if (data) {
      setProducts((prev) =>
        [...prev, data].sort((a, b) => a.name.localeCompare(b.name))
      );
    }
    return { item: data, error: err };
  };

  const handleRenameProduct = async (id: string, name: string) => {
    const { data, error: err } = await renameProduct(supabase, id, name);
    if (data) {
      setProducts((prev) =>
        prev
          .map((p) => (p.id === id ? data : p))
          .sort((a, b) => a.name.localeCompare(b.name))
      );
    }
    return { error: err };
  };

  const handleToggleProductHidden = async (id: string, isHidden: boolean) => {
    const { data, error: err } = await toggleProductHidden(
      supabase,
      id,
      isHidden
    );
    if (data) {
      setProducts((prev) => prev.map((p) => (p.id === id ? data : p)));
    }
    return { error: err };
  };

  const handleDeleteProduct = async (id: string) => {
    const { error: err } = await deleteProduct(supabase, id);
    if (!err) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
    }
    return { error: err };
  };

  const normalizedAsin = asin.trim().toUpperCase();
  const isFormValid =
    Boolean(selectedBrandId) &&
    Boolean(selectedProductId) &&
    normalizedAsin.length > 0 &&
    asinStatus !== "duplicate" &&
    asinStatus !== "checking" &&
    submissionLimit >= 1;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;

    setSubmitting(true);
    setError(null);

    const res = await createAsinOrder(supabase, {
      productId: selectedProductId,
      asin: normalizedAsin,
      submissionLimit,
      createdBy: currentUserId,
    });

    if (res.duplicateAsin) {
      setAsinStatus("duplicate");
      setSubmitting(false);
      return;
    }

    if (res.error) {
      setError(res.error);
      setSubmitting(false);
      return;
    }

    router.push("/admin/orders?created=1");
    router.refresh();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-surface rounded-lg border border-border shadow-sm p-5 sm:p-6 space-y-6"
    >
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-3.5 py-2.5 text-sm text-danger"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 1. Brand */}
      <ManageableSelect
        id="brand-select"
        label="Brand"
        placeholder="Select or add a brand..."
        items={brands}
        value={selectedBrandId}
        deleteWarning="Deleting this brand will permanently delete all of its products and ASIN orders as well."
        onChange={(id) => setSelectedBrandId(id)}
        onAdd={handleAddBrand}
        onRename={handleRenameBrand}
        onToggleHidden={handleToggleBrandHidden}
        onDelete={handleDeleteBrand}
      />

      {/* 2. Product */}
      <ManageableSelect
        id="product-select"
        label="Product"
        placeholder={
          !selectedBrandId
            ? "Select a brand first..."
            : loadingProducts
            ? "Loading products..."
            : "Select or add a product..."
        }
        items={products}
        value={selectedProductId}
        disabled={!selectedBrandId || loadingProducts}
        deleteWarning="Deleting this product will permanently delete all of its ASIN orders as well."
        onChange={(id) => setSelectedProductId(id)}
        onAdd={handleAddProduct}
        onRename={handleRenameProduct}
        onToggleHidden={handleToggleProductHidden}
        onDelete={handleDeleteProduct}
      />

      {/* 3. ASIN */}
      <div className="space-y-1.5">
        <label
          htmlFor="asin-input"
          className="block text-[13px] font-medium text-foreground"
        >
          ASIN <span className="text-danger">*</span>
        </label>
        <input
          id="asin-input"
          type="text"
          required
          value={asin}
          onChange={(e) => setAsin(e.target.value.toUpperCase().trim())}
          placeholder="e.g. B08N5WRWNW"
          className={`block w-full rounded-sm border bg-surface px-3 py-2 text-sm font-mono uppercase text-foreground placeholder:text-faint shadow-sm focus:outline-none focus:ring-2 ${
            asinStatus === "duplicate"
              ? "border-danger focus:border-danger focus:ring-danger/25"
              : "border-border-strong focus:border-accent focus:ring-ring"
          }`}
        />

        {asinStatus === "checking" && (
          <p className="text-xs text-muted inline-flex items-center gap-1">
            <Loader2 className="w-3 h-3 animate-spin" /> Checking ASIN
            availability...
          </p>
        )}
        {asinStatus === "duplicate" && (
          <p
            role="alert"
            className="text-xs text-danger inline-flex items-center gap-1 font-medium"
          >
            <AlertCircle className="w-3.5 h-3.5" /> This ASIN already exists,
            change it
          </p>
        )}
        {asinStatus === "available" && (
          <p className="text-xs text-success inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> ASIN is available
          </p>
        )}
      </div>

      {/* 4. Submission Limit */}
      <div className="space-y-1.5">
        <label
          htmlFor="submission-limit"
          className="block text-[13px] font-medium text-foreground"
        >
          Submission limit <span className="text-danger">*</span>
        </label>
        <div>
          <SubmissionCounter
            id="submission-limit"
            value={submissionLimit}
            min={1}
            onChange={setSubmissionLimit}
          />
        </div>
      </div>

      {/* 5. Submit */}
      <div className="pt-2 flex flex-col sm:flex-row sm:justify-end gap-3">
        <button
          type="button"
          onClick={() => router.push("/admin/orders")}
          className="w-full sm:w-auto px-4 py-2.5 rounded-md border border-border-strong bg-surface text-sm font-medium text-foreground hover:bg-surface-2"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!isFormValid || submitting}
          className="w-full sm:w-auto inline-flex items-center justify-center rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-accent-fg shadow-sm hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {submitting ? "Creating..." : "Create ASIN Order"}
        </button>
      </div>
    </form>
  );
}
