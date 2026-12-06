"use client";

// Add/edit customer modal on the shared FormModal.
// Also used by the POS cart for quick customer creation — keep the props API.
// API failures are reported inline and via optional onError (page banner).

import { Button } from "@/components/ui/button";
import { FormModal } from "@/components/shared/FormModal";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createCustomer,
  updateCustomer,
} from "@/lib/customers/customer-api";
import {
  Customer,
  CustomerPayload,
  CustomerType,
} from "@/lib/customers/types";
import { getErrorMessage } from "@/lib/utils";
import { useState } from "react";

interface AddCustomerModalProps {
  isOpen: boolean;
  mode: "add" | "edit";
  onClose: () => void;
  onSuccess: (customer: Customer) => void;
  onError?: (message: string) => void;
  customer?: Customer | null;
}

export function AddCustomerModal({
  isOpen,
  onClose,
  mode,
  onSuccess,
  onError,
  customer,
}: AddCustomerModalProps) {
  const [name, setName] = useState(customer?.name ?? "");
  const [contactNumber, setContactNumber] = useState(
    customer?.contact_number ?? "",
  );
  const [type, setType] = useState<CustomerType>(customer?.type ?? "RETAIL");
  const [companyName, setCompanyName] = useState(
    customer?.wholesale?.company_name ?? "",
  );
  // Stored as an editable decimal string; rendered with thousand
  // separators for readability. Decimals are preserved — credit limits can
  // hold centavos, and stripping the decimal point would change the amount.
  const [creditLimit, setCreditLimit] = useState(() => {
    const limit = customer?.wholesale?.credit_limit;
    return limit != null ? String(limit) : "";
  });

  // Strips grouping separators and currency symbols but keeps digits and a
  // single decimal point (max 2 decimal places). A lone comma with <=2
  // trailing digits is treated as a decimal separator (comma-decimal
  // keyboards); commas in larger groups are treated as thousands separators.
  const sanitizeCreditLimit = (raw: string) => {
    let cleaned = raw.replace(/[\s₱]/g, "");
    const commaCount = (cleaned.match(/,/g) ?? []).length;
    if (!cleaned.includes(".") && commaCount === 1) {
      const [intPart, decPart] = cleaned.split(",");
      if (/^\d+$/.test(intPart) && /^\d{1,2}$/.test(decPart)) {
        cleaned = `${intPart}.${decPart}`;
      }
    }
    cleaned = cleaned.replace(/,/g, "");
    const dotIndex = cleaned.indexOf(".");
    if (dotIndex === -1) return cleaned.replace(/[^\d]/g, "");
    const intPart = cleaned.slice(0, dotIndex).replace(/[^\d]/g, "");
    const decPart = cleaned
      .slice(dotIndex + 1)
      .replace(/[^\d]/g, "")
      .slice(0, 2);
    return `${intPart || "0"}.${decPart}`;
  };

  // Formats the integer part with commas while preserving decimals.
  const formatCreditLimit = (raw: string) => {
    if (!raw) return "";
    const dotIndex = raw.indexOf(".");
    const intPart = dotIndex === -1 ? raw : raw.slice(0, dotIndex);
    const decPart = dotIndex === -1 ? null : raw.slice(dotIndex);
    const formattedInt = intPart ? Number(intPart).toLocaleString("en-US") : "0";
    return decPart === null ? formattedInt : `${formattedInt}${decPart}`;
  };
  const [creditLimitFocused, setCreditLimitFocused] = useState(false);
  // While focused the raw ungrouped value is shown so edits/backspaces never
  // re-interpret a displayed thousands comma as a decimal point; grouping
  // commas are applied on blur.
  const creditLimitDisplay = creditLimitFocused
    ? creditLimit
    : formatCreditLimit(creditLimit);

  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const handleSubmit = async () => {
    setFormError("");

    if (!name.trim()) {
      setFormError("Customer name is required.");
      return;
    }
    if (!contactNumber.trim()) {
      setFormError("Contact number is required.");
      return;
    }
    if (type === "WHOLESALE") {
      if (!companyName.trim()) {
        setFormError("Company name is required for wholesale customers.");
        return;
      }
      if (!creditLimit || Number(creditLimit) < 1) {
        setFormError(
          "A valid credit limit is required for wholesale customers.",
        );
        return;
      }
    }

    try {
      setIsSaving(true);

      const payload: CustomerPayload = {
        name: name.trim(),
        contact_number: contactNumber.trim(),
        type,
        ...(type === "WHOLESALE"
          ? {
              company_name: companyName.trim(),
              credit_limit: Number(creditLimit),
            }
          : {}),
      };

      const savedCustomer =
        mode === "add"
          ? await createCustomer(payload)
          : customer
            ? await updateCustomer(customer.id, payload)
            : null;

      if (savedCustomer) {
        onSuccess(savedCustomer);
      }
    } catch (error) {
      const message = getErrorMessage(
        error,
        "Failed to save customer. Please try again.",
      );
      setFormError(message);
      onError?.(message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <FormModal
      open={isOpen}
      onOpenChange={(open) => !open && onClose()}
      title={mode === "add" ? "Add New Customer" : "Edit Customer"}
      description={
        mode === "add"
          ? "Fill in the details below to register a retail or wholesale customer."
          : "Update the customer's profile information."
      }
      size="md"
    >
      <div className="grid gap-3 py-2">
        <div className="grid gap-1.5">
          <Label htmlFor="customer-name">
            Customer <span className="text-destructive">*</span>
          </Label>
          <Input
            id="customer-name"
            placeholder="e.g. Juan Dela Cruz"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={isSaving}
          />
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="customer-contact">
            Contact Number <span className="text-destructive">*</span>
          </Label>
          <Input
            id="customer-contact"
            placeholder="e.g. 09171234567"
            value={contactNumber}
            onChange={(e) => setContactNumber(e.target.value)}
            disabled={isSaving}
          />
        </div>

        <div className="grid gap-1.5">
          <Label
            htmlFor="customer-type"
            className={mode === "edit" ? "text-muted-foreground" : ""}
          >
            Customer Type
          </Label>
          <select
            id="customer-type"
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:opacity-50"
            value={type}
            onChange={(e) => setType(e.target.value as CustomerType)}
            disabled={isSaving || mode === "edit"}
          >
            <option value="RETAIL">Retail</option>
            <option value="WHOLESALE">Wholesale</option>
          </select>
        </div>

        {type === "WHOLESALE" && (
          <>
            <div className="grid gap-1.5">
              <Label htmlFor="customer-company">
                Company Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="customer-company"
                placeholder="e.g. Dela Cruz Trading Enterprises"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                disabled={isSaving}
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="customer-credit-limit">
                Credit Limit (PHP) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="customer-credit-limit"
                type="text"
                inputMode="decimal"
                placeholder="50,000.00"
                value={creditLimitDisplay}
                onChange={(e) => setCreditLimit(sanitizeCreditLimit(e.target.value))}
                onFocus={() => setCreditLimitFocused(true)}
                onBlur={() => setCreditLimitFocused(false)}
                disabled={isSaving}
              />
            </div>
          </>
        )}

        {formError && <p className="text-sm text-destructive">{formError}</p>}
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose} disabled={isSaving}>
          Cancel
        </Button>
        <Button onClick={handleSubmit} disabled={isSaving}>
          {isSaving ? "Saving..." : "Save Customer"}
        </Button>
      </div>
    </FormModal>
  );
}
