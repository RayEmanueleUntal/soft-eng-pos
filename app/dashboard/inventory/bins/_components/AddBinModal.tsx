"use client";

// Create-bin-location modal on the shared FormModal.
// API-level failures (including duplicate aisle+shelf tags) are reported to
// the page via onError so they surface in the AlertBanner; field validation
// stays inline.

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormModal } from "@/components/shared/FormModal";
import {
  createBinLocation,
  CreateBinPayload,
  BinLocation,
  searchBinLocationExact,
} from "@/lib/bin-locations/bin-locations";
import { getErrorMessage } from "@/lib/utils";

const DUPLICATE_MESSAGE =
  "A bin location with this aisle and shelf already exists.";

interface AddBinModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (newBin: BinLocation) => void;
  onError: (message: string) => void;
}

export function AddBinModal({
  open,
  onOpenChange,
  onSuccess,
  onError,
}: AddBinModalProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [aisleNumber, setAisleNumber] = useState("");
  const [shelfLocation, setShelfLocation] = useState("");

  const reset = () => {
    setAisleNumber("");
    setShelfLocation("");
    setErrorMsg(null);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const normalizedAisle = aisleNumber.trim().toUpperCase();
    const normalizedShelf = shelfLocation.trim().toUpperCase();

    if (!normalizedAisle || !normalizedShelf) {
      setErrorMsg("Aisle number and shelf location are required.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      // Pre-check for a duplicate tag so the user gets a clear conflict message.
      try {
        const existingBin = await searchBinLocationExact({
          aisle_number: normalizedAisle,
          shelf_location: normalizedShelf,
        });
        if (existingBin) {
          onError(DUPLICATE_MESSAGE);
          handleOpenChange(false);
          return;
        }
      } catch (searchErr: unknown) {
        const status = (searchErr as { response?: { status?: number } })
          ?.response?.status;
        if (status !== 404) {
          console.warn("Exact lookup check failed:", searchErr);
        }
      }

      const payload: CreateBinPayload = {
        aisle_number: normalizedAisle,
        shelf_location: normalizedShelf,
      };

      const createdBin = await createBinLocation(payload);
      reset();
      onOpenChange(false);
      onSuccess(createdBin);
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response
        ?.status;
      if (status === 409) {
        onError(DUPLICATE_MESSAGE);
        handleOpenChange(false);
      } else if (status === 403) {
        onError("Forbidden: ADMIN, MANAGER, or SECRETARY role required.");
        handleOpenChange(false);
      } else {
        onError(getErrorMessage(err, "Failed to create bin location."));
        handleOpenChange(false);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormModal
      open={open}
      onOpenChange={handleOpenChange}
      title="Create Bin Location"
      description="Register a new aisle and shelf coordinate for warehouse storage."
      size="md"
    >
      <form onSubmit={handleSubmit} className="grid gap-4 py-2">
        {errorMsg && (
          <p className="text-xs text-destructive">{errorMsg}</p>
        )}

        <div className="grid gap-1.5">
          <Label htmlFor="aisle_number">
            Aisle Number / Code <span className="text-destructive">*</span>
          </Label>
          <Input
            id="aisle_number"
            placeholder="e.g. AISLE-01"
            value={aisleNumber}
            onChange={(e) => setAisleNumber(e.target.value.toUpperCase())}
            className="h-9 font-mono uppercase"
            required
          />
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="shelf_location">
            Shelf Location Identifier{" "}
            <span className="text-destructive">*</span>
          </Label>
          <Input
            id="shelf_location"
            placeholder="e.g. SHELF-B"
            value={shelfLocation}
            onChange={(e) => setShelfLocation(e.target.value.toUpperCase())}
            className="h-9 font-mono uppercase"
            required
          />
        </div>

        <div className="mt-2 flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {loading ? "Saving..." : "Save Bin Location"}
          </Button>
        </div>
      </form>
    </FormModal>
  );
}
