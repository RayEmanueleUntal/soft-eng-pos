"use client";

// Presentational table for Staff Management.
// All data fetching, filtering, sorting, and pagination live in
// lib/staff/useStaff.

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Loader2 } from "lucide-react";
import { Staff } from "@/lib/staff/types";
import { StaffRow } from "./StaffRow";

interface StaffTableProps {
  staff: Staff[];
  loading: boolean;
  onEdit: (staff: Staff) => void;
  fetchingUserId: number | null;
}

export function StaffTable({
  staff,
  loading,
  onEdit,
  fetchingUserId,
}: StaffTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="bg-muted hover:bg-muted border-b border-border">
          <TableHead className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground font-semibold">
            Employee Name
          </TableHead>
          <TableHead className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground font-semibold">
            Role
          </TableHead>
          <TableHead className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground font-semibold">
            Account Status
          </TableHead>
          <TableHead className="w-[100px] text-[11px] font-mono uppercase tracking-wider text-muted-foreground font-semibold text-right pr-4">
            Actions
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading && staff.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={4}
              className="h-28 text-center text-muted-foreground font-sans text-xs"
            >
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span>Loading staff records...</span>
              </div>
            </TableCell>
          </TableRow>
        ) : staff.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={4}
              className="h-28 text-center text-muted-foreground font-sans text-xs"
            >
              {loading
                ? "Refreshing..."
                : "No staff members match the current filter."}
            </TableCell>
          </TableRow>
        ) : (
          staff.map((member) => (
            <StaffRow
              key={member.id}
              member={member}
              onEdit={onEdit}
              isFetchingDetails={fetchingUserId === member.id}
            />
          ))
        )}
      </TableBody>
    </Table>
  );
}
