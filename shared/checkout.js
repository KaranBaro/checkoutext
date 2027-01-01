/**
 * Helpers shared by all Checkout EXT UI extensions. Bundled into each
 * extension at build time (imported by relative path).
 * Uses the global `shopify` object that checkout provides.
 */

export const UPSELL_ATTRIBUTE = "_cext_upsell";

const EMPTY_CONFIG = { v: 1, plan: "none", maxProducts: 0, upsells: [], offers: [], messages: [], banners: [], tiers: [] };

/** Reads the app's published config from the shop metafield $app:config. */
export function readConfig() {
  const entries = shopify.appMetafields?.value || [];
  // Only metafields declared in the extension's TOML are returned, and the
  // "$app" namespace can come back resolved (app--<id>), so match on key.
  const entry = entries.find((e) => e?.target?.type === "shop" && e?.metafield?.key === "config");
  const raw = entry?.metafield?.value;
  if (!raw) return EMPTY_CONFIG;
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    return { ...EMPTY_CONFIG, ...parsed };
  } catch (error) {
    console.error("[Checkout EXT] config parse error", error);
    return EMPTY_CONFIG;
  }
}

/** "checkout" or "thankyou", from the target this block was placed on. */
export function currentPage() {
  const target = shopify.extension?.target || "";
  return target.startsWith("purchase.thank-you") || target.startsWith("customer-account.order-status")
    ? "thankyou"
    : "checkout";
}

export function subtotal() {
  return Number(shopify.cost?.subtotalAmount?.value?.amount ?? 0);
}

export function currencyCode() {
  return shopify.cost?.subtotalAmount?.value?.currencyCode || shopify.localization?.currency?.value?.isoCode || "USD";
}

export function money(amount, currency = currencyCode()) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return "";
  try {
    return shopify.i18n.formatCurrency(value, { currency });
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

/** True when an item's optional start/end dates include now. */
export function isScheduledNow(item, now = new Date()) {
  if (item.startsAt && new Date(item.startsAt) > now) return false;
  if (item.endsAt && new Date(item.endsAt) < now) return false;
  return true;
}

/**
 * Minimums are set in the store's currency. Checkout gives no exchange rate,
 * so amounts can only be compared when the shopper pays in that currency.
 */
export function canCompareMinimums(config) {
  return !config?.currency || config.currency === currencyCode();
}

export function meetsMinimum(item, config, cartSubtotal = subtotal()) {
  if (!item.minSubtotal) return true;
  return canCompareMinimums(config) && cartSubtotal >= Number(item.minSubtotal);
}

export function numericId(gid) {
  return String(gid || "").split("/").pop();
}

export function storefrontBase() {
  const url = shopify.shop?.storefrontUrl || "";
  return url.replace(/\/+$/, "");
}

/** Turns "/collections/sale" into an absolute storefront URL. */
export function absoluteUrl(url) {
  if (!url) return "";
  if (url.startsWith("/")) return `${storefrontBase()}${url}`;
  return url;
}
