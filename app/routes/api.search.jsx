import { authenticate } from "../shopify.server";
import { searchCatalog } from "../services/catalog.server";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

/** GET /api/search?type=products|collections|tags&q=... (admin session required) */
export const loader = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const url = new URL(request.url);
  const type = ["products", "collections", "tags"].includes(url.searchParams.get("type"))
    ? url.searchParams.get("type")
    : "products";
  const q = (url.searchParams.get("q") || "").slice(0, 100);

  try {
    return json({ results: await searchCatalog(admin, type, q) });
  } catch (error) {
    console.error("[search]", error);
    return json({ error: "Search failed. Please try again." }, 500);
  }
};
