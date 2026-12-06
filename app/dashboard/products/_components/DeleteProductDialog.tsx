// Delete confirmation for one product on the products catalog page.
// Calls DELETE /products/{id} with forceHardDelete false, then reports the result.
// The dialog is a FormModal; success and error text render with AlertBanner.
"use client";

import { useState } from "react";
import { FormModal } from "@/components/shared/FormModal";
import { AlertBanner } from "@/components/shared/AlertBanner";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/lib/api";
import { getErrorMessage } from "@/lib/utils";
import type { Product } from "@/lib/products/types";

interface DeleteProductDialogProps {
  product: Product | null;
  onClose: () => void;
  onDeleted: (deletedProduct: Product) => void;
  onError?: (message: string) => void;
}

// Confirms and deletes the selected product, keeping the current delete request.
export function DeleteProductDialog({
  product,
  onClose,
  onDeleted,
  onError,
}: DeleteProductDialogProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!product) {
    return null;
  }

  const handleDelete = async () => {
    try {
      setLoading(true);
      setError("");

      await apiClient.delete(`/products/${product.id}`, {
        params: {
          forceHardDelete: false,
        },
        headers: {
          "Idempotency-Key": crypto.randomUUID(),
        },
      });

      const deleted = product;
      onClose();
      onDeleted(deleted);
    } catch (err: unknown) {
      const msg = getErrorMessage(err, "Unable to delete this product.");
      setError(msg);
      onError?.(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormModal
      open={Boolean(product)}
      onOpenChange={(open) => {
        if (!open && !loading) {
          setError("");
          onClose();
        }
      }}
      title="Delete Product"
      description={
        <>
          Are you sure you want to permanently delete{" "}
          <strong>{product.name}</strong>?
        </>
      }
      size="md"
    >
      <div className="rounded-md border border-destructive/30 bg-destructive/10 p-2.5 text-sm">
        This action cannot be undone. Products with existing transaction
        history cannot be deleted in the database.
      </div>

      {error && <AlertBanner variant="error" message={error} />}

      <div className="mt-4 flex justify-end gap-2">
        <Button
          variant="outline"
          disabled={loading}
          onClick={() => {
            setError("");
            onClose();
          }}
        >
          Cancel
        </Button>

        <Button variant="destructive" disabled={loading} onClick={handleDelete}>
          {loading ? "Deleting..." : "Delete Product"}
        </Button>
      </div>
    </FormModal>
  );
}
