"use client";

// Filter bar for the Bin Locations list: search, sort, and the
// Add Bin Location action.

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SortSelect, SortKey } from "@/components/ui/sort-select";
import { FilterBarShell } from "@/components/shared/FilterBarShell";

interface BinFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  sort: SortKey;
  onSortChange: (value: SortKey) => void;
  onAdd?: () => void;
}

export function BinFilterBar({
  search,
  onSearchChange,
  sort,
  onSortChange,
  onAdd,
}: BinFilterBarProps) {
  return (
    <FilterBarShell
      columns={3}
      search={{
        value: search,
        onChange: onSearchChange,
        placeholder: "Search by aisle or shelf...",
      }}
      action={
        onAdd ? (
          <Button
            onClick={onAdd}
            className="h-9 px-4 font-semibold text-xs tracking-wider bg-[#0060B2] hover:bg-[#004888] text-white rounded-md shadow-none"
          >
            <Plus className="mr-1.5 h-4 w-4" /> Add Bin Location
          </Button>
        ) : undefined
      }
    >
      <SortSelect
        value={sort}
        onChange={onSortChange}
        showDefaultOption
        options={["NAME_ASC", "NAME_DESC"]}
        triggerClassName="w-full !h-9 px-2 text-sm"
      />
    </FilterBarShell>
  );
}
