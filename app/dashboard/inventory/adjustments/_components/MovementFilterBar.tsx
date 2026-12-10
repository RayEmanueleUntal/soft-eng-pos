// Filter row for the stock adjustments page.
// Search, movement type, category, date range, and sort stay in this order.
// The page still owns the query that GET /inventory/movements receives.
"use client";

import { useState } from "react";
import { RefreshCw, X } from "lucide-react";
import { FilterBarShell, FilterField } from "@/components/shared/FilterBarShell";
import { Button } from "@/components/ui/button";
import { CategorySelect } from "@/components/ui/category-select";
import { DateRangeFilter } from "@/components/ui/date-range-filter";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SortSelect, SortKey } from "@/components/ui/sort-select";
import { StockAdjustmentModal } from "@/app/dashboard/inventory/_components/StockAdjustmentModal";
import { InventoryItem } from "@/lib/inventory/types";
import { StockMovementResponse } from "@/lib/inventory/stock-movement-api";

interface CategoryOption {
  id: number;
  name: string;
}

interface MovementFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  typeFilter: string;
  onTypeFilterChange: (value: string) => void;
  categoryFilter: string;
  onCategoryFilterChange: (value: string) => void;
  categories: CategoryOption[];
  startDate: string;
  onStartDateChange: (value: string) => void;
  endDate: string;
  onEndDateChange: (value: string) => void;
  sortKey: SortKey;
  onSortKeyChange: (value: SortKey) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onRefresh: () => void;
  onAdjustmentSuccess: (
    movement: StockMovementResponse,
    item: InventoryItem,
  ) => void;
}

const MOVEMENT_TYPE_LABELS: Record<string, string> = {
  ALL: "All Types",
  IN: "In",
  OUT: "Out",
  ADJUSTMENT: "Adjustment",
  SALE: "Sale",
  RETURN: "Return",
};

// Renders the adjustments filters and the button that opens the adjustment dialog.
export function MovementFilterBar({
  search,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
  categoryFilter,
  onCategoryFilterChange,
  categories,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  sortKey,
  onSortKeyChange,
  hasActiveFilters,
  onResetFilters,
  onRefresh,
  onAdjustmentSuccess,
}: MovementFilterBarProps) {
  const [adjustOpen, setAdjustOpen] = useState(false);

  return (
    <>
      <FilterBarShell
        columns={6}
        search={{
          value: search,
          onChange: onSearchChange,
          placeholder: "Search by name or SKU...",
        }}
        action={
          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onResetFilters}
                className="h-9 px-2 text-xs rounded-[2px] text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5 mr-1" />
                Clear
              </Button>
            )}
            <Button
              variant="outline"
              size="icon"
              onClick={onRefresh}
              className="h-9 w-9 rounded-[2px] shrink-0"
              title="Refresh movements"
              aria-label="Refresh movements"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
            
            {/* <Button
              type="button"
              onClick={() => setAdjustOpen(true)}
              className="h-9 px-4 font-semibold text-xs tracking-wider bg-[#0060B2] hover:bg-[#004888] text-white rounded-md shadow-none"
            >
              Adjust Stock
            </Button>
            */}
          </div>
        }
      >
        <FilterField label="Movement Type">
          <Select
            value={typeFilter}
            onValueChange={(val) => onTypeFilterChange(val ?? "ALL")}
          >
            <SelectTrigger className="w-full !h-9 text-sm rounded-[2px]">
              <SelectValue placeholder="All Types">
                {MOVEMENT_TYPE_LABELS[typeFilter] ?? "All Types"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              <SelectItem value="ALL">All Types</SelectItem>
              <SelectItem value="IN">In</SelectItem>
              <SelectItem value="OUT">Out</SelectItem>
              <SelectItem value="ADJUSTMENT">Adjustment</SelectItem>
              <SelectItem value="SALE">Sale</SelectItem>
              <SelectItem value="RETURN">Return</SelectItem>
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField label="Category">
          <CategorySelect
            value={categoryFilter === "ALL" ? null : categoryFilter}
            onChange={(value) => onCategoryFilterChange(value ?? "ALL")}
            categories={categories}
          />
        </FilterField>

        <DateRangeFilter
          startDate={startDate}
          endDate={endDate}
          onStartDateChange={onStartDateChange}
          onEndDateChange={onEndDateChange}
          inputClassName="h-9"
        />

        <SortSelect
          value={sortKey}
          onChange={onSortKeyChange}
          showDefaultOption
          options={[
            "NAME_ASC",
            "NAME_DESC",
            "STOCK_DESC",
            "STOCK_ASC",
            "DATE_DESC",
            "DATE_ASC",
          ]}
          labelOverrides={{
            STOCK_DESC: {
              shortLabel: "High to Low",
              menuLabel: "Qty Adj High to Low",
            },
            STOCK_ASC: {
              shortLabel: "Low to High",
              menuLabel: "Qty Adj Low to High",
            },
          }}
          triggerClassName="w-full !h-9 text-sm rounded-[2px]"
        />
      </FilterBarShell>

      <StockAdjustmentModal
        open={adjustOpen}
        onOpenChange={setAdjustOpen}
        onSuccess={onAdjustmentSuccess}
      />
    </>
  );
}
