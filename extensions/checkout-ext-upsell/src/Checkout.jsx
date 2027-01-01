/* eslint-disable react/prop-types */
import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useEffect, useState } from "preact/hooks";
import {
  UPSELL_ATTRIBUTE,
  currentPage,
  meetsMinimum,
  money,
  numericId,
  readConfig,
  storefrontBase,
  subtotal,
} from "../../../shared/checkout.js";

export default async () => {
  render(<UpsellBlock />, document.body);
};

const PRODUCT_FIELDS = `
  id
  title
  availableForSale
  featuredImage { url(transform: { maxWidth: 400 }) altText }
  variants(first: 20) {
    nodes {
      id
      title
      availableForSale
      price { amount currencyCode }
      compareAtPrice { amount currencyCode }
      image { url(transform: { maxWidth: 400 }) altText }
    }
  }
`;

// ---------- data ----------

function countryContext() {
  const country = shopify.localization?.country?.value?.isoCode;
  return country
    ? { def: ", $country: CountryCode", directive: "@inContext(country: $country)", vars: { country } }
    : { def: "", directive: "", vars: {} };
}

async function storefront(query, variables) {
  const result = await shopify.query(query, { variables });
  if (result?.errors?.length) {
    console.error("[Checkout EXT] Storefront errors", result.errors);
  }
  return result?.data || {};
}

/** Loads candidate products for an upsell from the Storefront API (live price & stock). */
async function loadProducts(upsell, limit) {
  const ctx = countryContext();
  const first = Math.min(50, Math.max(limit * 3, 10)); // over-fetch to skip unavailable / in-cart items

  if (upsell.source.type === "products") {
    if (!upsell.source.ids.length) return [];
    const data = await storefront(
      `query CextProducts($ids: [ID!]!${ctx.def}) ${ctx.directive} {
        nodes(ids: $ids) { ... on Product { ${PRODUCT_FIELDS} } }
      }`,
      { ids: upsell.source.ids.slice(0, 50), ...ctx.vars },
    );
    return (data.nodes || []).filter(Boolean);
  }

  if (upsell.source.type === "collections") {
    const lists = await Promise.all(
      upsell.source.ids.slice(0, 5).map((id) =>
        storefront(
          `query CextCollection($id: ID!, $first: Int!${ctx.def}) ${ctx.directive} {
            collection(id: $id) { products(first: $first) { nodes { ${PRODUCT_FIELDS} } } }
          }`,
          { id, first, ...ctx.vars },
        ).then((d) => d.collection?.products?.nodes || []),
      ),
    );
    return dedupe(lists.flat());
  }

  if (upsell.source.type === "tags") {
    if (!upsell.source.tags.length) return [];
    const q = upsell.source.tags.map((t) => `tag:"${String(t).replace(/"/g, "")}"`).join(" OR ");
    const data = await storefront(
      `query CextTagged($q: String!, $first: Int!${ctx.def}) ${ctx.directive} {
        products(first: $first, query: $q) { nodes { ${PRODUCT_FIELDS} } }
      }`,
      { q, first, ...ctx.vars },
    );
    return data.products?.nodes || [];
  }

  return [];
}

function dedupe(products) {
  const seen = new Set();
  return products.filter((p) => p && !seen.has(p.id) && seen.add(p.id));
}

/** Tags and collections of products in the cart, for display conditions. */
async function loadCartProductInfo(productIds) {
  if (!productIds.length) return {};
  const data = await storefront(
    `query CextCartInfo($ids: [ID!]!) {
      nodes(ids: $ids) { ... on Product { id tags collections(first: 100) { nodes { id } } } }
    }`,
    { ids: productIds.slice(0, 100) },
  );
  const info = {};
  for (const node of data.nodes || []) {
    if (!node) continue;
    info[node.id] = {
      tags: (node.tags || []).map((t) => t.toLowerCase()),
      collections: (node.collections?.nodes || []).map((c) => c.id),
    };
  }
  return info;
}

function triggerMatches(trigger, config, cartProductIds, cartInfo, cartSubtotal) {
  if (!meetsMinimum(trigger, config, cartSubtotal)) return false;
  switch (trigger.type) {
    case "products":
      return cartProductIds.some((id) => trigger.ids.includes(id));
    case "collections":
      return cartProductIds.some((id) => (cartInfo[id]?.collections || []).some((c) => trigger.ids.includes(c)));
    case "tags": {
      const wanted = trigger.tags.map((t) => t.toLowerCase());
      return cartProductIds.some((id) => (cartInfo[id]?.tags || []).some((t) => wanted.includes(t)));
    }
    default:
      return true;
  }
}

