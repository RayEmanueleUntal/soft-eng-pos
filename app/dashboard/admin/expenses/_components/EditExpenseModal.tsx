// Dialog for editing an existing operating expense in the POS admin Expenses page.
// Prefills from the freshly fetched expense and sends only the changed fields via PATCH /expenses/{id}.
// Mounted by /dashboard/admin/expenses only while open, so its state is fresh each time.
"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import { AlertBanner } from "@/components/shared/AlertBanner";
import { FormModal } from "@/components/shared/FormModal";
import { Button } from "@/components/ui/button";
import { isExpenseNotFound, updateExpense } from "@/lib/admin/expense-api";
import { ExpenseDto, UpdateExpensePayload } from "@/lib/admin/expense-types";
import { getErrorMessage } from "@/lib/utils";
import {
  dateInputToIso,
  ExpenseFormFields,
  ExpenseFormValues,
  isoToDateInput,
  validateAmount,
} from "./ExpenseFormFields";

interface EditExpenseModalProps {
  expense: ExpenseDto;
  onClose: () => void;
  onUpdated: (expense: ExpenseDto) => void;
  onMissing: (message: string) => void;
}

// Builds the form values from the stored expense.
function toFormValues(expense: ExpenseDto): ExpenseFormValues {
  return {
    amount: String(expense.amount),
    category: expense.category,
    payment_method: expense.payment_method,
    date: isoToDateInput(expense.date),
    notes: expense.notes ?? "",
  };
}

// Compares the form with the stored expense and returns only the changed fields.
function buildChanges(
  expense: ExpenseDto,
  values: ExpenseFormValues,
): UpdateExpensePayload {
  const initial = toFormValues(expense);
  const changes: UpdateExpensePayload = {};

  if (Number(values.amount) !== expense.amount) {
    changes.amount = Number(values.amount);
  }
  if (values.category && values.category !== initial.category) {
    changes.category = values.category;
  }
  if (values.payment_method !== initial.payment_method) {
    changes.payment_method = values.payment_method;
  }
  if (values.date && values.date !== initial.date) {
    changes.date = dateInputToIso(values.date);
  }
  if (values.notes.trim() !== initial.notes.trim()) {
    changes.notes = values.notes.trim();
  }
  return changes;
}

// Renders the edit form for one expense and submits the changes.
export function EditExpenseModal({
  expense,
  onClose,
  onUpdated,
  onMissing,
}: EditExpenseModalProps) {
  const [values, setValues] = useState<ExpenseFormValues>(() =>
    toFormValues(expense),
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const amountError = validateAmount(values.amount);

  // Validates, then patches the changed fields and reports the updated expense.
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (amountError) return;
    if (!values.date) {
      setError("Date is required. Expenses always have a date.");
      return;
    }

    const changes = buildChanges(expense, values);
    if (Object.keys(changes).length === 0) {
      setError("No changes to save.");
      return;
    }

    try {
      setSubmitting(true);
      const updated = await updateExpense(expense.id, changes);
      onUpdated(updated);
    } catch (err) {
      const message = getErrorMessage(err, "Failed to update the expense.");
      if (isExpenseNotFound(err)) {
        onMissing(message);
        return;
      }
      setError(message);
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
      title={
        <>
          Edit Expense{" "}
          <span className="font-mono text-base">#{expense.id}</span>
        </>
      }
      description="Update the expense details or notes. Only changed fields are saved."
      size="md"
    >
      {error && <AlertBanner variant="error" message={error} />}

      <form onSubmit={handleSubmit} noValidate>
        <ExpenseFormFields
          idPrefix="edit-expense"
          values={values}
          amountError={amountError}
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
            {submitting ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </form>
    </FormModal>
  );
}
