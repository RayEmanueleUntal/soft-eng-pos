"use client";

// State and data flow for the Customers list page.
// Search/type stay server-side; the full match set is fetched once per
// query, then sorted (credit/outstanding keep retail customers last) and
// paginated client-side because the API's relation sort puts null
// wholesale profiles first on descending sorts.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getCustomers } from "./customer-api";
import { Customer, CustomerType } from "./types";
import { SortKey } from "@/components/ui/sort-select";
import { sortItems } from "@/lib/utils/sort";
import { getErrorMessage } from "@/lib/utils";

const PAGE_SIZE = 15;
const FETCH_LIMIT = 100;

export function useCustomers() {
  const router = useRouter();

  const [allCustomers, setAllCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<CustomerType | "">("");
  const [sort, setSort] = useState<SortKey>("DEFAULT");
  const [page, setPage] = useState(1);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(
    null,
  );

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

  const loadCustomers = useCallback(async () => {
    const current = ++requestId.current;
    setLoading(true);
    setFeedback(null);

    try {
      // Page through every match so client-side sorting sees the full set.
      const all: Customer[] = [];
      let pageNum = 1;
      let totalPages = 1;
      do {
        const result = await getCustomers({
          search: search || undefined,
          type: typeFilter || undefined,
          page: pageNum,
          limit: FETCH_LIMIT,
        });
        all.push(...(result.data ?? []));
        totalPages = result.totalPages ?? 1;
        pageNum += 1;
      } while (pageNum <= totalPages);

      if (current !== requestId.current) return;
      setAllCustomers(all);
    } catch (err) {
      if (current !== requestId.current) return;
      showFeedback(
        "error",
        getErrorMessage(err, "Failed to load customers. Please try again."),
      );
    } finally {
      if (current === requestId.current) setLoading(false);
    }
  }, [search, typeFilter, showFeedback]);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const sortedCustomers = useMemo(
    () =>
      sortItems(allCustomers, sort, {
        getName: (c) => c.name,
        getCreditLimit: (c) => c.wholesale?.credit_limit,
        getOutstanding: (c) => c.wholesale?.outstanding_balance,
        getDate: (c) => c.createdAt,
      }),
    [allCustomers, sort],
  );

  const total = sortedCustomers.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const customers = useMemo(
    () =>
      sortedCustomers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [sortedCustomers, safePage],
  );

  // Clamp page if filters shrink the result set.
  useEffect(() => {
    if (page > totalPages && totalPages > 0) setPage(totalPages);
  }, [page, totalPages]);

  const openAddModal = useCallback(() => setIsAddOpen(true), []);
  const closeAddModal = useCallback(() => setIsAddOpen(false), []);

  const openEditModal = useCallback((customer: Customer) => {
    setSelectedCustomer(customer);
    setIsEditOpen(true);
  }, []);

  const closeEditModal = useCallback(() => {
    setIsEditOpen(false);
    setSelectedCustomer(null);
  }, []);

  const settleCredit = useCallback(
    (customer: Customer) => {
      router.push(`/dashboard/customers/settle/${customer.id}`);
    },
    [router],
  );

  // Reload first, then show the banner — loadCustomers clears feedback on
  // start, so showing it before the reload would wipe the success message.
  const handleSaved = useCallback(
    async (customer: Customer, isEdit: boolean) => {
      await loadCustomers();
      showFeedback(
        "success",
        isEdit
          ? `Customer "${customer.name}" updated successfully.`
          : `Customer "${customer.name}" added successfully.`,
      );
    },
    [showFeedback, loadCustomers],
  );

  const handleSaveError = useCallback(
    (message: string) => {
      showFeedback("error", message);
    },
    [showFeedback],
  );

  return {
    customers,
    total,
    loading,
    searchInput,
    setSearchInput,
    typeFilter,
    setTypeFilter: (v: CustomerType | "") => {
      setTypeFilter(v);
      setPage(1);
    },
    sort,
    setSort: (v: SortKey) => {
      setSort(v);
      setPage(1);
    },
    page: safePage,
    setPage,
    totalPages,
    pageSize: PAGE_SIZE,
    isAddOpen,
    openAddModal,
    closeAddModal,
    isEditOpen,
    selectedCustomer,
    openEditModal,
    closeEditModal,
    settleCredit,
    handleSaved,
    handleSaveError,
    feedback,
    dismissFeedback: () => setFeedback(null),
    reload: () => void loadCustomers(),
  };
}
