"use client";

// Presentational table for the Customers list.
// All data fetching, filtering, and pagination live in lib/customers/useCustomers.

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { CreditCard, Loader2, MoreVertical } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Customer } from "@/lib/customers/types";
import { formatPeso } from "@/lib/utils";

interface CustomerTableProps {
  customers: Customer[];
  loading: boolean;
  onEdit: (customer: Customer) => void;
  onSettleCredit: (customer: Customer) => void;
}

export function CustomerTable({
  customers,
  loading,
  onEdit,
  onSettleCredit,
}: CustomerTableProps) {
  return (
    <Table>
      <TableHeader className="bg-muted/50">
        <TableRow>
          <TableHead>Customer Name</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Contact Info</TableHead>
          <TableHead>Company</TableHead>
          <TableHead>Credit Limit</TableHead>
          <TableHead>Outstanding</TableHead>
          <TableHead className="w-[50px]" />
        </TableRow>
      </TableHeader>

      <TableBody
        className={
          loading && customers.length > 0
            ? "pointer-events-none opacity-50 transition-opacity"
            : ""
        }
      >
        {loading && customers.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={7}
              className="py-8 text-center text-muted-foreground"
            >
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span>Loading customers...</span>
              </div>
            </TableCell>
          </TableRow>
        ) : customers.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={7}
              className="py-8 text-center text-muted-foreground"
            >
              No customers found.
            </TableCell>
          </TableRow>
        ) : (
          customers.map((customer) => (
            <TableRow key={customer.id}>
              <TableCell className="max-w-[220px] font-medium text-foreground whitespace-normal break-words">
                {customer.name}
              </TableCell>

              <TableCell>
                <Badge
                  variant={
                    customer.type === "WHOLESALE" ? "default" : "secondary"
                  }
                >
                  {customer.type}
                </Badge>
              </TableCell>

              <TableCell className="max-w-[180px] text-muted-foreground whitespace-normal break-words">
                {customer.contact_number}
              </TableCell>

              <TableCell className="max-w-[220px] whitespace-normal break-words">
                {customer.wholesale?.company_name ?? "—"}
              </TableCell>

              <TableCell className="font-mono tabular-nums">
                {customer.wholesale
                  ? formatPeso(customer.wholesale.credit_limit)
                  : "—"}
              </TableCell>

              <TableCell className="font-mono tabular-nums">
                {customer.wholesale
                  ? formatPeso(customer.wholesale.outstanding_balance)
                  : "—"}
              </TableCell>

              <TableCell>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    className={buttonVariants({
                      variant: "ghost",
                      className: "h-8 w-8 p-0",
                    })}
                  >
                    <MoreVertical className="h-4 w-4 text-muted-foreground" />
                  </DropdownMenuTrigger>

                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      className="cursor-pointer"
                      onClick={() => onEdit(customer)}
                    >
                      Edit Profile
                    </DropdownMenuItem>

                    {customer.type === "WHOLESALE" &&
                      customer.wholesale && (
                        <DropdownMenuItem
                          className="cursor-pointer"
                          onClick={() => onSettleCredit(customer)}
                        >
                          <CreditCard className="mr-2 h-4 w-4" />
                          Settle Credit
                        </DropdownMenuItem>
                      )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
