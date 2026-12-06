"use client";

// Filter bar for Staff Management: search, role, account status, sort, and
// the New Staff action.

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
import { AssignedRole } from "@/lib/staff/types";

type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";
type RoleFilter = "ALL" | AssignedRole;

const STATUS_LABELS: Record<StatusFilter, string> = {
  ALL: "All Status",
  ACTIVE: "Active",
  INACTIVE: "Inactive",
};

function formatRole(role: AssignedRole | string) {
  return String(role)
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

interface StaffFilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  role: RoleFilter;
  onRoleChange: (value: RoleFilter) => void;
  status: StatusFilter;
  onStatusChange: (value: StatusFilter) => void;
  statusCounts: Record<StatusFilter, number>;
  sort: SortKey;
  onSortChange: (value: SortKey) => void;
  onAdd: () => void;
}

export function StaffFilterBar({
  search,
  onSearchChange,
  role,
  onRoleChange,
  status,
  onStatusChange,
  statusCounts,
  sort,
  onSortChange,
  onAdd,
}: StaffFilterBarProps) {
  return (
    <FilterBarShell
      columns={5}
      search={{
        value: search,
        onChange: onSearchChange,
        placeholder: "Search staff...",
      }}
      action={
        <Button
          onClick={onAdd}
          className="h-9 px-4 font-semibold text-xs tracking-wider bg-[#0060B2] hover:bg-[#004888] text-white rounded-md shadow-none"
        >
          <Plus className="mr-1.5 h-4 w-4" /> New Staff
        </Button>
      }
    >
      <FilterField label="Role">
        <Select<RoleFilter>
          value={role}
          onValueChange={(val) => onRoleChange(val ?? "ALL")}
        >
          <SelectTrigger className="w-full !h-9">
            <SelectValue placeholder="All Roles">
              {role === "ALL" ? "All Roles" : formatRole(role)}
            </SelectValue>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            <SelectItem value="ALL">All Roles</SelectItem>
            {Object.values(AssignedRole).map((r) => (
              <SelectItem key={r} value={r}>
                {formatRole(r)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterField>

      <FilterField label="Account Status">
        <Select<StatusFilter>
          value={status}
          onValueChange={(val) => onStatusChange(val ?? "ALL")}
        >
          <SelectTrigger className="w-full !h-9">
            <SelectValue placeholder="All Status">
              {STATUS_LABELS[status]}
            </SelectValue>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {(Object.keys(STATUS_LABELS) as StatusFilter[]).map((key) => (
              <SelectItem key={key} value={key}>
                {STATUS_LABELS[key]}
                {key !== "ALL" ? ` (${statusCounts[key]})` : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterField>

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
