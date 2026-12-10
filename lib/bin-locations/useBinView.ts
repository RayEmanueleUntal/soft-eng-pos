"use client";

// State and data flow for the bin detail page (inventory/bins/view).
// Resolves the bin from aisle/shelf query params, loads the product catalog
// once, then filters by search/category and sorts/paginates client-side.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BinLocation,
  searchBinLocationExact,
} from "./bin-locations";
import {
  BinProductItem,
  binProductMatchesBin,
  fetchAllProducts,
} from "./bin-products";
import { useProductCategories } from "@/lib/products/product-categories";
import { SortKey } from "@/components/ui/sort-select";
import { sortItems } from "@/lib/utils/sort";
import { getErrorMessage } from "@/lib/utils";

const PAGE_SIZE = 15;

export function useBinView(aisle: string, shelf: string) {
  const [bin, setBin] = useState<BinLocation | null>(null);
  const [binLoading, setBinLoading] = useState(true);
  const [binError, setBinError] = useState<string | null>(null);

  const [catalog, setCatalog] = useState<BinProductItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<string>("ALL");
  const [sort, setSort] = useState<SortKey>("DEFAULT");
  const [page, setPage] = useState(1);

  const requestId = useRef(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { categories } = useProductCategories();

  // Resolve the bin from the aisle/shelf query params.
  useEffect(() => {
    const current = ++requestId.current;
    const a = aisle.trim();
    const s = shelf.trim();

    if (!a || !s) {
      setBinLoading(false);
      setBinError("Missing bin location. Open this page from the Bin Locations list.");
      return;
    }

    setBinLoading(true);
    setBinError(null);
    searchBinLocationExact({ aisle_number: a, shelf_location: s })
      .then((found) => {
        if (current !== requestId.current) return;
        setBin(found);
      })
      .catch((err) => {
        if (current !== requestId.current) return;
        const status = (err as { response?: { status?: number } })?.response
          ?.status;
        setBinError(
          status === 404
            ? `Bin location with aisle "${a}" and shelf "${s}" was not found.`
            : getErrorMessage(err, "Failed to load bin location."),
        );
      })
      .finally(() => {
        if (current === requestId.current) setBinLoading(false);
      });
  }, [aisle, shelf]);

  // Load the full product catalog once per reload.
  useEffect(() => {
    let active = true;
    setCatalogLoading(true);
    setCatalogError(null);

    fetchAllProducts((partial) => {
      if (active) setCatalog(partial);
    })
      .then((items) => {
        if (!active) return;
        setCatalog(items);
      })
      .catch((err) => {
        if (!active) return;
        setCatalogError(
          getErrorMessage(err, "Failed to load products for this bin."),
        );
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  // Debounce search into the committed query.
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchInput]);

  const binProducts = useMemo(() => {
    if (!bin) return [];
    return catalog.filter((item) => binProductMatchesBin(item, bin));
  }, [catalog, bin]);

  const filteredProducts = useMemo(() => {
    const term = search.toLowerCase();
    return binProducts.filter((item) => {
      if (categoryId !== "ALL") {
        if (String(item.categoryId ?? "") !== categoryId) return false;
      }
      if (!term) return true;
      return [item.name, item.sku, item.size_dimensions, item.thread_type, item.material_grade]
        .filter(Boolean)
        .some((field) => field!.toLowerCase().includes(term));
    });
  }, [binProducts, search, categoryId]);

  const sortedProducts = useMemo(
    () =>
      sortItems(filteredProducts, sort, {
        getName: (p) => p.name,
        getStock: (p) => p.current_quantity,
      }),
    [filteredProducts, sort],
  );

  const totalPages = Math.max(1, Math.ceil(sortedProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedProducts = useMemo(
    () =>
      sortedProducts.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [sortedProducts, safePage],
  );

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  const loading = binLoading || (catalogLoading && catalog.length === 0);

  return {
    bin,
    binError,
    products: paginatedProducts,
    totalRecords: sortedProducts.length,
    loading,
    productsLoading: catalogLoading,
    catalogError,
    categories,
    searchInput,
    setSearchInput,
    categoryId,
    setCategoryId: (v: string) => {
      setCategoryId(v);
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
    reload,
  };
}
