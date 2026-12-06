"use client";

// Customers list page: PageShell + FilterBarShell + AlertBanner +
// DataTableShell. All state/API lives in lib/customers/useCustomers.

import { PageShell } from "@/components/shared/PageShell";
import { AlertBanner } from "@/components/shared/AlertBanner";
import { DataTableShell } from "@/components/shared/DataTableShell";
import { CustomerFilterBar } from "./_components/CustomerFilterBar";
import { CustomerTable } from "./_components/CustomerTable";
import { AddCustomerModal } from "./_components/AddCustomerModal";
import { useCustomers } from "@/lib/customers/useCustomers";

export default function CustomersPage() {
  const c = useCustomers();

  return (
    <PageShell
      title="Customers"
      subtitle="Manage your retail and wholesale client profiles."
      cardClassName="p-4"
    >
      <CustomerFilterBar
        search={c.searchInput}
        onSearchChange={c.setSearchInput}
        type={c.typeFilter}
        onTypeChange={c.setTypeFilter}
        sort={c.sort}
        onSortChange={c.setSort}
        onAdd={c.openAddModal}
      />

      {c.feedback && (
        <AlertBanner
          variant={c.feedback.type}
          message={c.feedback.message}
          onDismiss={c.dismissFeedback}
        />
      )}

      <DataTableShell
        title="Customer Profile List"
        totalRecords={c.total}
        pagination={{
          page: c.page,
          totalPages: c.totalPages,
          totalItems: c.total,
          pageSize: c.pageSize,
          itemLabel: "customers",
          loading: c.loading,
          onPageChange: c.setPage,
        }}
      >
        <CustomerTable
          customers={c.customers}
          loading={c.loading}
          onEdit={c.openEditModal}
          onSettleCredit={c.settleCredit}
        />
      </DataTableShell>

      <AddCustomerModal
        isOpen={c.isAddOpen}
        mode="add"
        onClose={c.closeAddModal}
        onError={c.handleSaveError}
        onSuccess={(savedCustomer) => {
          c.closeAddModal();
          c.handleSaved(savedCustomer, false);
        }}
      />

      {c.isEditOpen && c.selectedCustomer && (
        <AddCustomerModal
          isOpen={c.isEditOpen}
          mode="edit"
          customer={c.selectedCustomer}
          onClose={c.closeEditModal}
          onError={c.handleSaveError}
          onSuccess={(savedCustomer) => {
            c.closeEditModal();
            c.handleSaved(savedCustomer, true);
          }}
        />
      )}
    </PageShell>
  );
}
