"use client";

// Detail page body for a single bin location: header info cards plus the
// assigned-products table with search/category/sort filters.

import * as React from "react";
import { Layers, Package } from "lucide-react";
import { DetailShell } from "@/components/shared/DetailShell";
import { AlertBanner } from "@/components/shared/AlertBanner";
import { DataTableShell } from "@/components/shared/DataTableShell";
import { FilterBarShell, FilterField } from "@/components/shared/FilterBarShell";
import { SortSelect } from "@/components/ui/sort-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useBinView } from "@/lib/bin-locations/useBinView";
import { BinProductItem } from "@/lib/bin-locations/bin-products";

interface BinViewContentProps {
  aisle: string;
  shelf: string;
}

function ProductsTable({
  products,
  loading,
}: {
  products: BinProductItem[];
  loading: boolean;
}) {
  if (loading && products.length === 0) {
    return (
      <TableRow>
        <TableCell colSpan={3} className="py-10 text-center text-muted-foreground">
          Loading assigned products...
        </TableCell>
      </TableRow>
    );
  }
  if (products.length === 0) {
    return (
      <TableRow>
        <TableCell
          colSpan={3}
          className="py-10 text-center text-muted-foreground"
        >
          No products match the current filters.
        </TableCell>
      </TableRow>
    );
  }
  return (
    <>
      {products.map((item) => {
        const categoryLabel =
          item.category_name ||
          (item.categoryId ? `Category #${item.categoryId}` : "-");
        return (
          <TableRow key={item.id} className="text-xs">
            <TableCell className="align-top py-3 whitespace-normal max-w-[240px]">
              <div className="flex flex-col">
                <span className="font-medium text-xs text-foreground break-words">
                  {item.name}
                </span>
                <span className="font-mono text-[11px] text-muted-foreground break-all mt-0.5">
                  {item.sku ?? "-"}
                </span>
              </div>
              <div className="mt-2">
                {categoryLabel !== "-" ? (
                  <span className="inline-flex items-center rounded-md bg-muted border border-border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-foreground break-words">
                    {categoryLabel}
                  </span>
                ) : (
                  <span className="text-muted-foreground">-</span>
                )}
              </div>
            </TableCell>
            <TableCell className="align-top py-3 whitespace-normal max-w-[220px]">
              <div className="space-y-0.5 text-xs">
                <div>
                  <span className="text-muted-foreground">Size:</span>{" "}
                  <span className="font-medium text-foreground">
                    {item.size_dimensions || "-"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Thread:</span>{" "}
                  <span className="font-medium text-foreground">
                    {item.thread_type || "-"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Material:</span>{" "}
                  <span className="font-medium text-foreground">
                    {item.material_grade || "-"}
                  </span>
                </div>
              </div>
            </TableCell>
            <TableCell className="align-top py-3 text-right font-mono font-bold text-sm text-foreground tabular-nums whitespace-nowrap">
              {Number(item.current_quantity).toLocaleString()}
            </TableCell>
          </TableRow>
        );
      })}
    </>
  );
}

export function BinViewContent({ aisle, shelf }: BinViewContentProps) {
  const v = useBinView(aisle, shelf);
  const { bin } = v;

  const binTag = bin
    ? `BIN-${bin.aisle_number.toUpperCase()}-${bin.shelf_location.toUpperCase()}`
    : "Bin Location";

  return (
    <DetailShell
      title={binTag}
      backLabel="Back to Bin Locations"
      backHref="/dashboard/inventory/bins"
      loading={v.loading && !bin}
      loadingMessage="Loading bin location..."
      error={
        v.binError
          ? {
              title: "Bin not found",
              message: v.binError,
              actionLabel: "Back to Bin Locations",
            }
          : null
      }
      maxWidth="6xl"
    >
      {bin && (
        <div className="space-y-4">
          {/* Bin info cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-card border border-border p-4 rounded-md space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground font-medium text-xs">
                  Aisle Number:
                </span>
                <span className="font-mono font-bold text-primary">
                  {bin.aisle_number}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground font-medium text-xs">
                  Shelf Location:
                </span>
                <span className="font-mono font-bold text-foreground">
                  {bin.shelf_location}
                </span>
              </div>
            </div>
            <div className="border border-border rounded-md p-4 bg-primary/5 flex flex-col justify-center space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-primary text-[11px] font-mono uppercase">
                <Layers className="h-3.5 w-3.5" /> System Mapping Tag
              </div>
              <p className="font-mono text-xs text-foreground font-bold bg-card p-2 border border-border rounded-sm tracking-wider">
                {binTag}
              </p>
            </div>
          </div>

          {v.catalogError && (
            <AlertBanner
              variant="error"
              message={v.catalogError}
              onRetry={v.reload}
            />
          )}

          {/* Filters */}
          <FilterBarShell
            columns={4}
            gridClassName="lg:grid-cols-[1fr_1fr_1.4fr_0.8fr]"
            search={{
              value: v.searchInput,
              onChange: v.setSearchInput,
              placeholder: "Search products in this bin...",
            }}
          >
            <FilterField label="Category">
              <Select value={v.categoryId} onValueChange={(val) => v.setCategoryId(val ?? "ALL")}>
                <SelectTrigger className="w-full !h-9 min-w-[260px]">
                  <SelectValue placeholder="All Categories">
                    {(value: string) =>
                      value === "ALL"
                        ? "All Categories"
                        : (v.categories.find((c) => String(c.id) === value)
                            ?.name ?? "Select category")
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false} className="w-[280px] min-w-[280px]">
                  <SelectItem value="ALL">All Categories</SelectItem>
                  {v.categories.map((cat) => (
                    <SelectItem key={cat.id} value={String(cat.id)}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FilterField>
            <SortSelect
              value={v.sort}
              onChange={v.setSort}
              showDefaultOption
              options={["NAME_ASC", "NAME_DESC", "STOCK_ASC", "STOCK_DESC"]}
              triggerClassName="w-full !h-9 px-2 text-sm"
            />
          </FilterBarShell>

          {/* Products table */}
          <DataTableShell
            title={
              <span className="flex items-center gap-1.5">
                <Package className="h-4 w-4 text-primary" />
                Assigned Products
              </span>
            }
            totalRecords={v.totalRecords}
            pagination={{
              page: v.page,
              totalPages: v.totalPages,
              totalItems: v.totalRecords,
              pageSize: v.pageSize,
              itemLabel: "products",
              loading: v.productsLoading,
              onPageChange: v.setPage,
            }}
          >
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Specifications</TableHead>
                  <TableHead className="text-right">Current Qty</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <ProductsTable
                  products={v.products}
                  loading={v.productsLoading}
                />
              </TableBody>
            </Table>
          </DataTableShell>
        </div>
      )}
    </DetailShell>
  );
}