function pickVariant(product) {
  return (product.variants?.nodes || []).find((v) => v.availableForSale) || null;
}

// ---------- component ----------

function UpsellBlock() {
  const config = readConfig();
  const page = currentPage();
  const offerId = String(shopify.settings.value?.offer_id || "").trim();
  const lines = shopify.lines?.value || [];
  const cartSubtotal = subtotal();

  const cartProductIds = [...new Set(lines.map((l) => l.merchandise?.product?.id).filter(Boolean))];

  const candidates = config.upsells.filter(
    (u) => u.pages.includes(page) && (!offerId || u.id === offerId),
  );
  const needsCartInfo = candidates.some((u) => u.trigger.type === "collections" || u.trigger.type === "tags");
  const candidateKey = candidates.map((u) => u.id).join(",");

  const [state, setState] = useState({ loading: true, offers: [] });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const cartInfo = needsCartInfo ? await loadCartProductInfo(cartProductIds) : {};
        const matched = candidates.filter((u) => triggerMatches(u.trigger, config, cartProductIds, cartInfo, cartSubtotal));
        const offers = await Promise.all(
          matched.map(async (u) => ({ upsell: u, products: await loadProducts(u, Math.min(u.maxProducts, config.maxProducts || u.maxProducts)) })),
        );
        if (!cancelled) setState({ loading: false, offers });
      } catch (error) {
        console.error("[Checkout EXT] upsell load failed", error);
        if (!cancelled) setState({ loading: false, offers: [] });
      }
    })();
    return () => {
      cancelled = true;
    };
    // Re-run when the offers or cart products change, or the subtotal crosses a threshold.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidateKey, cartProductIds.join(","), Math.floor(cartSubtotal)]);

  if (state.loading || !state.offers.length) return null;

  const blocks = state.offers
    .map(({ upsell, products }) => {
      const limit = Math.min(upsell.maxProducts, config.maxProducts || upsell.maxProducts);
      const addedHere = new Set(
        lines
          .filter((l) => (l.attributes || []).some((a) => a.key === UPSELL_ATTRIBUTE && a.value === upsell.id))
          .map((l) => l.merchandise?.id),
      );
      const items = products
        .map((p) => ({ product: p, variant: pickVariant(p) }))
        .filter(({ product, variant }) => {
          if (!variant) return false;
          if (addedHere.has(variant.id)) return true; // keep it visible as "Added"
          if (upsell.hideIfInCart && cartProductIds.includes(product.id)) return false;
          return true;
        })
        .slice(0, limit);
      return { upsell, items };
    })
    .filter((b) => b.items.length);

  if (!blocks.length) return null;

  return (
    <s-stack gap="large-100">
      {blocks.map(({ upsell, items }) => (
        <Offer key={upsell.id} upsell={upsell} items={items} page={page} lines={lines} />
      ))}
    </s-stack>
  );
}

function Offer({ upsell, items, page, lines }) {
  const [error, setError] = useState("");
  const canAdd = page === "checkout" && shopify.instructions?.value?.lines?.canAddCartLine !== false;

  const cards = items.map(({ product, variant }) => {
    const line = lines.find((l) => l.merchandise?.id === variant.id);
    return (
      <ProductCard
        key={product.id}
        upsell={upsell}
        product={product}
        variant={variant}
        line={line}
        page={page}
        canAdd={canAdd}
        onError={setError}
        compact={upsell.layout === "slider"}
      />
    );
  });

  return (
    <s-stack gap="base">
      <s-stack gap="small-200">
        {upsell.heading && <s-heading>{upsell.heading}</s-heading>}
        {upsell.subheading && <s-text color="subdued">{upsell.subheading}</s-text>}
      </s-stack>

      {error && (
        <s-banner tone="critical">{error}</s-banner>
      )}

      {upsell.layout === "slider" ? (
        <Slider cards={cards} />
      ) : upsell.layout === "scroll" ? (
        <s-scroll-box maxInlineSize="100%">
          <s-stack direction="inline" gap="base">
            {cards.map((card, i) => (
              <s-box key={i} inlineSize="190px" minInlineSize="190px">
                {card}
              </s-box>
            ))}
          </s-stack>
        </s-scroll-box>
      ) : (
        <s-grid gridTemplateColumns={items.length > 1 ? "1fr 1fr" : "1fr"} gap="base">
          {cards}
        </s-grid>
      )}
    </s-stack>
  );
}

