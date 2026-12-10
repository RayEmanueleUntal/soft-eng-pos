// Admin Expenses page of the POS dashboard.
// Lets Admin and Manager record, filter, edit and delete store operating expenses (OpEx).
// Composes the filter bar, expense table and the create/edit/delete dialogs.
"use client";

import * as React from "react";
import { AlertBanner } from "@/components/shared/AlertBanner";
import { DataTableShell } from "@/components/shared/DataTableShell";
import { PageShell } from "@/components/shared/PageShell";
import {
  fetchExpenseDetail,
  fetchExpenses,
  isExpenseNotFound,
} from "@/lib/admin/expense-api";
import {
  EMPTY_EXPENSE_FILTERS,
  EXPENSE_CATEGORY_LABELS,
  ExpenseDto,
  ExpenseFilters,
  formatPaymentMethodLabel,
} from "@/lib/admin/expense-types";
import { formatPeso, getErrorMessage } from "@/lib/utils";
import { CreateExpenseModal } from "./_components/CreateExpenseModal";
import { DeleteExpenseDialog } from "./_components/DeleteExpenseDialog";
import { EditExpenseModal } from "./_components/EditExpenseModal";
import {
  ExpenseFilterBar,
  isInvalidDateRange,
} from "./_components/ExpenseFilterBar";
import { ExpenseTable } from "./_components/ExpenseTable";

const PAGE_LIMIT = 15;

// Renders the expenses list with filters and the create, edit and delete flows.
export default function ExpensesPage() {
  const [expenses, setExpenses] = React.useState<ExpenseDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [filters, setFilters] =
    React.useState<ExpenseFilters>(EMPTY_EXPENSE_FILTERS);
  const [search, setSearch] = React.useState("");

  const [createOpen, setCreateOpen] = React.useState(false);
  const [editTarget, setEditTarget] = React.useState<ExpenseDto | null>(null);
  const [fetchingId, setFetchingId] = React.useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<ExpenseDto | null>(
    null,
  );

  const rangeInvalid = isInvalidDateRange(filters);
  const requestIdRef = React.useRef(0);

  // Auto-dismiss success notice after 4 seconds
  React.useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  // Loads the current page of expenses for the active filters."}
  const loadExpenses = React.useCallback(async () => {
    const requestId = ++requestIdRef.current;
    if (rangeInvalid) {
      setExpenses([]);
      setTotal(0);
      setTotalPages(1);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetchExpenses({
        page,
        limit: PAGE_LIMIT,
        category: filters.category || undefined,
        payment_method: filters.payment_method || undefined,
        startDate: filters.startDate
          ? new Date(`${filters.startDate}T00:00:00`).toISOString()
          : undefined,
        endDate: filters.endDate
          ? new Date(`${filters.endDate}T23:59:59.999`).toISOString()
          : undefined,
      });
      if (requestId !== requestIdRef.current) return;
      setExpenses(response.data);
      setTotal(response.total);
      setTotalPages(response.totalPages);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(getErrorMessage(err, "Failed to load expenses."));
      setExpenses([]);
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, [page, filters, rangeInvalid]);

  React.useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  // Applies new filters and returns to the first page.
  const handleFiltersChange = (next: ExpenseFilters) => {
    setFilters(next);
    setPage(1);
  };

  // Closes the create dialog, announces the new expense and reloads the list.
  const handleCreated = (expense: ExpenseDto) => {
    setCreateOpen(false);
    setError(null);
    setNotice(`Expense #${expense.id} recorded.`);
    if (page === 1) loadExpenses();
    else setPage(1);
  };

  // Fetches the latest copy of an expense, then opens the edit dialog.
  const handleEditRequest = async (expense: ExpenseDto) => {
    setFetchingId(expense.id);
    setError(null);
    try {
      setEditTarget(await fetchExpenseDetail(expense.id));
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load the expense."));
      if (isExpenseNotFound(err)) loadExpenses();
    } finally {
      setFetchingId(null);
    }
  };

  // Closes the edit dialog, announces the update and reloads the list.
  const handleUpdated = (expense: ExpenseDto) => {
    setEditTarget(null);
    setError(null);
    setNotice(`Expense #${expense.id} updated.`);
    loadExpenses();
  };

  // Closes a dialog for an expense that no longer exists, shows why and reloads the list.
  const handleMissing = (message: string) => {
    setEditTarget(null);
    setDeleteTarget(null);
    setNotice(null);
    setError(message);
    loadExpenses();
  };

  // Closes the delete dialog, announces the result and reloads (or steps back a page).
  const handleDeleted = (expense: ExpenseDto) => {
    setDeleteTarget(null);
    setError(null);
    setNotice(`Expense #${expense.id} deleted.`);
    if (expenses.length === 1 && page > 1) setPage(page - 1);
    else loadExpenses();
  };

  // Keeps search on the rows already loaded for this page. It is not sent to fetchExpenses.
  const visibleExpenses = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return expenses;
    return expenses.filter((expense) => expenseMatchesSearch(expense, query));
  }, [expenses, search]);

  return (
    <PageShell
      title="Expenses"
      subtitle="Record store operating expenses and review them by category, date range and payment method."
    >
      <ExpenseFilterBar
        search={search}
        onSearchChange={setSearch}
        filters={filters}
        onFiltersChange={handleFiltersChange}
        onRefresh={loadExpenses}
        onCreate={() => setCreateOpen(true)}
        loading={loading}
      />

      {notice && (
        <AlertBanner
          variant="success"
          message={notice}
          onDismiss={() => setNotice(null)}
        />
      )}

      {error && (
        <AlertBanner
          variant="error"
          message={error}
          onDismiss={() => setError(null)}
          onRetry={loadExpenses}
        />
      )}

      <DataTableShell
        title="Expense History"
        totalRecords={total}
        pagination={{
          page,
          totalPages,
          totalItems: total,
          pageSize: PAGE_LIMIT,
          itemLabel: "expenses",
          loading,
          onPageChange: setPage,
        }}
      >
        <ExpenseTable
          expenses={visibleExpenses}
          loading={loading}
          fetchingId={fetchingId}
          onEdit={handleEditRequest}
          onDelete={setDeleteTarget}
        />
      </DataTableShell>

      {createOpen && (
        <CreateExpenseModal
          onClose={() => setCreateOpen(false)}
          onCreated={handleCreated}
        />
      )}

      {editTarget && (
        <EditExpenseModal
          expense={editTarget}
          onClose={() => setEditTarget(null)}
          onUpdated={handleUpdated}
          onMissing={handleMissing}
        />
      )}

      {deleteTarget && (
        <DeleteExpenseDialog
          expense={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={handleDeleted}
          onMissing={handleMissing}
        />
      )}
    </PageShell>
  );
}

// Matches the category label, payment method, amount, and notes already on this page.
function expenseMatchesSearch(expense: ExpenseDto, query: string): boolean {
  const amount = Number(expense.amount);
  const fields = [
    EXPENSE_CATEGORY_LABELS[expense.category] ?? expense.category,
    formatPaymentMethodLabel(expense.payment_method),
    expense.payment_method,
    String(expense.amount),
    Number.isFinite(amount) ? amount.toFixed(2) : "",
    Number.isFinite(amount) ? formatPeso(amount) : "",
    expense.notes ?? "",
  ];
  return fields.some((value) => value.toLowerCase().includes(query));
}