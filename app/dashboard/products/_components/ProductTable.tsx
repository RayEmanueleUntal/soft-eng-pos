// Product catalog table for the products dashboard page.
// Loads GET /products with the current search, category, sort, and page.
// Create and edit success arrives through the session list notice.
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2 } from "lucide-react";
import { AddProductModal } from "./AddProductModal";
import { apiClient } from "@/lib/api";
import { getErrorMessage } from "@/lib/utils";
import type { Product } from "@/lib/products/types";
import { AlertBanner } from "@/components/shared/AlertBanner";
import { DataTableShell } from "@/components/shared/DataTableShell";
import { TagBadge } from "@/components/shared/TagBadge";

import { ProductSearch } from "./ProductSearch";
import { DeleteProductDialog } from "./DeleteProductDialog";
import { mapSortKeyToApiParams, SortKey } from "@/lib/utils/sort";
import { consumeProductsListNotice } from "./products-list-notice";

const LIMIT = 15;

// Loads, filters, and pages the product catalog, including delete.
export function ProductTable() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [sort, setSort] = useState<SortKey>("DEFAULT");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [productToDelete, setProductToDelete] = useState<Product | null>(null);

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  // Debounce ONLY text search inputs so dropdowns and pagination fire immediately
  const [debouncedSearch, setDebouncedSearch] = useState(searchTerm);

  useEffect(() => {
    const message = consumeProductsListNotice();
    if (message) setSuccessMsg(message);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const { sortBy, sortOrder } = mapSortKeyToApiParams(sort);

      const response = await apiClient.get("/products", {
        params: {
          search: debouncedSearch || undefined,
          thread: undefined,
          material: undefined,
          size: undefined,
          categoryId: categoryId ? Number(categoryId) : undefined,
          sortBy,
          sortOrder,
          page,
          limit: LIMIT,
        },
      });

      setProducts(response.data.data);
      setTotalPages(response.data.meta.totalPages);
      setTotal(response.data.meta.total);
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Failed to load products."));
    } finally {
      setLoading(false);
    }
  }, [
    debouncedSearch,
    categoryId,
    sort,
    page,
  ]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    if (!successMsg) return;
    const timer = setTimeout(() => setSuccessMsg(null), 4000);
    return () => clearTimeout(timer);
  }, [successMsg]);

  const formatPrice = (price: number | null) => {
    if (price === null || price === undefined) {
      return "-";
    }

    return `₱${Number(price).toFixed(2)}`;
  };

  const renderAltUoms = (product: Product) => {
    const uoms = product.uoms ?? [];
    if (uoms.length === 0) return null;

    const visible = uoms.slice(0, 2);

    return (
      <div className="mt-1.5 space-y-0.5 border-t pt-1.5">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Alt UoMs
        </div>
        {visible.map((uom) => (
          <div
            key={uom.id ?? uom.uom}
            className="font-mono text-[11px] leading-4 text-muted-foreground"
          >
            {uom.uom} ×{uom.conversion_factor} · cost{" "}
            {formatPrice(uom.calculated_cost_price)} · retail{" "}
            {formatPrice(uom.calculated_retail_price)} · wholesale{" "}
            {formatPrice(uom.calculated_wholesale_price)}
          </div>
        ))}
        {uoms.length > 2 && (
          <div className="text-[11px] text-muted-foreground">
            +{uoms.length - 2} more
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {successMsg && (
        <AlertBanner
          variant="success"
          message={successMsg}
          onDismiss={() => setSuccessMsg(null)}
        />
      )}

      {bannerError && (
        <AlertBanner
          variant="error"
          message={bannerError}
          onDismiss={() => setBannerError(null)}
        />
      )}

      <ProductSearch
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        categoryId={categoryId}
        onCategoryChange={(val) => {
          setCategoryId(val);
          setPage(1);
        }}
        sort={sort}
        onSortChange={(val) => {
          setSort(val);
          setPage(1);
        }}
        actionSlot={<AddProductModal />}
      />

      {error && (
        <AlertBanner
          variant="error"
          message={error}
          onRetry={fetchProducts}
        />
      )}

      <DataTableShell
        title="Product Profile List"
        totalRecords={total}
        pagination={{
          page,
          totalPages,
          totalItems: total,
          pageSize: LIMIT,
          itemLabel: "products",
          loading,
          onPageChange: setPage,
        }}
      >
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Specifications</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Retail</TableHead>
                <TableHead>Wholesale</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center">
                    Loading products...
                  </TableCell>
                </TableRow>
              ) : products.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="h-24 text-center text-muted-foreground"
                  >
                    No products found.
                  </TableCell>
                </TableRow>
              ) : (
                products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="align-top py-3 whitespace-normal">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-sm text-foreground break-words">
                            {product.name}
                          </span>

                          {product.needsRecount && (
                            <Badge
                              variant="destructive"
                              className="text-[10px] px-1.5 py-0"
                            >
                              Recount Required
                            </Badge>
                          )}
                        </div>

                        <span className="font-mono text-[11px] text-muted-foreground mt-0.5">
                          {product.sku ?? "-"}
                        </span>
                      </div>

                      <div className="mt-2">
                        <TagBadge>
                          {product.category_name ||
                            product.category?.name ||
                            (product.categoryId
                              ? `Category #${product.categoryId}`
                              : "-")}
                        </TagBadge>
                      </div>
                    </TableCell>

                    <TableCell className="align-top py-3 whitespace-normal">
                      <div className="space-y-0.5 text-xs break-words">
                        <div>
                          <span className="text-muted-foreground">Size:</span>{" "}
                          <span className="font-medium text-foreground">
                            {product.size_dimensions || "-"}
                          </span>
                        </div>

                        <div>
                          <span className="text-muted-foreground">Thread:</span>{" "}
                          <span className="font-medium text-foreground">
                            {product.thread_type || "-"}
                          </span>
                        </div>

                        <div>
                          <span className="text-muted-foreground">
                            Material:
                          </span>{" "}
                          <span className="font-medium text-foreground">
                            {product.material_grade || "-"}
                          </span>
                        </div>

                        {renderAltUoms(product)}
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="font-medium">
                        {product.current_quantity}
                      </div>

                      <div className="text-xs text-muted-foreground">
                        {product.base_uom}
                      </div>

                      {product.current_quantity <=
                        product.reorder_point_ROP && (
                        <Badge variant="secondary" className="mt-1">
                          Low Stock
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell>
                      {formatPrice(product.retail_price)}
                      <div className="text-xs text-muted-foreground">
                        per {product.base_uom}
                      </div>
                    </TableCell>

                    <TableCell>
                      {formatPrice(product.wholesale_price)}
                      <div className="text-xs text-muted-foreground">
                        per {product.base_uom}
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            router.push(
                              `/dashboard/products/edit/${product.id}`,
                            )
                          }
                          title="Edit product"
                        >
                          <Pencil />
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setProductToDelete(product)}
                          className="h-7 w-7 rounded-[2px] hover:bg-red-50 hover:text-red-700 inline-flex items-center justify-center"
                          title="Delete product"
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </DataTableShell>

      <DeleteProductDialog
        product={productToDelete}
        onClose={() => setProductToDelete(null)}
        onDeleted={(deletedProduct) => {
          setBannerError(null);
          setSuccessMsg(
            `Product "${deletedProduct.name}" deleted successfully.`,
          );
          fetchProducts();
        }}
        onError={(msg) => setBannerError(msg)}
      />
    </div>
  );
}
