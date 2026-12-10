"use client";

// Filter bar for the Customers list: search, customer type, sort, and the
// Add Customer action.

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SortSelect, SortKey } from "@/components/ui/sort-select";
import { FilterBarShell, FilterField } from "@/components/shared/FilterBarShell";
import type { CustomerType } from "@/lib/customers/types";

const TYPE_LABELS: Record<string, string> = {
  "": "All Customers",
  RETAIL: "Retail",
  WHOLESALE: "Wholesale",
};

interface CustomerFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  type: CustomerType | "";
  onTypeChange: (value: CustomerType | "") => void;
  sort: SortKey;
  onSortChange: (value: SortKey) => void;
  onAdd: () => void;
}

export function CustomerFilterBar({
  search,
  onSearchChange,
  type,
  onTypeChange,
  sort,
  onSortChange,
  onAdd,
}: CustomerFilterBarProps) {
  return (
    <FilterBarShell
      columns={4}
      search={{
        value: search,
        onChange: onSearchChange,
        placeholder: "Search name, contact, or company...",
      }}
      action={
        <Button
          onClick={onAdd}
          className="h-9 px-4 font-semibold text-xs tracking-wider bg-[#0060B2] hover:bg-[#004888] text-white rounded-md shadow-none"
        >
          <Plus className="mr-1.5 h-4 w-4" /> Add Customer
        </Button>
      }
    >
      <FilterField label="Customer Type">
        <Select
          value={type || "all"}
          onValueChange={(value) => {
            if (!value || value === "all") {
              onTypeChange("");
            } else if (value === "RETAIL" || value === "WHOLESALE") {
              onTypeChange(value);
            }
          }}
        >
          <SelectTrigger className="w-full !h-9">
            <SelectValue placeholder="All Customers">
              {TYPE_LABELS[type || ""] ?? "All Customers"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            <SelectItem value="all">All Customers</SelectItem>
            <SelectItem value="RETAIL">Retail</SelectItem>
            <SelectItem value="WHOLESALE">Wholesale</SelectItem>
          </SelectContent>
        </Select>
      </FilterField>

      <SortSelect
        value={sort}
        onChange={onSortChange}
        showDefaultOption
        options={[
          "NAME_ASC",
          "NAME_DESC",
          "CREDIT_LIMIT_ASC",
          "CREDIT_LIMIT_DESC",
          "OUTSTANDING_ASC",
          "OUTSTANDING_DESC",
        ]}
        triggerClassName="w-full !h-9 px-2 text-sm"
      />
    </FilterBarShell>
  );
}
