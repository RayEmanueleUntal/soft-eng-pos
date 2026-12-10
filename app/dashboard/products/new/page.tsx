// Add Product page for the catalog.
// DetailShell frames ProductForm, which keeps a session draft until a successful save.
// A failed save stays on this page; success returns to the products list.
"use client";

import { useRouter } from "next/navigation";
import { DetailShell } from "@/components/shared/DetailShell";
import { ProductForm } from "../_components/ProductForm";
import type { Product } from "@/lib/products/types";
import { writeProductsListNotice } from "../_components/products-list-notice";

export default function AddProductPage() {
  const router = useRouter();

  // Writes the list success notice, then leaves this page. The draft is already cleared.
  const handleSaved = (product?: Product) => {
    writeProductsListNotice(
      product?.name
        ? `Product "${product.name}" added successfully.`
        : "Product added successfully.",
    );
    router.push("/dashboard/products");
  };

  return (
    <DetailShell
      title="Add New Product"
      backLabel="Back to Products"
      backHref="/dashboard/products"
      maxWidth="4xl"
    >
      <div className="bg-card rounded-[4px] border border-input p-6 shadow-[0px_4px_0px_rgba(15,23,42,0.08)]">
        <ProductForm onSaved={handleSaved} />
      </div>
    </DetailShell>
  );
}