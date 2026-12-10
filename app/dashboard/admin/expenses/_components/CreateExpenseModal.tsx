// Dialog for recording a new operating expense in the POS admin Expenses page.
// Validates the amount live, then sends POST /expenses; the backend attaches the logged-in staff.
// Mounted by /dashboard/admin/expenses only while open, so its state is fresh each time.
"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import { AlertBanner } from "@/components/shared/AlertBanner";
import { FormModal } from "@/components/shared/FormModal";
import { Button } from "@/components/ui/button";
import { createExpense } from "@/lib/admin/expense-api";
import { ExpenseDto } from "@/lib/admin/expense-types";
import { getErrorMessage } from "@/lib/utils";
import {
  currentDateInput,
  dateInputToIso,
  EMPTY_EXPENSE_FORM,
  ExpenseFormFields,
  ExpenseFormValues,
  validateAmount,
} from "./ExpenseFormFields";

interface CreateExpenseModalProps {
  onClose: () => void;
  onCreated: (expense: ExpenseDto) => void;
}

// Renders the create form and submits it when the input is valid.
export function CreateExpenseModal({
  onClose,
  onCreated,
}: CreateExpenseModalProps) {
  const [values, setValues] = useState<ExpenseFormValues>(() => ({
    ...EMPTY_EXPENSE_FORM,
    date: currentDateInput(),
  }));
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const amountError =
    values.amount !== "" || submitted ? validateAmount(values.amount) : "";
  const categoryError =
    submitted && !values.category ? "Category is required." : "";

  // Validates, then creates the expense and reports it to the page.
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setError("");
    if (validateAmount(values.amount) || !values.category) return;
    if (!values.date) {
      setError("Date is required.");
      return;
    }

    try {
      setSubmitting(true);
      const notes = values.notes.trim();
      const created = await createExpense({
        category: values.category,
        amount: Number(values.amount),
        payment_method: values.payment_method,
        date: dateInputToIso(values.date),
        notes: notes || undefined,
      });
      onCreated(created);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to record the expense."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <FormModal
      open
      onOpenChange={(open) => {
        if (!open && !submitting) onClose();
      }}
      title="New Expense"
      description="Record a store operating expense. It is logged under your account."
      size="md"
    >
      {error && <AlertBanner variant="error" message={error} />}

      <form onSubmit={handleSubmit} noValidate>
        <ExpenseFormFields
          idPrefix="create-expense"
          values={values}
          amountError={amountError}
          categoryError={categoryError}
          dateRequired
          disabled={submitting}
          onChange={setValues}
        />

        <div className="mt-4 flex justify-end gap-2 border-t border-border pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={submitting}
            onClick={onClose}
            className="rounded-[2px] h-8 text-xs font-sans border-border text-foreground hover:bg-muted"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={submitting}
            className="rounded-[2px] h-8 text-xs font-sans font-semibold bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5"
          >
            {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {submitting ? "Saving..." : "Record Expense"}
          </Button>
        </div>
      </form>
    </FormModal>
  );
}
