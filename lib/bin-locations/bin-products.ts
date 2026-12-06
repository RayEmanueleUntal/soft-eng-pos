// Fetches the full product catalog for bin-view filtering.
// GET /products caps limit at 100, so the catalog is pulled page-by-page in
// small parallel batches (~80 requests for the full catalog). A short-lived
// cache prevents 429s on repeated bin views; mutations that change product
// data (product form, stock movements, bin assignment) call
// invalidateBinCatalogCache() so edits show up immediately.

import { apiClient } from "@/lib/api";

export interface BinProductItem {
  id: number;
  sku?: string | null;
  name: string;
  categoryId?: number | null;
  category_name?: string | null;
  size_dimensions?: string | null;
  thread_type?: string | null;
  material_grade?: string | null;
  current_quantity: number;
  binId?: number | null;
  bin_aisle_number?: string | null;
  bin_shelf_location?: string | null;
}

interface ProductsResponse {
  data: BinProductItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// Kept under the API's 100 req/min rate window: one cold fetch is ~80
// requests, so a second cold fetch within the same minute would 429.
const CACHE_TTL_MS = 60_000;
const SESSION_CACHE_KEY = "pos_bin_catalog_cache_v4";
const PAGE_LIMIT = 100; // DTO maximum — avoids the limit>100 400 quirk
const BATCH_SIZE = 4;

interface CatalogCache {
  products: BinProductItem[];
  fetchedAt: number;
}

let memoryCache: CatalogCache | null = null;
let inFlight: Promise<BinProductItem[]> | null = null;

function readCacheEntry(): CatalogCache | null {
  if (memoryCache && Date.now() - memoryCache.fetchedAt < CACHE_TTL_MS) {
    return memoryCache;
  }
  if (typeof window !== "undefined") {
    try {
      const raw = sessionStorage.getItem(SESSION_CACHE_KEY);
      if (raw) {
        const parsed: CatalogCache = JSON.parse(raw);
        if (Date.now() - parsed.fetchedAt < CACHE_TTL_MS) {
          memoryCache = parsed;
          return parsed;
        }
      }
    } catch {
      // Ignore storage errors
    }
  }
  return null;
}

function readCache(): BinProductItem[] | null {
  return readCacheEntry()?.products ?? null;
}

// `fetchedAt` is the timestamp of the last FULL catalog scan. Single-product
// syncs pass the existing timestamp through so they don't extend the cache's
// freshness window — only a complete refetch may do that.
function writeCache(products: BinProductItem[], fetchedAt = Date.now()) {
  const entry: CatalogCache = { products, fetchedAt };
  memoryCache = entry;
  if (typeof window !== "undefined") {
    try {
      sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(entry));
    } catch {
      // Ignore storage errors
    }
  }
}

interface ProductDetailResponse {
  id: number;
  sku?: string | null;
  name: string;
  categoryId?: number | null;
  category?: { id?: number; name?: string | null } | null;
  category_name?: string | null;
  size_dimensions?: string | null;
  thread_type?: string | null;
  material_grade?: string | null;
  current_quantity?: number;
  binId?: number | null;
  bin_location?: {
    aisle_number?: string | null;
    shelf_location?: string | null;
  } | null;
  bin_aisle_number?: string | null;
  bin_shelf_location?: string | null;
}

function toBinProductItem(p: ProductDetailResponse): BinProductItem {
  return {
    id: p.id,
    sku: p.sku ?? null,
    name: p.name,
    categoryId: p.categoryId ?? p.category?.id ?? null,
    category_name: p.category?.name ?? p.category_name ?? null,
    size_dimensions: p.size_dimensions ?? null,
    thread_type: p.thread_type ?? null,
    material_grade: p.material_grade ?? null,
    current_quantity: Number(p.current_quantity ?? 0),
    binId: p.binId ?? null,
    bin_aisle_number:
      p.bin_location?.aisle_number ?? p.bin_aisle_number ?? null,
    bin_shelf_location:
      p.bin_location?.shelf_location ?? p.bin_shelf_location ?? null,
  };
}

/**
 * Refreshes a single product inside the cached catalog with one
 * GET /products/:id request, instead of invalidating the whole cache and
 * forcing an ~80-request rescan on the next bin view. No-op when the cache
 * is empty — the next visit fetches fresh anyway. New products are appended.
 */
export async function syncBinCatalogProduct(
  productId: number,
): Promise<void> {
  const entry = readCacheEntry();
  if (!entry) return;
  try {
    const response = await apiClient.get<ProductDetailResponse>(
      `/products/${productId}`,
    );
    const item = toBinProductItem(response.data);
    const index = entry.products.findIndex((p) => p.id === productId);
    if (index >= 0) {
      entry.products[index] = item;
    } else {
      entry.products.push(item);
    }
    // Preserve the full-fetch timestamp — a row update must not extend the
    // cache's freshness window.
    writeCache(entry.products, entry.fetchedAt);
  } catch {
    // Leave the cache as-is; the next cold fetch will be correct.
  }
}

export function invalidateBinCatalogCache() {
  memoryCache = null;
  if (typeof window !== "undefined") {
    try {
      sessionStorage.removeItem(SESSION_CACHE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}

async function fetchProductsPage(page: number) {
  const response = await apiClient.get<ProductsResponse>("/products", {
    params: { page, limit: PAGE_LIMIT },
  });
  return response.data;
}

async function loadAllProducts(
  onProgress?: (items: BinProductItem[]) => void,
): Promise<BinProductItem[]> {
  const first = await fetchProductsPage(1);
  const totalPages = first.meta?.totalPages ?? 1;
  const all = [...(first.data ?? [])];
  // Publish immutable snapshots — `all` keeps growing, and consumers memoize
  // on the array reference, so passing `all` itself would hide later pages.
  onProgress?.([...all]);

  for (let p = 2; p <= totalPages; p += BATCH_SIZE) {
    const batchPages = Array.from(
      { length: Math.min(BATCH_SIZE, totalPages - p + 1) },
      (_, i) => p + i,
    );
    const responses = await Promise.all(batchPages.map(fetchProductsPage));
    for (const res of responses) {
      all.push(...(res.data ?? []));
    }
    onProgress?.([...all]);
  }

  writeCache(all);
  return all;
}

/**
 * Returns every product in the catalog. Serves the short-lived cache when
 * fresh; concurrent callers share the same in-flight request.
 * `onProgress` reports the running total as pages arrive.
 */
export function fetchAllProducts(
  onProgress?: (items: BinProductItem[]) => void,
): Promise<BinProductItem[]> {
  const cached = readCache();
  if (cached) return Promise.resolve(cached);
  if (!inFlight) {
    inFlight = loadAllProducts(onProgress).finally(() => {
      inFlight = null;
    });
  }
  return inFlight;
}

export function binProductMatchesBin(
  item: BinProductItem,
  bin: { id: number; aisle_number: string; shelf_location: string },
): boolean {
  if (item.binId !== undefined && item.binId !== null) {
    return Number(item.binId) === Number(bin.id);
  }
  return (
    (item.bin_aisle_number ?? "").trim().toLowerCase() ===
      bin.aisle_number.trim().toLowerCase() &&
    (item.bin_shelf_location ?? "").trim().toLowerCase() ===
      bin.shelf_location.trim().toLowerCase()
  );
}
