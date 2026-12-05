// Session notice carried from product create and edit back to the products list.
// The form pages write it before routing; the list reads it once on mount.
// Failed saves never write this key, so the form page keeps its own banner.

export const PRODUCTS_LIST_NOTICE_KEY = "products-list-notice";

export interface ProductsListNotice {
  variant: "success";
  message: string;
}

// Survives the dev strict-mode remount that would otherwise drop the notice.
let replayNotice: string | null = null;
let replayTimer: number | null = null;

// Stores the success copy the products list should show after navigation.
export function writeProductsListNotice(message: string) {
  const notice: ProductsListNotice = { variant: "success", message };
  try {
    sessionStorage.setItem(PRODUCTS_LIST_NOTICE_KEY, JSON.stringify(notice));
  } catch {
    // Ignore quota and privacy-mode failures.
  }
}

// Reads the list notice, removes it, and keeps one short replay for a remount.
export function consumeProductsListNotice(): string | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = sessionStorage.getItem(PRODUCTS_LIST_NOTICE_KEY);
    if (raw) {
      sessionStorage.removeItem(PRODUCTS_LIST_NOTICE_KEY);
      const parsed = JSON.parse(raw) as Partial<ProductsListNotice>;
      const message =
        typeof parsed.message === "string" ? parsed.message : null;
      armReplay(message);
      return message;
    }
  } catch {
    sessionStorage.removeItem(PRODUCTS_LIST_NOTICE_KEY);
  }

  return replayNotice;
}

// Holds the notice briefly so a second mount in the same turn can still show it.
function armReplay(message: string | null) {
  replayNotice = message;
  if (replayTimer !== null) window.clearTimeout(replayTimer);
  replayTimer = window.setTimeout(() => {
    replayNotice = null;
    replayTimer = null;
  }, 200);
}
