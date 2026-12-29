import { gql } from "./admin.server";

const SEARCH_PRODUCTS = `#graphql
  query CheckoutExtSearchProducts($query: String, $first: Int!) {
    products(first: $first, query: $query, sortKey: RELEVANCE) {
      nodes {
        id
        title
        status
        totalInventory
        featuredMedia { preview { image { url(transform: { maxWidth: 120 }) } } }
        priceRangeV2 { minVariantPrice { amount currencyCode } }
      }
    }
  }
`;

const SEARCH_COLLECTIONS = `#graphql
  query CheckoutExtSearchCollections($query: String, $first: Int!) {
    collections(first: $first, query: $query) {
      nodes {
        id
        title
        productsCount { count }
        image { url(transform: { maxWidth: 120 }) }
      }
    }
  }
`;

const PRODUCT_TAGS = `#graphql
  query CheckoutExtProductTags($first: Int!, $after: String) {
    productTags(first: $first, after: $after) {
      nodes
      pageInfo { hasNextPage endCursor }
    }
  }
`;

// Escapes a merchant's search text for Shopify's search syntax.
function searchTerm(q) {
  const clean = String(q || "").trim().replace(/["\\]/g, " ");
  return clean ? `title:*${clean}*` : null;
}

export async function searchCatalog(admin, type, q) {
  if (type === "collections") {
    const data = await gql(admin, SEARCH_COLLECTIONS, { query: searchTerm(q), first: 20 });
    return data.collections.nodes.map((c) => ({
      id: c.id,
      title: c.title,
      image: c.image?.url || null,
      meta: `${c.productsCount?.count ?? 0} products`,
    }));
  }

  if (type === "tags") {
    // Tags have no server-side text search, so page through and filter.
    const needle = String(q || "").trim().toLowerCase();
    const found = [];
    let after = null;
    for (let page = 0; page < 8; page++) {
      const data = await gql(admin, PRODUCT_TAGS, { first: 250, after });
      for (const tag of data.productTags.nodes) {
        if (!needle || tag.toLowerCase().includes(needle)) found.push(tag);
      }
      if (found.length >= 30 || !data.productTags.pageInfo.hasNextPage) break;
      after = data.productTags.pageInfo.endCursor;
    }
    return found.slice(0, 30).map((tag) => ({ id: tag, tag, title: tag, image: null, meta: "Tag" }));
  }

  const text = searchTerm(q);
  const data = await gql(admin, SEARCH_PRODUCTS, {
    // Only active products: shoppers can't buy draft or archived ones.
    query: text ? `(${text} OR sku:*${String(q).trim()}*) AND status:active` : "status:active",
    first: 20,
  });
  return data.products.nodes.map((p) => {
    const price = p.priceRangeV2?.minVariantPrice;
    return {
      id: p.id,
      title: p.title,
      image: p.featuredMedia?.preview?.image?.url || null,
      meta: [
        price ? `${price.amount} ${price.currencyCode}` : null,
        p.status !== "ACTIVE" ? p.status.toLowerCase() : null,
        p.totalInventory <= 0 ? "out of stock" : null,
      ]
        .filter(Boolean)
        .join(" · "),
    };
  });
}
