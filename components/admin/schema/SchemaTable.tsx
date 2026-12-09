"use client";

import { Fragment } from "react";
import AddItemInline from "@/components/admin/schema/AddItemInline";
import AsinRow from "@/components/admin/schema/AsinRow";
import BrandRow from "@/components/admin/schema/BrandRow";
import ProductRow from "@/components/admin/schema/ProductRow";
import EmptyState from "@/components/common/EmptyState";
import type { SchemaBrandNode, SchemaProductNode } from "@/lib/queries/admin";
import type { AsinOrder } from "@/types/db";

interface SchemaTableProps {
  brands: SchemaBrandNode[];
  expandedBrands: Set<string>;
  expandedProducts: Set<string>;
  addingBrand: boolean;
  addingProductForBrandId: string | null;
  addingAsinForProductId: string | null;
  renamingId: string | null;
  onToggleBrand: (brandId: string) => void;
  onToggleProduct: (productId: string) => void;
  onStartAddProduct: (brandId: string) => void;
  onStartAddAsin: (brandId: string, productId: string) => void;
  onCancelAdd: () => void;
  onConfirmAddBrand: (name: string) => void;
  onConfirmAddProduct: (brandId: string, name: string) => void;
  onConfirmAddAsin: (
    brandId: string,
    productId: string,
    code: string,
    limit: number
  ) => void;
  validateBrandName: (name: string, excludeId?: string) => string | null;
  validateProductName: (
    brandId: string,
    name: string,
    excludeId?: string
  ) => string | null;
  validateAsinCode: (code: string, excludeId?: string) => string | null;
  onStartRename: (id: string) => void;
  onCancelRename: () => void;
  onRenameBrand: (brandId: string, name: string) => void;
  onRenameProduct: (brandId: string, productId: string, name: string) => void;
  onRenameAsin: (
    brandId: string,
    productId: string,
    asinId: string,
    code: string
  ) => void;
  onToggleBrandHidden: (brandId: string) => void;
  onToggleProductHidden: (brandId: string, productId: string) => void;
  onToggleAsinHidden: (
    brandId: string,
    productId: string,
    asinId: string
  ) => void;
  onDeleteBrand: (brand: SchemaBrandNode) => void;
  onDeleteProduct: (brand: SchemaBrandNode, product: SchemaProductNode) => void;
  onDeleteAsin: (
    brand: SchemaBrandNode,
    product: SchemaProductNode,
    asin: AsinOrder
  ) => void;
}

