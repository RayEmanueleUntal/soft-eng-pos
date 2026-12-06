"use client";

// Staff Management page: PageShell + FilterBarShell + AlertBanner +
// DataTableShell. All state/API lives in lib/staff/useStaff.

import { PageShell } from "@/components/shared/PageShell";
import { AlertBanner } from "@/components/shared/AlertBanner";
import { DataTableShell } from "@/components/shared/DataTableShell";
import { StaffFilterBar } from "./_components/StaffFilterBar";
import { StaffTable } from "./_components/StaffTable";
import { AddStaffModal } from "./_components/AddStaffModal";
import { useStaff } from "@/lib/staff/useStaff";

export default function StaffPage() {
  const s = useStaff();

  return (
    <PageShell
      title="Staff Management"
      subtitle="Manage employee profiles, assigned system roles, and account access status."
      cardClassName="p-4"
    >
      <StaffFilterBar
        search={s.searchInput}
        onSearchChange={s.setSearchInput}
        role={s.roleFilter}
        onRoleChange={s.setRoleFilter}
        status={s.statusFilter}
        onStatusChange={s.setStatusFilter}
        statusCounts={s.statusCounts}
        sort={s.sort}
        onSortChange={s.setSort}
        onAdd={s.openAddModal}
      />

      {s.feedback && (
        <AlertBanner
          variant={s.feedback.type}
          message={s.feedback.message}
          onDismiss={s.dismissFeedback}
        />
      )}

      <DataTableShell
        title="Staff Profile List"
        totalRecords={s.totalRecords}
        pagination={{
          page: s.page,
          totalPages: s.totalPages,
          totalItems: s.totalRecords,
          pageSize: s.pageSize,
          itemLabel: "staff",
          loading: s.loading,
          onPageChange: s.setPage,
        }}
      >
        <StaffTable
          staff={s.staff}
          loading={s.loading}
          onEdit={s.handleEditStaff}
          fetchingUserId={s.fetchingUserId}
        />
      </DataTableShell>

      <AddStaffModal
        key={s.editStaff ? `edit-${s.editStaff.id}` : "create"}
        open={s.isModalOpen}
        onOpenChange={(open) => {
          if (!open) s.closeModal();
        }}
        onSave={s.handleSaveStaff}
        editStaff={s.editStaff}
      />
    </PageShell>
  );
}
