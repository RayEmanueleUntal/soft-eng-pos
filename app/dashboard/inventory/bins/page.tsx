"use client";

// Bin location list for warehouse aisle/shelf coordinates.
// PageShell + FilterBarShell (search, sort) + AlertBanner +
// DataTableShell. All state/API lives in lib/bin-locations/useBins.

import { useRouter } from "next/navigation";
import { PageShell } from "@/components/shared/PageShell";
import { AlertBanner } from "@/components/shared/AlertBanner";
import { DataTableShell } from "@/components/shared/DataTableShell";
import { BinFilterBar } from "./_components/BinFilterBar";
import { BinTable } from "./_components/BinTable";
import { AddBinModal } from "./_components/AddBinModal";
import { useBins } from "@/lib/bin-locations/useBins";
import { canCreateBin } from "@/lib/auth/permissions";
import { useCurrentRole } from "@/lib/auth/use-current-role";
import { BinLocation } from "@/lib/bin-locations/bin-locations";

export default function BinLocationsPage() {
  const s = useBins();
  const role = useCurrentRole();
  const router = useRouter();

  const viewProducts = (bin: BinLocation) => {
    const params = new URLSearchParams({
      aisle: bin.aisle_number,
      shelf: bin.shelf_location,
    });
    router.push(`/dashboard/inventory/bins/view?${params.toString()}`);
  };

  return (
    <PageShell
      title="Bin Locations"
      subtitle="Store aisles, physical shelf identifiers, and digital coordinates."
      cardClassName="p-4"
    >
      <BinFilterBar
        search={s.searchInput}
        onSearchChange={s.setSearchInput}
        sort={s.sort}
        onSortChange={s.setSort}
        onAdd={canCreateBin(role) ? s.openCreateModal : undefined}
      />

      {s.feedback && (
        <AlertBanner
          variant={s.feedback.type}
          message={s.feedback.message}
          onDismiss={s.dismissFeedback}
        />
      )}

      <DataTableShell
        title="Bin Location List"
        totalRecords={s.totalRecords}
        pagination={{
          page: s.page,
          totalPages: s.totalPages,
          totalItems: s.totalRecords,
          pageSize: s.pageSize,
          itemLabel: "bins",
          loading: s.loading,
          onPageChange: s.setPage,
        }}
      >
        <BinTable
          bins={s.bins}
          loading={s.loading}
          onViewProducts={viewProducts}
        />
      </DataTableShell>

      <AddBinModal
        open={s.isModalOpen}
        onOpenChange={(open) => (open ? s.openCreateModal() : s.closeModal())}
        onSuccess={s.handleCreated}
        onError={s.handleCreateError}
      />
    </PageShell>
  );
}
