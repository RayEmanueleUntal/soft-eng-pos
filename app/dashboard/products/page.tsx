// Products catalog page of the POS dashboard.
// PageShell frames the list; ProductTable owns search, paging, and delete.
// Create and edit happen on their own routes and report success back here.
import { PageShell } from "@/components/shared/PageShell";
import { ProductTable } from "./_components/ProductTable";

export default function ProductsPage() {
  return (
    <PageShell
      title="Products"
      subtitle="Manage your product catalog, pricing, inventory settings, and product details."
    >
      <ProductTable />
    </PageShell>
  );
}
