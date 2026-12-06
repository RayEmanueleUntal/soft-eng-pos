"use client";

// State and data flow for the Bin Locations list page.
// Fetches the full matching set once per search/reload, then sorts and
// paginates client-side (the API has no sort params).

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BinLocation, getBinLocations } from "./bin-locations";
import { SortKey } from "@/components/ui/sort-select";
import { sortItems } from "@/lib/utils/sort";
import { getErrorMessage } from "@/lib/utils";

const PAGE_SIZE = 15;
const FETCH_LIMIT = 100;

export function useBins() {
  const [bins, setBins] = useState<BinLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortKey>("DEFAULT");
  const [page, setPage] = useState(1);

  const [isModalOpen, setIsModalOpen] = useState(false);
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

  const loadBins = useCallback(async () => {
    const current = ++requestId.current;
    setLoading(true);
    setFeedback(null);

    try {
      // The API caps limit at 100; page through everything so client-side
      // sort/pagination sees the full match set.
      const all: BinLocation[] = [];
      let pageNum = 1;
      let totalPages = 1;
      do {
        const res = await getBinLocations({
          page: pageNum,
          limit: FETCH_LIMIT,
          search: search || undefined,
        });
        all.push(...(res.data ?? []));
        totalPages = res.meta?.totalPages ?? 1;
        pageNum += 1;
      } while (pageNum <= totalPages);

      if (current !== requestId.current) return;
      setBins(all);
    } catch (err) {
      if (current !== requestId.current) return;
      showFeedback(
        "error",
        getErrorMessage(err, "Failed to load bin locations."),
      );
    } finally {
      if (current === requestId.current) setLoading(false);
    }
  }, [search, showFeedback]);

  useEffect(() => {
    void loadBins();
  }, [loadBins]);

  const sortedBins = useMemo(() => {
    // Aisle first, then shelf — matches the backend's default ordering.
    return sortItems(bins, sort, {
      getName: (b) => `${b.aisle_number}|${b.shelf_location}`,
    });
  }, [bins, sort]);

  const totalPages = Math.max(1, Math.ceil(sortedBins.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedBins = useMemo(
    () => sortedBins.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [sortedBins, safePage],
  );

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const openCreateModal = useCallback(() => setIsModalOpen(true), []);
  const closeModal = useCallback(() => setIsModalOpen(false), []);

  // Reload first, then show the banner — loadBins clears feedback on start,
  // so showing it before the reload would wipe the success message.
  const handleCreated = useCallback(
    async (newBin: BinLocation) => {
      await loadBins();
      showFeedback(
        "success",
        `Bin Location BIN-${newBin.aisle_number}-${newBin.shelf_location} successfully created.`,
      );
      setPage(1);
    },
    [loadBins, showFeedback],
  );

  const handleCreateError = useCallback(
    (message: string) => {
      showFeedback("error", message);
    },
    [showFeedback],
  );

  return {
    bins: paginatedBins,
    totalRecords: sortedBins.length,
    loading,
    searchInput,
    setSearchInput,
    sort,
    setSort: (v: SortKey) => {
      setSort(v);
      setPage(1);
    },
    page: safePage,
    setPage,
    totalPages,
    pageSize: PAGE_SIZE,
    isModalOpen,
    openCreateModal,
    closeModal,
    handleCreated,
    handleCreateError,
    feedback,
    dismissFeedback: () => setFeedback(null),
    reload: () => void loadBins(),
  };
}
