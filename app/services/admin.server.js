/**
 * Runs an Admin GraphQL operation and throws a readable error on
 * top-level errors or userErrors, so callers can show it to the merchant.
 */
export async function gql(admin, query, variables = {}) {
  const response = await admin.graphql(query, { variables });
  const body = await response.json();

  if (body.errors?.length) {
    const message = body.errors.map((e) => e.message).join("; ");
    throw new Error(`Shopify API error: ${message}`);
  }

  return body.data;
}

export function throwOnUserErrors(result, label = "Shopify") {
  const errors = result?.userErrors || [];
  if (errors.length) {
    throw new Error(
      `${label}: ${errors.map((e) => (e.field ? `${e.field.join(".")}: ` : "") + e.message).join("; ")}`,
    );
  }
  return result;
}

export function storeHandle(shopDomain) {
  return shopDomain.replace(/\.myshopify\.com$/, "");
}

export function adminUrl(shopDomain, path) {
  return `https://admin.shopify.com/store/${storeHandle(shopDomain)}${path}`;
}

export function parseJson(value, fallback) {
  if (value === null || value === undefined || value === "") return fallback;
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function toNumberOrNull(value) {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
