"use client";

// Add/edit staff modal on the shared FormModal.
// onSave resolves null on success (modal closes) or the API error message
// on failure (shown inline; the page banner sits behind the overlay).

import { useState } from "react";
import { Staff, AssignedRole } from "@/lib/staff/types";
import { FormModal } from "@/components/shared/FormModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";

interface AddStaffModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (staff: {
    id?: number;
    username: string;
    first_name: string;
    last_name: string;
    assigned_role: AssignedRole;
    is_active: boolean;
    password?: string;
  }) => Promise<string | null>;
  editStaff?: Staff | null;
}

export function AddStaffModal({
  open,
  onOpenChange,
  onSave,
  editStaff,
}: AddStaffModalProps) {
  const [formData, setFormData] = useState({
    username: editStaff?.username || "",
    password: "",
    first_name: editStaff?.first_name || "",
    last_name: editStaff?.last_name || "",
    assigned_role: editStaff?.assigned_role || AssignedRole.CASHIER,
    is_active: editStaff?.is_active ?? true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const formatRole = (role: AssignedRole) => {
    return role
      .toLowerCase()
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  const handleSelectRole = (role: AssignedRole) => {
    setFormData((prev) => ({ ...prev, assigned_role: role }));
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!formData.username.trim()) {
      setError("Username is required.");
      return;
    }
    if (!formData.first_name.trim()) {
      setError("First name is required.");
      return;
    }
    if (!formData.last_name.trim()) {
      setError("Last name is required.");
      return;
    }
    if (!editStaff && (!formData.password || formData.password.length < 6)) {
      setError("Password is required and must be at least 6 characters long.");
      return;
    }
    if (editStaff && formData.password && formData.password.length < 6) {
      setError("New password must be at least 6 characters long.");
      return;
    }

    try {
      setSubmitting(true);
      const saveError = await onSave({
        id: editStaff?.id,
        username: formData.username.trim(),
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        assigned_role: formData.assigned_role,
        is_active: formData.is_active,
        password: formData.password ? formData.password : undefined,
      });
      if (saveError === null) {
        onOpenChange(false);
      } else {
        setError(saveError);
      }
    } catch {
      // onSave surfaces API errors via the returned message; nothing to do here.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FormModal
      open={open}
      onOpenChange={onOpenChange}
      title={editStaff ? "Edit Staff Profile" : "Add New Staff"}
      description={
        editStaff
          ? "Update the staff member's credentials, role, and status."
          : "Fill in the details to register a new staff member profile."
      }
      size="md"
    >
      {error && <p className="text-xs text-destructive">{error}</p>}

      <form onSubmit={handleSubmit}>
        <div className="grid gap-3 py-2">
          <div className="grid gap-1.5">
            <Label htmlFor="username">
              Username <span className="text-destructive">*</span>
            </Label>
            <Input
              id="username"
              value={formData.username}
              onChange={(e) => {
                setFormData({ ...formData, username: e.target.value });
                setError("");
              }}
              className="h-9"
              required
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="password">
              {editStaff ? (
                "New Password (Optional)"
              ) : (
                <>
                  Password <span className="text-destructive">*</span>
                </>
              )}
            </Label>
            <Input
              id="password"
              type="password"
              value={formData.password}
              onChange={(e) => {
                setFormData({ ...formData, password: e.target.value });
                setError("");
              }}
              placeholder={
                editStaff
                  ? "Leave blank to keep existing password"
                  : "Minimum 6 characters"
              }
              className="h-9"
              required={!editStaff}
            />
            {editStaff && (
              <p className="text-[11px] text-muted-foreground">
                Leave blank to keep the current password.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="first_name">
                First Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="first_name"
                value={formData.first_name}
                onChange={(e) =>
                  setFormData({ ...formData, first_name: e.target.value })
                }
                className="h-9"
                required
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="last_name">
                Last Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="last_name"
                value={formData.last_name}
                onChange={(e) =>
                  setFormData({ ...formData, last_name: e.target.value })
                }
                className="h-9"
                required
              />
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label>Role</Label>
            <div className="flex flex-wrap gap-1.5">
              {Object.values(AssignedRole).map((role) => {
                const isSelected = formData.assigned_role === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => handleSelectRole(role)}
                    className={`px-2.5 py-1 text-xs font-mono rounded-[2px] border transition-colors ${
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary font-semibold"
                        : "bg-card text-foreground border-border hover:bg-muted"
                    }`}
                  >
                    {formatRole(role)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label>Account Status</Label>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  setFormData({ ...formData, is_active: !formData.is_active })
                }
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-[2px] border transition-colors ${
                  formData.is_active
                    ? "bg-primary border-primary"
                    : "bg-muted border-border"
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-[2px] bg-primary-foreground shadow-xs transition-transform ${
                    formData.is_active ? "translate-x-4.5" : "translate-x-0.5"
                  }`}
                />
              </button>
              <span className="text-xs font-mono font-medium text-foreground uppercase">
                {formData.is_active ? "Active" : "Inactive"}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-2 border-t border-border pt-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={submitting}>
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {submitting
              ? editStaff
                ? "Saving..."
                : "Creating..."
              : editStaff
                ? "Save Changes"
                : "Add Staff"}
          </Button>
        </div>
      </form>
    </FormModal>
  );
}
