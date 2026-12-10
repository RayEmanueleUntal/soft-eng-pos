// Filter bar for the admin Expenses page of the POS system.
// Search filters the loaded page in the parent. Category, payment method, and dates stay server filters.
// Used only by /dashboard/admin/expenses.
"use client";

import { useEffect, useState } from "react";
import { Plus, RefreshCw, X } from "lucide-react";

import { FilterBarShell, FilterField } from "@/components/shared/FilterBarShell";
import { Button } from "@/components/ui/button";
import { DateRangeFilter } from "@/components/ui/date-range-filter";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EMPTY_EXPENSE_FILTERS,
  EXPENSE_CATEGORY_LABELS,
  formatPaymentMethodLabel,
  type ExpenseFilters,
} from "@/lib/admin/expense-types";
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  type ExpenseCategory,
  type PaymentMethod,
} from "@/lib/analytics/types";

interface ExpenseFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  filters: ExpenseFilters;
  onFiltersChange: (filters: ExpenseFilters) => void;
  onCreate: () => void;
  onRefresh: () => void;
  loading?: boolean;
}

// Returns true when both dates are set and the end date is before the start date.
export function isInvalidDateRange(filters: ExpenseFilters): boolean {
  return Boolean(
    filters.startDate && filters.endDate && filters.endDate < filters.startDate,
  );
}

// Renders search plus the category, payment method, and date filters.
export function ExpenseFilterBar({
  search,
  onSearchChange,
  filters,
  onFiltersChange,
  onRefresh,
  onCreate,
  loading = false,
}: ExpenseFilterBarProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const hasActiveFilters = Boolean(
    search ||
      filters.category ||
      filters.payment_method ||
      filters.startDate ||
      filters.endDate,
  );
  const invalidRange = isInvalidDateRange(filters);

  const formatTitleCase = (str: string) =>
    str
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (char) => char.toUpperCase());

  return (
    <div className="space-y-2">
      <FilterBarShell
        columns={5}
        search={{
          value: search,
          onChange: onSearchChange,
          placeholder: "Search category, payment, amount, or notes...",
        }}
        action={
          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  onSearchChange("");
                  onFiltersChange({ ...EMPTY_EXPENSE_FILTERS });
                }}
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
              disabled={mounted && loading}
              className="h-9 w-9 rounded-[2px] shrink-0"
              title="Refresh expenses"
              aria-label="Refresh expenses"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${mounted && loading ? "animate-spin" : ""}`}
              />
            </Button>
            <Button
              onClick={onCreate}
              className="h-9 bg-[#0060B2] hover:bg-[#004888] text-white font-semibold text-xs tracking-wide rounded-md px-3 flex items-center gap-1.5 shadow-none"
            >
              <Plus className="h-4 w-4" /> New Expense
            </Button>
          </div>
        }
      >
        <FilterField label="Category">
          <Select
            value={filters.category || "ALL"}
            onValueChange={(value) =>
              onFiltersChange({
                ...filters,
                category:
                  !value || value === "ALL" ? "" : (value as ExpenseCategory),
              })
            }
          >
            <SelectTrigger className="w-full !h-9 text-sm rounded-[2px]">
              <SelectValue placeholder="All Categories">
                {(value: string) =>
                  value === "ALL"
                    ? "All Categories"
                    : formatTitleCase(
                        EXPENSE_CATEGORY_LABELS[value as ExpenseCategory] ??
                          value,
                      )
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              <SelectItem value="ALL">All Categories</SelectItem>
              {EXPENSE_CATEGORIES.map((category) => (
                <SelectItem key={category} value={category}>
                  {formatTitleCase(
                    EXPENSE_CATEGORY_LABELS[category] ?? category,
                  )}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField label="Payment Method">
          <Select
            value={filters.payment_method || "ALL"}
            onValueChange={(value) =>
              onFiltersChange({
                ...filters,
                payment_method:
                  !value || value === "ALL" ? "" : (value as PaymentMethod),
              })
            }
          >
            <SelectTrigger className="w-full !h-9 text-sm rounded-[2px]">
              <SelectValue placeholder="All Payment Methods">
                {(value: string) =>
                  value === "ALL"
                    ? "All Payment Methods"
                    : formatPaymentMethodLabel(value)
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              <SelectItem value="ALL">All Payment Methods</SelectItem>
              {PAYMENT_METHODS.map((method) => (
                <SelectItem key={method} value={method}>
                  {formatPaymentMethodLabel(method)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>

        <DateRangeFilter
          startDate={filters.startDate}
          endDate={filters.endDate}
          onStartDateChange={(startDate) =>
            onFiltersChange({ ...filters, startDate })
          }
          onEndDateChange={(endDate) =>
            onFiltersChange({ ...filters, endDate })
          }
          inputClassName="h-9"
        />
      </FilterBarShell>

      {invalidRange && (
        <p className="text-xs text-destructive">
          End date must be on or after the start date.
        </p>
      )}
    </div>
  );
}