export default function SchemaTable({
  brands,
  expandedBrands,
  expandedProducts,
  addingBrand,
  addingProductForBrandId,
  addingAsinForProductId,
  renamingId,
  onToggleBrand,
  onToggleProduct,
  onStartAddProduct,
  onStartAddAsin,
  onCancelAdd,
  onConfirmAddBrand,
  onConfirmAddProduct,
  onConfirmAddAsin,
  validateBrandName,
  validateProductName,
  validateAsinCode,
  onStartRename,
  onCancelRename,
  onRenameBrand,
  onRenameProduct,
  onRenameAsin,
  onToggleBrandHidden,
  onToggleProductHidden,
  onToggleAsinHidden,
  onDeleteBrand,
  onDeleteProduct,
  onDeleteAsin,
}: SchemaTableProps) {
  if (brands.length === 0 && !addingBrand) {
    return (
      <EmptyState
        title="No matching items"
        description="Try adjusting your search or filter settings."
      />
    );
  }

  return (
    <div className="space-y-3 sm:space-y-0">
      {/* Desktop Table */}
      <div className="hidden sm:block bg-white rounded-lg border border-gray-200 shadow-sm overflow-x-auto max-h-[70vh] overflow-y-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50 sticky top-0 z-10 shadow-sm">
            <tr>
              <th className="py-3 pl-4 pr-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                Name
              </th>
              <th className="py-3 px-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                Items
              </th>
              <th className="py-3 px-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                Slots
              </th>
              <th className="py-3 px-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                Status
              </th>
              <th className="py-3 pl-3 pr-4 text-right text-xs font-semibold uppercase tracking-wider text-gray-600">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-200 bg-white">
            {addingBrand && (
              <tr className="bg-indigo-50/60">
                <td colSpan={5} className="py-3 px-4">
                  <AddItemInline
                    mode="brand"
                    placeholder="Enter new brand name..."
                    validateName={(v) => validateBrandName(v)}
                    onConfirm={(v) => onConfirmAddBrand(v)}
                    onCancel={onCancelAdd}
                  />
                </td>
              </tr>
            )}

            {brands.map((brand) => {
              const brandExpanded = expandedBrands.has(brand.id);
              return (
                <Fragment key={brand.id}>
                  <BrandRow
                    brand={brand}
                    isExpanded={brandExpanded}
                    isRenaming={renamingId === brand.id}
                    validateName={(v) => validateBrandName(v, brand.id)}
                    onToggleExpand={() => onToggleBrand(brand.id)}
                    onAddProduct={() => onStartAddProduct(brand.id)}
                    onStartRename={() => onStartRename(brand.id)}
                    onSaveRename={(name) => onRenameBrand(brand.id, name)}
                    onCancelRename={onCancelRename}
                    onToggleHidden={() => onToggleBrandHidden(brand.id)}
                    onDelete={() => onDeleteBrand(brand)}
                  />

                  {brandExpanded && (
                    <>
                      {addingProductForBrandId === brand.id && (
                        <tr className="bg-indigo-50/40">
                          <td colSpan={5} className="py-2.5 pl-12 pr-4">
                            <AddItemInline
                              mode="product"
                              placeholder={`New product under ${brand.name}...`}
                              validateName={(v) =>
                                validateProductName(brand.id, v)
                              }
                              onConfirm={(v) =>
                                onConfirmAddProduct(brand.id, v)
                              }
                              onCancel={onCancelAdd}
                            />
                          </td>
                        </tr>
                      )}

                      {brand.products.length === 0 ? (
                        <tr className="bg-gray-50/40">
                          <td
                            colSpan={5}
                            className="py-3 pl-12 pr-4 text-xs text-gray-500 italic"
                          >
                            No products yet, add one.
                          </td>
                        </tr>
                      ) : (
                        brand.products.map((product) => {
                          const productExpanded = expandedProducts.has(
                            product.id
                          );
                          return (
                            <Fragment key={product.id}>
                              <ProductRow
                                product={product}
                                brandHidden={brand.is_hidden}
                                isExpanded={productExpanded}
                                isRenaming={renamingId === product.id}
                                validateName={(v) =>
                                  validateProductName(brand.id, v, product.id)
                                }
                                onToggleExpand={() =>
                                  onToggleProduct(product.id)
                                }
                                onAddAsin={() =>
                                  onStartAddAsin(brand.id, product.id)
                                }
                                onStartRename={() => onStartRename(product.id)}
                                onSaveRename={(name) =>
                                  onRenameProduct(brand.id, product.id, name)
                                }
                                onCancelRename={onCancelRename}
                                onToggleHidden={() =>
                                  onToggleProductHidden(brand.id, product.id)
                                }
                                onDelete={() => onDeleteProduct(brand, product)}
                              />

                              {productExpanded && (
                                <>
                                  {addingAsinForProductId === product.id && (
                                    <tr className="bg-indigo-50/30">
                                      <td
                                        colSpan={5}
                                        className="py-2.5 pl-16 pr-4"
                                      >
                                        <AddItemInline
                                          mode="asin"
                                          placeholder="10-char ASIN (e.g. B08N5WRWNW)"
                                          validateName={(v) =>
                                            validateAsinCode(v)
                                          }
                                          onConfirm={(code, limit) =>
                                            onConfirmAddAsin(
                                              brand.id,
                                              product.id,
                                              code,
                                              limit ?? 5
                                            )
                                          }
                                          onCancel={onCancelAdd}
                                        />
                                      </td>
                                    </tr>
                                  )}

                                  {product.asins.length === 0 ? (
                                    <tr className="bg-white">
                                      <td
                                        colSpan={5}
                                        className="py-2.5 pl-16 pr-4 text-xs text-gray-400 italic"
                                      >
                                        No ASINs yet. Use + Add ASIN above.
                                      </td>
                                    </tr>
                                  ) : (
                                    product.asins.map((asin) => (
                                      <AsinRow
                                        key={asin.id}
                                        asin={asin}
                                        parentHidden={
                                          brand.is_hidden || product.is_hidden
                                        }
                                        isRenaming={renamingId === asin.id}
                                        validateCode={(v) =>
                                          validateAsinCode(v, asin.id)
                                        }
                                        onStartRename={() =>
                                          onStartRename(asin.id)
                                        }
                                        onSaveRename={(code) =>
                                          onRenameAsin(
                                            brand.id,
                                            product.id,
                                            asin.id,
                                            code
                                          )
                                        }
                                        onCancelRename={onCancelRename}
                                        onToggleHidden={() =>
                                          onToggleAsinHidden(
                                            brand.id,
                                            product.id,
                                            asin.id
                                          )
                                        }
                                        onDelete={() =>
                                          onDeleteAsin(brand, product, asin)
                                        }
                                      />
                                    ))
                                  )}
                                </>
                              )}
                            </Fragment>
                          );
                        })
                      )}
                    </>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked View */}
      <div className="sm:hidden space-y-3">
        {addingBrand && (
          <div className="bg-indigo-50 border border-indigo-200 rounded-md p-3">
            <AddItemInline
              mode="brand"
              placeholder="Enter new brand name..."
              validateName={(v) => validateBrandName(v)}
              onConfirm={(v) => onConfirmAddBrand(v)}
              onCancel={onCancelAdd}
            />
          </div>
        )}

        {brands.map((brand) => {
          const brandExpanded = expandedBrands.has(brand.id);
          return (
            <div key={brand.id} className="space-y-2">
              <BrandRow
                brand={brand}
                isExpanded={brandExpanded}
                isRenaming={renamingId === brand.id}
                validateName={(v) => validateBrandName(v, brand.id)}
                onToggleExpand={() => onToggleBrand(brand.id)}
                onAddProduct={() => onStartAddProduct(brand.id)}
                onStartRename={() => onStartRename(brand.id)}
                onSaveRename={(name) => onRenameBrand(brand.id, name)}
                onCancelRename={onCancelRename}
                onToggleHidden={() => onToggleBrandHidden(brand.id)}
                onDelete={() => onDeleteBrand(brand)}
              />

              {brandExpanded && (
                <div className="space-y-2">
                  {addingProductForBrandId === brand.id && (
                    <div className="ml-4 bg-indigo-50 border border-indigo-200 rounded-md p-3">
                      <AddItemInline
                        mode="product"
                        placeholder={`New product under ${brand.name}...`}
                        validateName={(v) => validateProductName(brand.id, v)}
                        onConfirm={(v) => onConfirmAddProduct(brand.id, v)}
                        onCancel={onCancelAdd}
                      />
                    </div>
                  )}

                  {brand.products.length === 0 ? (
                    <p className="ml-4 text-xs text-gray-500 italic py-1">
                      No products yet, add one.
                    </p>
                  ) : (
                    brand.products.map((product) => {
                      const productExpanded = expandedProducts.has(product.id);
                      return (
                        <div key={product.id} className="space-y-2">
                          <ProductRow
                            product={product}
                            brandHidden={brand.is_hidden}
                            isExpanded={productExpanded}
                            isRenaming={renamingId === product.id}
                            validateName={(v) =>
                              validateProductName(brand.id, v, product.id)
                            }
                            onToggleExpand={() => onToggleProduct(product.id)}
                            onAddAsin={() =>
                              onStartAddAsin(brand.id, product.id)
                            }
                            onStartRename={() => onStartRename(product.id)}
                            onSaveRename={(name) =>
                              onRenameProduct(brand.id, product.id, name)
                            }
                            onCancelRename={onCancelRename}
                            onToggleHidden={() =>
                              onToggleProductHidden(brand.id, product.id)
                            }
                            onDelete={() => onDeleteProduct(brand, product)}
                          />

                          {productExpanded && (
                            <div className="space-y-2">
                              {addingAsinForProductId === product.id && (
                                <div className="ml-8 bg-indigo-50 border border-indigo-200 rounded-md p-3">
                                  <AddItemInline
                                    mode="asin"
                                    placeholder="10-char ASIN (e.g. B08N5WRWNW)"
                                    validateName={(v) => validateAsinCode(v)}
                                    onConfirm={(code, limit) =>
                                      onConfirmAddAsin(
                                        brand.id,
                                        product.id,
                                        code,
                                        limit ?? 5
                                      )
                                    }
                                    onCancel={onCancelAdd}
                                  />
                                </div>
                              )}
                              {product.asins.map((asin) => (
                                <AsinRow
                                  key={asin.id}
                                  asin={asin}
                                  parentHidden={
                                    brand.is_hidden || product.is_hidden
                                  }
                                  isRenaming={renamingId === asin.id}
                                  validateCode={(v) =>
                                    validateAsinCode(v, asin.id)
                                  }
                                  onStartRename={() => onStartRename(asin.id)}
                                  onSaveRename={(code) =>
                                    onRenameAsin(
                                      brand.id,
                                      product.id,
                                      asin.id,
                                      code
                                    )
                                  }
                                  onCancelRename={onCancelRename}
                                  onToggleHidden={() =>
                                    onToggleAsinHidden(
                                      brand.id,
                                      product.id,
                                      asin.id
                                    )
                                  }
                                  onDelete={() =>
                                    onDeleteAsin(brand, product, asin)
                                  }
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
