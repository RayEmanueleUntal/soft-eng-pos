"use client";

// Settle-credit page body: customer balance summary, overdue status, and the
// payment form — the page replacement for the old CustomerPaymentModal.

import { AlertCircle, Loader2 } from "lucide-react";
import { DetailShell } from "@/components/shared/DetailShell";
import { AlertBanner } from "@/components/shared/AlertBanner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useSettleCredit } from "@/lib/customers/useSettleCredit";
import { formatPeso } from "@/lib/utils";

interface SettleCreditViewProps {
  customerId: number | null;
}

export function SettleCreditView({ customerId }: SettleCreditViewProps) {
  const s = useSettleCredit(customerId);
  const { customer, wholesale } = s;

  const title = customer?.wholesale?.company_name
    ? `Settle Credit — ${customer.wholesale.company_name}`
    : customer
      ? `Settle Credit — ${customer.name}`
      : "Settle Credit";

  return (
    <DetailShell
      title={title}
      backLabel="Back to Customers"
      backHref="/dashboard/customers"
      loading={s.loading}
      loadingMessage="Loading customer profile..."
      error={
        s.loadError
          ? {
              title: "Customer not found",
              message: s.loadError,
              actionLabel: "Back to Customers",
            }
          : null
      }
      maxWidth="2xl"
    >
      {customer && (
        <div className="space-y-4">
          {s.paidNotice && (
            <AlertBanner
              variant="success"
              message={s.paidNotice}
              onDismiss={s.dismissPaidNotice}
            />
          )}

          {!wholesale ? (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              Wholesale profile not found for this customer.
            </div>
          ) : (
            <div className="space-y-4">
              {/* Balance summary */}
              <div className="rounded-md border border-border bg-muted/40 p-4 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">
                    Outstanding Balance
                  </span>
                  <span className="font-mono font-semibold text-foreground tabular-nums">
                    {formatPeso(s.outstandingBalance)}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Credit Limit</span>
                  <span className="font-mono text-foreground tabular-nums">
                    {formatPeso(s.creditLimit)}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">
                    Available Credit
                  </span>
                  <span className="font-mono text-foreground tabular-nums">
                    {formatPeso(s.availableCredit)}
                  </span>
                </div>

                <div className="mt-3 border-t border-border pt-2">
                  {s.isLoadingStatus ? (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Checking overdue status...
                    </div>
                  ) : s.statusError ? (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-destructive">
                        {s.statusError}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => void s.retryStatus()}
                      >
                        Retry
                      </Button>
                    </div>
                  ) : s.overdueStatus ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          s.overdueStatus.hasOverdue
                            ? "destructive"
                            : "secondary"
                        }
                      >
                        {s.overdueStatus.hasOverdue
                          ? "Overdue"
                          : "No overdue"}
                      </Badge>
                      <span className="font-mono text-muted-foreground tabular-nums">
                        {s.overdueStatus.hasOverdue
                          ? `${s.overdueStatus.overdueCount} invoice${
                              s.overdueStatus.overdueCount === 1 ? "" : "s"
                            } • ${formatPeso(
                              s.overdueStatus.totalOverdueAmount,
                            )} past due`
                          : "No overdue credit payments."}
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Payment form */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label htmlFor="settlement-method">Payment Method</Label>
                  <select
                    id="settlement-method"
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={s.paymentMethod}
                    onChange={(event) =>
                      s.setPaymentMethod(
                        event.target.value as "CASH" | "GCASH",
                      )
                    }
                    disabled={s.isSubmitting}
                  >
                    <option value="CASH">Cash</option>
                    <option value="GCASH">GCash</option>
                  </select>
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="settlement-amount">
                    Amount Tendered / Received (₱)
                  </Label>
                  <Input
                    id="settlement-amount"
                    type="number"
                    min="0"
                    step="1"
                    placeholder="0.00"
                    value={s.amountTendered}
                    onChange={(event) =>
                      s.setAmountTendered(event.target.value)
                    }
                    disabled={s.isSubmitting || s.outstandingBalance <= 0}
                    className="h-9 font-mono text-sm"
                  />
                </div>
              </div>

              {s.isGcash && (
                <div className="grid gap-1.5">
                  <Label htmlFor="settlement-reference">
                    InstaPay Reference Number{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="settlement-reference"
                    placeholder="e.g. 100029384758"
                    value={s.referenceNumber}
                    onChange={(event) =>
                      s.setReferenceNumber(event.target.value)
                    }
                    disabled={s.isSubmitting}
                    className="h-9 font-mono text-sm"
                  />
                  {!s.isReferenceValid && (
                    <p className="text-xs text-muted-foreground">
                      Required for GCash settlement audit trail.
                    </p>
                  )}
                </div>
              )}

              <div className="grid gap-1.5">
                <Label htmlFor="settlement-notes">Notes (optional)</Label>
                <Textarea
                  id="settlement-notes"
                  placeholder="Optional settlement note..."
                  value={s.notes}
                  onChange={(event) => s.setNotes(event.target.value)}
                  disabled={s.isSubmitting}
                  className="min-h-[70px] text-sm"
                />
              </div>

              {/* Settlement math */}
              <div className="rounded-md border border-border bg-background p-4 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">
                    Accepted Amount
                  </span>
                  <span className="font-mono font-semibold text-foreground tabular-nums">
                    {s.hasTendered ? formatPeso(s.acceptedAmount) : "—"}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Change Due</span>
                  <span className="font-mono text-foreground tabular-nums">
                    {s.hasTendered ? formatPeso(s.changeAmount) : "—"}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">
                    New Balance After Payment
                  </span>
                  <span className="font-mono font-semibold text-primary tabular-nums">
                    {s.hasTendered ? formatPeso(s.newBalanceAmount) : "—"}
                  </span>
                </div>

                {s.changeAmount > 0 && (
                  <p className="mt-2 text-amber-600">
                    Customer tendered more than the balance. Only{" "}
                    {formatPeso(s.acceptedAmount)} will be applied;{" "}
                    {formatPeso(s.changeAmount)} is change/refund due.
                  </p>
                )}
              </div>

              {s.submitError && (
                <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-2.5 text-xs font-medium text-destructive">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{s.submitError}</span>
                </div>
              )}

              <div className="flex justify-end">
                <Button
                  type="button"
                  onClick={() => void s.handleSubmit()}
                  disabled={!s.canSubmit}
                >
                  {s.isSubmitting && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {s.isSubmitting ? "Recording..." : "Record Payment"}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </DetailShell>
  );
}
