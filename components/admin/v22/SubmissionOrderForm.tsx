"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, CheckCircle2, Loader2, Plus, X } from "lucide-react";
import SubmissionCounter from "@/components/admin/SubmissionCounter";
import {
  checkAsinExists,
  createAsinOrder,
  createBrand,
  createProduct,
  type SchemaBrandNode,
} from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/client";

const NEW_BRAND_OPTION = "__NEW_BRAND__";
const NEW_PRODUCT_OPTION = "__NEW_PRODUCT__";
const NEW_ASIN_OPTION = "__NEW_ASIN__";

interface SubmissionOrderFormProps {
  initialBrands: SchemaBrandNode[];
  currentUserId: string;
}

export default function SubmissionOrderForm({
  initialBrands,
  currentUserId,
}: SubmissionOrderFormProps) {
  const router = useRouter();
  const supabase = createClient();

  const [brands, setBrands] = useState<SchemaBrandNode[]>(initialBrands);
  const [brandId, setBrandId] = useState("");
  const [newBrandName, setNewBrandName] = useState("");
  const [newBrandError, setNewBrandError] = useState<string | null>(null);
  const [savingBrand, setSavingBrand] = useState(false);

  const [productId, setProductId] = useState("");
  const [newProductName, setNewProductName] = useState("");
  const [newProductError, setNewProductError] = useState<string | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);

  const [asinSelection, setAsinSelection] = useState("");
  const [newAsinCode, setNewAsinCode] = useState("");
  const [asinStatus, setAsinStatus] = useState<
    "idle" | "checking" | "available" | "duplicate"
  >("idle");

  const [limit, setLimit] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2500);
  };

  const selectedBrand = useMemo(
    () => brands.find((b) => b.id === brandId) ?? null,
    [brands, brandId]
  );

  const productsForBrand = selectedBrand?.products ?? [];

  const selectedProduct = useMemo(
    () => productsForBrand.find((p) => p.id === productId) ?? null,
    [productsForBrand, productId]
  );

  const asinsForProduct = selectedProduct?.asins ?? [];

  // Debounced ASIN uniqueness check against Supabase
  useEffect(() => {
    if (asinSelection !== NEW_ASIN_OPTION) {
      setAsinStatus("idle");
      return;
    }

    const normalized = newAsinCode.trim().toUpperCase();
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
  }, [asinSelection, newAsinCode, supabase]);

  const handleBrandChange = (nextBrandId: string) => {
    setBrandId(nextBrandId);
    setNewBrandName("");
    setNewBrandError(null);
    setProductId("");
    setNewProductName("");
    setNewProductError(null);
    setAsinSelection("");
    setNewAsinCode("");
    setError(null);
  };

  const handleConfirmAddBrand = async () => {
    const trimmed = newBrandName.trim();
    if (!trimmed) {
      setNewBrandError("Brand name is required.");
      return;
    }
    if (brands.some((b) => b.name.toLowerCase() === trimmed.toLowerCase())) {
      setNewBrandError("Already exists");
      return;
    }

    setSavingBrand(true);
    setNewBrandError(null);
    const { data, error: err } = await createBrand(supabase, trimmed);
    setSavingBrand(false);

    if (err || !data) {
      setNewBrandError(err ?? "Failed to create brand.");
      return;
    }

    setBrands((prev) =>
      [...prev, { ...data, products: [] }].sort((a, b) =>
        a.name.localeCompare(b.name)
      )
    );
    setBrandId(data.id);
    setNewBrandName("");
    setProductId("");
    setAsinSelection("");
    setNewAsinCode("");
    showToast(`Brand "${data.name}" added`);
  };

  const handleProductChange = (nextProductId: string) => {
    setProductId(nextProductId);
    setNewProductName("");
    setNewProductError(null);
    setAsinSelection("");
    setNewAsinCode("");
    setError(null);
  };

  const handleConfirmAddProduct = async () => {
    if (!brandId || brandId === NEW_BRAND_OPTION) return;
    const trimmed = newProductName.trim();
    if (!trimmed) {
      setNewProductError("Product name is required.");
      return;
    }
    if (
      productsForBrand.some(
        (p) => p.name.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setNewProductError("Already exists");
      return;
    }

    setSavingProduct(true);
    setNewProductError(null);
    const { data, error: err } = await createProduct(supabase, brandId, trimmed);
    setSavingProduct(false);

    if (err || !data) {
      setNewProductError(err ?? "Failed to create product.");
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
    setProductId(data.id);
    setNewProductName("");
    setAsinSelection("");
    setNewAsinCode("");
    showToast(`Product "${data.name}" added`);
  };

  const normalizedAsin = newAsinCode.trim().toUpperCase();
  const isValid =
    Boolean(brandId) &&
    brandId !== NEW_BRAND_OPTION &&
    Boolean(productId) &&
    productId !== NEW_PRODUCT_OPTION &&
    asinSelection === NEW_ASIN_OPTION &&
    normalizedAsin.length > 0 &&
    asinStatus !== "duplicate" &&
    asinStatus !== "checking" &&
    limit >= 1;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || submitting) return;

    setSubmitting(true);
    setError(null);

    const res = await createAsinOrder(supabase, {
      productId,
      asin: normalizedAsin,
      submissionLimit: limit,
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
    <>
      {toast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-lg bg-gray-900 text-white px-4 py-2.5 text-sm shadow-lg"
        >
          <CheckCircle2 className="w-4 h-4 text-green-400" />
          <span>{toast}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-lg border border-gray-200 shadow-sm p-5 sm:p-6 space-y-5"
      >
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. Brand */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="order-brand"
              className="block text-sm font-medium text-gray-700"
            >
              Brand <span className="text-red-500">*</span>
            </label>
            <Link
              href="/admin/schema"
              className="text-xs text-indigo-600 hover:underline"
            >
              Manage in Article Schema Management
            </Link>
          </div>

          {brandId === NEW_BRAND_OPTION ? (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <input
                  id="order-brand"
                  type="text"
                  autoFocus
                  disabled={savingBrand}
                  value={newBrandName}
                  onChange={(e) => {
                    setNewBrandName(e.target.value);
                    if (newBrandError) setNewBrandError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleConfirmAddBrand();
                    } else if (e.key === "Escape") {
                      e.preventDefault();
                      handleBrandChange("");
                    }
                  }}
                  placeholder="Enter new brand name..."
                  className={`flex-1 rounded-md border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 ${
                    newBrandError
                      ? "border-red-400 focus:border-red-500 focus:ring-red-500"
                      : "border-indigo-400 focus:border-indigo-500 focus:ring-indigo-500"
                  }`}
                />
                <button
                  type="button"
                  disabled={savingBrand}
                  onClick={handleConfirmAddBrand}
                  aria-label="Confirm add brand"
                  className="p-2 rounded-md bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {savingBrand ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  disabled={savingBrand}
                  onClick={() => handleBrandChange("")}
                  aria-label="Cancel add brand"
                  className="p-2 rounded-md border border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {newBrandError && (
                <p role="alert" className="text-xs text-red-600 font-medium">
                  {newBrandError}
                </p>
              )}
            </div>
          ) : (
            <select
              id="order-brand"
              required
              value={brandId}
              onChange={(e) => handleBrandChange(e.target.value)}
              className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">Select Brand...</option>
              {brands.map((b) => (
                <option
                  key={b.id}
                  value={b.id}
                  className={b.is_hidden ? "text-gray-400" : "text-gray-900"}
                >
                  {b.name}
                  {b.is_hidden ? " (Hidden)" : ""}
                </option>
              ))}
              <option value={NEW_BRAND_OPTION}>+ New brand</option>
            </select>
          )}
        </div>

        {/* 2. Product */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="order-product"
              className="block text-sm font-medium text-gray-700"
            >
              Product <span className="text-red-500">*</span>
            </label>
            <Link
              href="/admin/schema"
              className="text-xs text-indigo-600 hover:underline"
            >
              Manage in Article Schema Management
            </Link>
          </div>

          {productId === NEW_PRODUCT_OPTION ? (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <input
                  id="order-product"
                  type="text"
                  autoFocus
                  disabled={savingProduct}
                  value={newProductName}
                  onChange={(e) => {
                    setNewProductName(e.target.value);
                    if (newProductError) setNewProductError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleConfirmAddProduct();
                    } else if (e.key === "Escape") {
                      e.preventDefault();
                      handleProductChange("");
                    }
                  }}
                  placeholder={`Enter new product under ${selectedBrand?.name ?? "brand"}...`}
                  className={`flex-1 rounded-md border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 ${
                    newProductError
                      ? "border-red-400 focus:border-red-500 focus:ring-red-500"
                      : "border-indigo-400 focus:border-indigo-500 focus:ring-indigo-500"
                  }`}
                />
                <button
                  type="button"
                  disabled={savingProduct}
                  onClick={handleConfirmAddProduct}
                  aria-label="Confirm add product"
                  className="p-2 rounded-md bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {savingProduct ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  disabled={savingProduct}
                  onClick={() => handleProductChange("")}
                  aria-label="Cancel add product"
                  className="p-2 rounded-md border border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {newProductError && (
                <p role="alert" className="text-xs text-red-600 font-medium">
                  {newProductError}
                </p>
              )}
            </div>
          ) : (
            <select
              id="order-product"
              required
              disabled={!brandId || brandId === NEW_BRAND_OPTION}
              value={productId}
              onChange={(e) => handleProductChange(e.target.value)}
              className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-gray-100 disabled:text-gray-400"
            >
              <option value="">
                {!brandId || brandId === NEW_BRAND_OPTION
                  ? "Select a Brand first..."
                  : "Select Product..."}
              </option>
              {productsForBrand.map((p) => (
                <option
                  key={p.id}
                  value={p.id}
                  className={p.is_hidden ? "text-gray-400" : "text-gray-900"}
                >
                  {p.name}
                  {p.is_hidden ? " (Hidden)" : ""}
                </option>
              ))}
              <option value={NEW_PRODUCT_OPTION}>+ New product</option>
            </select>
          )}
        </div>

        {/* 3. ASIN */}
        <div className="space-y-2">
          <label
            htmlFor="order-asin"
            className="block text-sm font-medium text-gray-700"
          >
            ASIN <span className="text-red-500">*</span>
          </label>

          {asinSelection === NEW_ASIN_OPTION ? (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <input
                  id="order-asin"
                  type="text"
                  autoFocus
                  value={newAsinCode}
                  onChange={(e) =>
                    setNewAsinCode(e.target.value.toUpperCase().trim())
                  }
                  placeholder="e.g. B08N5WRWNW"
                  className={`flex-1 rounded-md border px-3 py-2 text-sm font-mono uppercase shadow-sm focus:outline-none focus:ring-1 ${
                    asinStatus === "duplicate"
                      ? "border-red-400 focus:border-red-500 focus:ring-red-500"
                      : "border-indigo-400 focus:border-indigo-500 focus:ring-indigo-500"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => {
                    setAsinSelection("");
                    setNewAsinCode("");
                  }}
                  aria-label="Back to ASIN list"
                  className="p-2 rounded-md border border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {asinStatus === "checking" && (
                <p className="text-xs text-gray-500 inline-flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" /> Checking ASIN
                  availability...
                </p>
              )}
              {asinStatus === "duplicate" && (
                <p
                  role="alert"
                  className="text-xs text-red-600 inline-flex items-center gap-1 font-medium"
                >
                  <AlertCircle className="w-3.5 h-3.5" /> This ASIN already
                  exists, change it
                </p>
              )}
              {asinStatus === "available" && (
                <p className="text-xs text-green-600 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> ASIN is available
                </p>
              )}
            </div>
          ) : (
            <select
              id="order-asin"
              required
              disabled={!productId || productId === NEW_PRODUCT_OPTION}
              value={asinSelection}
              onChange={(e) => setAsinSelection(e.target.value)}
              className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-gray-100 disabled:text-gray-400"
            >
              <option value="">
                {!productId || productId === NEW_PRODUCT_OPTION
                  ? "Select a Product first..."
                  : "Select + New ASIN code..."}
              </option>
              {asinsForProduct.map((a) => {
                const isFull = a.submission_count >= a.submission_limit;
                return (
                  <option
                    key={a.id}
                    value={a.id}
                    disabled
                    title="Already created in asin_orders"
                  >
                    {a.asin} — {a.submission_count}/{a.submission_limit}{" "}
                    {isFull ? "(Full)" : "(Active)"}
                    {a.is_hidden ? " (Hidden)" : ""}
                  </option>
                );
              })}
              <option value={NEW_ASIN_OPTION}>+ New ASIN code</option>
            </select>
          )}
        </div>

        {/* 4. Submission Limit */}
        <div className="space-y-1.5">
          <label
            htmlFor="order-limit"
            className="block text-sm font-medium text-gray-700"
          >
            Submission limit <span className="text-red-500">*</span>
          </label>
          <div>
            <SubmissionCounter
              id="order-limit"
              value={limit}
              min={1}
              onChange={setLimit}
            />
          </div>
        </div>

        {/* 5. Submit */}
        <div className="pt-2 flex flex-col sm:flex-row sm:justify-end gap-3 border-t border-gray-100">
          <button
            type="button"
            disabled={submitting}
            onClick={() => router.push("/admin/orders")}
            className="w-full sm:w-auto px-4 py-2.5 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!isValid || submitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-md bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            {submitting ? "Creating..." : "Create ASIN Order"}
          </button>
        </div>
      </form>
    </>
  );
}
