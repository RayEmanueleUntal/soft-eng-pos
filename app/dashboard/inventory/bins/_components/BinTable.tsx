"use client";

// Presentational table for the Bin Locations list.

import { Eye, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BinLocation } from "@/lib/bin-locations/bin-locations";

interface BinTableProps {
  bins: BinLocation[];
  loading: boolean;
  onViewProducts: (bin: BinLocation) => void;
}

export function BinTable({ bins, loading, onViewProducts }: BinTableProps) {
  return (
    <Table>
      <TableHeader className="bg-muted/50">
        <TableRow>
          <TableHead className="w-20">ID</TableHead>
          <TableHead>Aisle Number</TableHead>
          <TableHead>Shelf Location</TableHead>
          <TableHead>Barcode Tag</TableHead>
          <TableHead className="w-32 text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading && bins.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={5}
              className="py-10 text-center text-muted-foreground"
            >
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span>Loading records...</span>
              </div>
            </TableCell>
          </TableRow>
        ) : bins.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={5}
              className="py-10 text-center text-muted-foreground"
            >
              No bin locations found.
            </TableCell>
          </TableRow>
        ) : (
          bins.map((bin) => (
            <TableRow key={bin.id}>
              <TableCell className="font-mono text-muted-foreground">
                #{bin.id}
              </TableCell>
              <TableCell className="font-mono font-semibold">
                {bin.aisle_number}
              </TableCell>
              <TableCell className="font-mono text-primary">
                {bin.shelf_location}
              </TableCell>
              <TableCell>
                <span className="font-mono text-[11px] border border-border bg-muted/50 px-1.5 py-0.5 rounded">
                  BIN-{bin.aisle_number.toUpperCase()}-
                  {bin.shelf_location.toUpperCase()}
                </span>
              </TableCell>
              <TableCell className="text-right">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onViewProducts(bin)}
                  className="h-8 gap-1.5 text-xs"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>View Products</span>
                </Button>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
