// Filter row for the products catalog page.
// Search, category, and sort sit in FilterBarShell; the page owns their state.
// Sort keys stay on mapSortKeyToApiParams, without a date sort.
"use client";

import type { ReactNode } from "react";
import { CategorySelect } from "@/components/ui/category-select";
import { SortSelect, SortKey } from "@/components/ui/sort-select";
import {
  FilterBarShell,
  FilterField,
} from "@/components/shared/FilterBarShell";
import { useProductCategories } from "@/lib/products/product-categories";

interface ProductSearchProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  categoryId: string;
  onCategoryChange: (value: string) => void;
  sort: SortKey;
  onSortChange: (value: SortKey) => void;
  actionSlot?: ReactNode;
}

// Renders the products search, category, and sort controls.
export function ProductSearch({
  searchTerm,
  onSearchChange,
  categoryId,
  onCategoryChange,
  sort,
  onSortChange,
  actionSlot,
}: ProductSearchProps) {
  const {
    categories,
    loading: categoriesLoading,
    error: categoriesError,
    refetch: refetchCategories,
  } = useProductCategories();

  return (
    <div className="w-full space-y-2">
      <FilterBarShell
        columns={4}
        search={{
          value: searchTerm,
          onChange: onSearchChange,
          placeholder: "Search by name, description, or SKU...",
        }}
        action={actionSlot}
      >
        <FilterField label="Category">
          <CategorySelect
            value={categoryId || null}
            onChange={(value) => onCategoryChange(value ?? "")}
            categories={categories.map((category) => ({
              id: category.id,
              name: category.name,
            }))}
            disabled={categoriesLoading}
          />
          {categoriesError && (
            <p className="text-xs text-destructive">
              {categoriesError}{" "}
              <button
                type="button"
                onClick={refetchCategories}
                className="underline underline-offset-2"
              >
                Retry
              </button>
            </p>
          )}
        </FilterField>

        <SortSelect
          value={sort}
          onChange={onSortChange}
          showDefaultOption
          options={[
            "NAME_ASC",
            "NAME_DESC",
            "COST_ASC",
            "COST_DESC",
            "RETAIL_ASC",
            "RETAIL_DESC",
            "ID_ASC",
            "ID_DESC",
          ]}
          triggerClassName="w-full !h-9 text-sm rounded-[2px]"
        />
      </FilterBarShell>
    </div>
  );
}