function Slider({ cards }) {
  const [index, setIndex] = useState(0);
  const i = Math.min(index, cards.length - 1);
  if (cards.length === 1) return cards[0];
  return (
    <s-stack gap="small">
      {cards[i]}
      <s-grid gridTemplateColumns="auto 1fr auto" alignItems="center" gap="small">
        <s-button
          variant="secondary"
          accessibilityLabel="Previous product"
          onClick={() => setIndex((i - 1 + cards.length) % cards.length)}
        >
          ‹
        </s-button>
        <s-text color="subdued" accessibilityVisibility="visible">
          {i + 1} / {cards.length}
        </s-text>
        <s-button
          variant="secondary"
          accessibilityLabel="Next product"
          onClick={() => setIndex((i + 1) % cards.length)}
        >
          ›
        </s-button>
      </s-grid>
    </s-stack>
  );
}

function ProductCard({ upsell, product, variant, line, page, canAdd, onError, compact }) {
  const [busy, setBusy] = useState(false);
  const image = variant.image || product.featuredImage;
  const price = money(variant.price.amount, variant.price.currencyCode);
  const compareAt =
    variant.compareAtPrice && Number(variant.compareAtPrice.amount) > Number(variant.price.amount)
      ? money(variant.compareAtPrice.amount, variant.compareAtPrice.currencyCode)
      : null;
  // Say which size or color gets added. Single-variant products use "Default Title".
  const variantTitle = variant.title && variant.title !== "Default Title" ? variant.title : null;
  const fullTitle = variantTitle ? `${product.title}, ${variantTitle}` : product.title;
  const extraOff = page === "checkout" && upsell.discountPercent ? upsell.discountPercent : null;

  const add = async () => {
    setBusy(true);
    onError("");
    const result = await shopify.applyCartLinesChange({
      type: "addCartLine",
      merchandiseId: variant.id,
      quantity: 1,
      attributes: [{ key: UPSELL_ATTRIBUTE, value: upsell.id }],
    });
    setBusy(false);
    if (result?.type === "error") onError("This item couldn't be added. Please try again.");
  };

  const remove = async () => {
    setBusy(true);
    const result = await shopify.applyCartLinesChange({ type: "removeCartLine", id: line.id, quantity: line.quantity });
    setBusy(false);
    if (result?.type === "error") onError("This item couldn't be removed.");
  };

  let action = null;
  if (page === "thankyou") {
    const code = upsell.thankYouCode ? `?discount=${encodeURIComponent(upsell.thankYouCode)}` : "";
    const href = `${storefrontBase()}/cart/${numericId(variant.id)}:1${code}`;
    action = (
      <s-button variant="primary" href={href} target="_blank" inlineSize="fill">
        {upsell.buttonLabel || "Buy now"}
      </s-button>
    );
  } else if (line) {
    action = (
      <s-button variant="secondary" onClick={remove} loading={busy} inlineSize={compact ? "auto" : "fill"} accessibilityLabel={`Remove ${fullTitle}`}>
        Added ✓ Remove
      </s-button>
    );
  } else if (canAdd) {
    action = (
      <s-button variant="primary" onClick={add} loading={busy} inlineSize={compact ? "auto" : "fill"} accessibilityLabel={`Add ${fullTitle}`}>
        {upsell.buttonLabel || "Add"}
      </s-button>
    );
  }

  const info = (
    <s-stack gap="small-300">
      <s-text type="strong">{product.title}</s-text>
      {variantTitle && <s-text color="subdued">{variantTitle}</s-text>}
      <s-stack direction="inline" gap="small-200" alignItems="center">
        <s-text>{price}</s-text>
        {compareAt && <s-text type="redundant" color="subdued">{compareAt}</s-text>}
        {extraOff && <s-badge tone="neutral">Extra {extraOff}% off</s-badge>}
      </s-stack>
    </s-stack>
  );

  const img = image?.url ? (
    <s-image src={image.url} alt={image.altText || product.title} aspectRatio="1" objectFit="cover" borderRadius="base" />
  ) : null;

  if (compact) {
    return (
      <s-box border="base" borderRadius="base" padding="base">
        <s-grid gridTemplateColumns={img ? "64px 1fr auto" : "1fr auto"} gap="base" alignItems="center">
          {img && <s-box inlineSize="64px">{img}</s-box>}
          {info}
          {action}
        </s-grid>
      </s-box>
    );
  }

  return (
    <s-box border="base" borderRadius="base" padding="base" blockSize="100%">
      <s-stack gap="small">
        {img}
        {info}
        {action}
      </s-stack>
    </s-box>
  );
}
