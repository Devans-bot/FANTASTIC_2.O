"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, CheckCircle2, Loader2, Plus, X } from "lucide-react";
import SubmissionCounter from "@/components/admin/SubmissionCounter";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Toast } from "@/components/ui/toast";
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
  basePath?: "/admin" | "/employee";
}

export default function SubmissionOrderForm({
  initialBrands,
  currentUserId,
  basePath = "/admin",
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

    router.push(`${basePath}/orders?created=1`);
    router.refresh();
  };

  return (
    <>
      <Toast
        message={toast}
        tone="success"
        onDismiss={() => setToast(null)}
      />

      <form
        onSubmit={handleSubmit}
        className="bg-surface rounded-lg border border-border p-5 sm:p-6 space-y-6 pb-24 sm:pb-6"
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
        <FormField
          id="order-brand"
          label="Brand"
          required
          error={brandId === NEW_BRAND_OPTION ? newBrandError : null}
          labelRight={
            <Link
              href={`${basePath}/schema`}
              className="text-xs font-medium text-accent hover:underline"
            >
              Manage in Form Data Editor
            </Link>
          }
        >
          {brandId === NEW_BRAND_OPTION ? (
            <div className="flex items-center gap-2">
              <Input
                id="order-brand"
                type="text"
                autoFocus
                disabled={savingBrand}
                error={Boolean(newBrandError)}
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
              />
              <Button
                variant="primary"
                size="icon"
                loading={savingBrand}
                onClick={handleConfirmAddBrand}
                aria-label="Confirm add brand"
              >
                {!savingBrand && <Check className="w-4 h-4" />}
              </Button>
              <Button
                variant="secondary"
                size="icon"
                disabled={savingBrand}
                onClick={() => handleBrandChange("")}
                aria-label="Cancel add brand"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <Select
              id="order-brand"
              required
              value={brandId}
              onChange={(e) => handleBrandChange(e.target.value)}
            >
              <option value="">Select Brand...</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                  {b.is_hidden ? " (Hidden)" : ""}
                </option>
              ))}
              <option value={NEW_BRAND_OPTION}>+ New brand</option>
            </Select>
          )}
        </FormField>

        {/* 2. Product */}
        <FormField
          id="order-product"
          label="Product"
          required
          error={productId === NEW_PRODUCT_OPTION ? newProductError : null}
          labelRight={
            <Link
              href={`${basePath}/schema`}
              className="text-xs font-medium text-accent hover:underline"
            >
              Manage in Form Data Editor
            </Link>
          }
        >
          {productId === NEW_PRODUCT_OPTION ? (
            <div className="flex items-center gap-2">
              <Input
                id="order-product"
                type="text"
                autoFocus
                disabled={savingProduct}
                error={Boolean(newProductError)}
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
              />
              <Button
                variant="primary"
                size="icon"
                loading={savingProduct}
                onClick={handleConfirmAddProduct}
                aria-label="Confirm add product"
              >
                {!savingProduct && <Check className="w-4 h-4" />}
              </Button>
              <Button
                variant="secondary"
                size="icon"
                disabled={savingProduct}
                onClick={() => handleProductChange("")}
                aria-label="Cancel add product"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <Select
              id="order-product"
              required
              disabled={!brandId || brandId === NEW_BRAND_OPTION}
              value={productId}
              onChange={(e) => handleProductChange(e.target.value)}
            >
              <option value="">
                {!brandId || brandId === NEW_BRAND_OPTION
                  ? "Select a Brand first..."
                  : "Select Product..."}
              </option>
              {productsForBrand.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.is_hidden ? " (Hidden)" : ""}
                </option>
              ))}
              <option value={NEW_PRODUCT_OPTION}>+ New product</option>
            </Select>
          )}
        </FormField>

        {/* 3. ASIN */}
        <FormField
          id="order-asin"
          label="ASIN"
          required
          error={
            asinSelection === NEW_ASIN_OPTION && asinStatus === "duplicate"
              ? "This ASIN already exists, change it"
              : null
          }
        >
          {asinSelection === NEW_ASIN_OPTION ? (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Input
                  id="order-asin"
                  type="text"
                  autoFocus
                  error={asinStatus === "duplicate"}
                  value={newAsinCode}
                  onChange={(e) =>
                    setNewAsinCode(e.target.value.toUpperCase().trim())
                  }
                  placeholder="e.g. B08N5WRWNW"
                  className="font-mono uppercase"
                />
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={() => {
                    setAsinSelection("");
                    setNewAsinCode("");
                  }}
                  aria-label="Back to ASIN list"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              {asinStatus === "checking" && (
                <p className="text-xs text-muted inline-flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" /> Checking ASIN
                  availability...
                </p>
              )}
              {asinStatus === "available" && (
                <p className="text-xs text-success inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> ASIN is available
                </p>
              )}
            </div>
          ) : (
            <Select
              id="order-asin"
              required
              disabled={!productId || productId === NEW_PRODUCT_OPTION}
              value={asinSelection}
              onChange={(e) => setAsinSelection(e.target.value)}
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
            </Select>
          )}
        </FormField>

        {/* 4. Submission Limit */}
        <FormField id="order-limit" label="Submission limit" required>
          <div>
            <SubmissionCounter
              id="order-limit"
              value={limit}
              min={1}
              onChange={setLimit}
            />
          </div>
        </FormField>

        {/* 5. Submit (sticky bottom bar on mobile) */}
        <div className="fixed sm:static bottom-0 left-0 right-0 z-20 bg-surface/95 sm:bg-transparent backdrop-blur-md sm:backdrop-blur-none border-t border-border p-4 sm:p-0 sm:pt-4 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
          <Button
            variant="secondary"
            disabled={submitting}
            onClick={() => router.push(`${basePath}/orders`)}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={submitting}
            disabled={!isValid}
            className="w-full sm:w-auto"
          >
            {!submitting && <Plus className="w-4 h-4" />}
            {submitting ? "Creating..." : "Create Order Limit"}
          </Button>
        </div>
      </form>
    </>
  );
}
