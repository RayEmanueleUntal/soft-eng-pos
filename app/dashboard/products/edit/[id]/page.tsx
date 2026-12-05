// Edit Product page for one catalog item.
// Loads GET /products/:id, then reuses ProductForm, which fetches that detail again.
// Success returns to the list with a session notice; a failed save stays on this page.
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { DetailShell } from "@/components/shared/DetailShell";
import { apiClient } from "@/lib/api";
import { getErrorMessage } from "@/lib/utils";
import type { Product } from "@/lib/products/types";
import { ProductForm } from "../../_components/ProductForm";
import { writeProductsListNotice } from "../../_components/products-list-notice";

// Returns a positive integer id, or null when the route segment is not numeric.
function parseProductId(value: string | string[] | undefined): number | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const productId = parseProductId(params.id);

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(productId !== null);
  const [error, setError] = useState<string | null>(
    productId === null ? "Product id must be a number." : null,
  );

  useEffect(() => {
    if (productId === null) return;

    let mounted = true;
    setLoading(true);
    setError(null);

    apiClient
      .get<Product>(`/products/${productId}`)
      .then((res) => {
        if (!mounted) return;
        const loaded = res.data;
        if (!loaded?.id) {
          setProduct(null);
          setError("Product not found.");
          return;
        }
        setProduct(loaded);
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        setProduct(null);
        setError(getErrorMessage(err, "Failed to load the product."));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [productId]);

  // Writes the list success notice, then returns to the products catalog.
  const handleSaved = (saved?: Product) => {
    const name = saved?.name || product?.name;
    writeProductsListNotice(
      name
        ? `Product "${name}" updated successfully.`
        : "Product updated successfully.",
    );
    router.push("/dashboard/products");
  };

  return (
    <DetailShell
      title="Edit Product"
      backLabel="Back to Products"
      backHref="/dashboard/products"
      loading={loading}
      loadingMessage="Loading product..."
      error={
        !loading && error
          ? {
              title: "Unable to edit product",
              message: error,
              actionLabel: "Back to Products",
            }
          : null
      }
      maxWidth="4xl"
    >
      {product && (
        <div className="bg-card rounded-[4px] border border-input p-6 shadow-[0px_4px_0px_rgba(15,23,42,0.08)]">
          <ProductForm product={product} onSaved={handleSaved} />
        </div>
      )}
    </DetailShell>
  );
}
