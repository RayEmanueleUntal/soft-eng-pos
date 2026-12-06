"use client";

// State and data flow for the Staff Management page.
// Fetches the full roster once, then filters (search/role/status), sorts,
// and paginates client-side.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createStaffUser,
  fetchStaffUser,
  fetchStaffUsers,
  updateStaffUser,
} from "./staff-api";
import { AssignedRole, Staff } from "./types";
import { SortKey } from "@/components/ui/sort-select";
import { sortItems } from "@/lib/utils/sort";
import { getApiErrorMessage } from "@/lib/api";

const PAGE_SIZE = 15;

type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";
type RoleFilter = "ALL" | AssignedRole;

export function useStaff() {
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [sort, setSort] = useState<SortKey>("DEFAULT");
  const [page, setPage] = useState(1);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editStaff, setEditStaff] = useState<Staff | null>(null);
  const [fetchingUserId, setFetchingUserId] = useState<number | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const requestId = useRef(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showFeedback = useCallback(
    (type: "success" | "error", message: string) => {
      setFeedback({ type, message });
    },
    [],
  );

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 5000);
    return () => clearTimeout(timer);
  }, [feedback]);

  // Debounce the search box into the committed query.
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const next = searchInput.trim();
      if (next !== search) {
        setSearch(next);
        setPage(1);
      }
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchInput, search]);

  const loadStaff = useCallback(async () => {
    const current = ++requestId.current;
    setLoading(true);
    setFeedback(null);

    try {
      const items = await fetchStaffUsers();
      if (current !== requestId.current) return;
      setStaffList(items);
    } catch (err) {
      if (current !== requestId.current) return;
      showFeedback(
        "error",
        getApiErrorMessage(err, "Failed to load staff records from server."),
      );
    } finally {
      if (current === requestId.current) setLoading(false);
    }
  }, [showFeedback]);

  useEffect(() => {
    void loadStaff();
  }, [loadStaff]);

  const filteredStaff = useMemo(() => {
    const term = search.toLowerCase();
    return staffList.filter((member) => {
      const matchesSearch =
        !term ||
        `${member.first_name} ${member.last_name} ${member.username}`
          .toLowerCase()
          .includes(term);
      const matchesStatus =
        statusFilter === "ALL"
          ? true
          : statusFilter === "ACTIVE"
            ? member.is_active
            : !member.is_active;
      const matchesRole =
        roleFilter === "ALL" || member.assigned_role === roleFilter;
      return matchesSearch && matchesStatus && matchesRole;
    });
  }, [staffList, search, statusFilter, roleFilter]);

  const sortedStaff = useMemo(
    () =>
      sortItems(filteredStaff, sort, {
        getName: (m) => `${m.first_name} ${m.last_name}`,
      }),
    [filteredStaff, sort],
  );

  // Scoped counts for the status filter (role-scoped like before).
  const roleScopedStaff = useMemo(
    () =>
      roleFilter === "ALL"
        ? staffList
        : staffList.filter((s) => s.assigned_role === roleFilter),
    [staffList, roleFilter],
  );
  const statusCounts = useMemo(
    () => ({
      ALL: roleScopedStaff.length,
      ACTIVE: roleScopedStaff.filter((s) => s.is_active).length,
      INACTIVE: roleScopedStaff.filter((s) => !s.is_active).length,
    }),
    [roleScopedStaff],
  );

  const totalPages = Math.max(1, Math.ceil(sortedStaff.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedStaff = useMemo(
    () => sortedStaff.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [sortedStaff, safePage],
  );

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const openAddModal = useCallback(() => {
    setEditStaff(null);
    setIsModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
    setEditStaff(null);
  }, []);

  const handleEditStaff = useCallback(async (staffMember: Staff) => {
    try {
      setFetchingUserId(staffMember.id);
      const detail = await fetchStaffUser(staffMember.id);
      setEditStaff(detail);
    } catch {
      // Fall back to the row data if the detail endpoint fails.
      setEditStaff(staffMember);
    } finally {
      setFetchingUserId(null);
      setIsModalOpen(true);
    }
  }, []);

  // Resolves null on success (modal closes) or the error message on failure
  // so the modal can show it inline — the page banner sits behind the dialog
  // overlay and auto-dismisses, so it can't be the only error surface.
  // Payloads are built explicitly to match the backend DTOs — the API
  // rejects unknown fields, so `id` must not be sent on update and
  // `is_active` must not be sent on create (CreateStaffUserDto has no such
  // field; new accounts always start active, so an inactive choice is
  // applied with a follow-up PATCH).
  const handleSaveStaff = useCallback(
    async (staffData: {
      id?: number;
      username: string;
      first_name: string;
      last_name: string;
      assigned_role: AssignedRole;
      is_active: boolean;
      password?: string;
    }): Promise<string | null> => {
      setActionLoading(true);
      try {
        if (staffData.id) {
          const { id: _id, ...updatePayload } = staffData;
          await updateStaffUser(staffData.id, updatePayload);
        } else {
          const created = await createStaffUser({
            username: staffData.username,
            first_name: staffData.first_name,
            last_name: staffData.last_name,
            assigned_role: staffData.assigned_role,
            password: staffData.password ?? "",
          });
          // CreateStaffUserDto has no is_active field, so the account is
          // created active and deactivated here. The exposure window is this
          // single PATCH roundtrip; credentials aren't usable until shared.
          if (!staffData.is_active) {
            await updateStaffUser(created.id, { is_active: false });
          }
        }
        closeModal();
        // Reload first, then show the banner — loadStaff clears feedback on
        // start, so showing it before the reload would wipe the message.
        await loadStaff();
        showFeedback(
          "success",
          staffData.id
            ? `Staff member "${staffData.first_name} ${staffData.last_name}" updated successfully.`
            : `New staff member "${staffData.first_name} ${staffData.last_name}" created successfully.`,
        );
        return null;
      } catch (err) {
        const message = getApiErrorMessage(
          err,
          "Failed to save staff member.",
        );
        showFeedback("error", message);
        return message;
      } finally {
        setActionLoading(false);
      }
    },
    [showFeedback, closeModal, loadStaff],
  );

  return {
    staff: paginatedStaff,
    totalRecords: sortedStaff.length,
    loading,
    searchInput,
    setSearchInput,
    statusFilter,
    setStatusFilter: (v: StatusFilter) => {
      setStatusFilter(v);
      setPage(1);
    },
    roleFilter,
    setRoleFilter: (v: RoleFilter) => {
      setRoleFilter(v);
      setPage(1);
    },
    sort,
    setSort: (v: SortKey) => {
      setSort(v);
      setPage(1);
    },
    statusCounts,
    page: safePage,
    setPage,
    totalPages,
    pageSize: PAGE_SIZE,
    isModalOpen,
    editStaff,
    openAddModal,
    closeModal,
    handleEditStaff,
    handleSaveStaff,
    actionLoading,
    fetchingUserId,
    feedback,
    dismissFeedback: () => setFeedback(null),
  };
}
