/* eslint-disable react/prop-types */
/**
 * Search-and-pick for products, collections or tags.
 * - Type to search (calls /api/search, which queries the Admin API)
 * - "Browse" opens Shopify's own resource picker for products/collections
 * Selected items are stored as [{ id, title, image }] ({ id, tag, title } for tags).
 */
import { useEffect, useState } from "react";
import { SearchField, flags } from "./fields";

const LABELS = {
  products: { one: "product", many: "products", picker: "product" },
  collections: { one: "collection", many: "collections", picker: "collection" },
  tags: { one: "tag", many: "tags", picker: null },
};

export default function CatalogPicker({ type, items, onChange, limit = 50, heading }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const words = LABELS[type] || LABELS.products;
  const selectedIds = new Set(items.map((i) => i.id));
  const full = items.length >= limit;

  useEffect(() => {
    setResults([]);
    setQuery("");
  }, [type]);

  useEffect(() => {
    if (!query.trim() && type !== "tags") {
      setResults([]);
      return undefined;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`/api/search?type=${type}&q=${encodeURIComponent(query)}`);
        const body = await res.json();
        if (!cancelled) {
          if (!res.ok) throw new Error(body.error || "Search failed");
          setResults(body.results || []);
        }
      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, type]);

  const add = (item) => {
    if (selectedIds.has(item.id) || full) return;
    onChange([...items, item]);
  };
  const remove = (id) => onChange(items.filter((i) => i.id !== id));

  const browse = async () => {
    if (!words.picker || typeof shopify === "undefined") return;
    const picked = await shopify.resourcePicker({
      type: words.picker,
      multiple: Math.max(1, limit),
      action: "select",
      filter: words.picker === "product" ? { variants: false, draft: false, archived: false } : undefined,
      selectionIds: items.map((i) => ({ id: i.id })),
    });
    if (!picked) return;
    onChange(
      picked.slice(0, limit).map((r) => ({
        id: r.id,
        title: r.title,
        image: r.images?.[0]?.originalSrc || r.image?.originalSrc || null,
      })),
    );
  };

  return (
    <s-stack gap="base">
      {heading && <s-heading>{heading}</s-heading>}

      <s-stack direction="inline" gap="small" alignItems="end">
        <s-box inlineSize="100%" maxInlineSize="520px">
          <SearchField
            label={`Search ${words.many}`}
            placeholder={`Search ${words.many}${type === "products" ? " by title or SKU" : ""}`}
            value={query}
            onChange={setQuery}
          />
        </s-box>
        {words.picker && (
          <s-button onClick={browse} {...flags({ disabled: full })}>
            Browse
          </s-button>
        )}
      </s-stack>

      {error && <s-banner tone="critical">{error}</s-banner>}
      {loading && <s-spinner accessibilityLabel="Searching" size="base" />}

      {results.length > 0 && (
        <s-box border="base" borderRadius="base" maxBlockSize="260px" overflow="auto">
          <s-stack gap="none">
            {results.map((r) => {
              const added = selectedIds.has(r.id);
              return (
                <s-box key={r.id} padding="small-200" borderWidth="none none base none" borderColor="base">
                  <s-grid gridTemplateColumns="auto 1fr auto" gap="small" alignItems="center">
                    <Thumb src={r.image} alt={r.title} isTag={type === "tags"} />
                    <s-stack gap="none">
                      <s-text>{r.title}</s-text>
                      {r.meta && <s-text color="subdued">{r.meta}</s-text>}
                    </s-stack>
                    <s-button
                      variant={added ? "tertiary" : "secondary"}
                      onClick={() => (added ? remove(r.id) : add(r))}
                      {...flags({ disabled: !added && full })}
                    >
                      {added ? "Remove" : "Add"}
                    </s-button>
                  </s-grid>
                </s-box>
              );
            })}
          </s-stack>
        </s-box>
      )}

      {items.length === 0 ? (
        <s-text color="subdued">No {words.many} selected yet.</s-text>
      ) : (
        <s-stack gap="small-200">
          <s-text type="strong">
            Selected {items.length === 1 ? words.one : words.many} ({items.length}
            {limit < 50 ? ` of ${limit}` : ""})
          </s-text>
          {type === "tags" ? (
            <s-stack direction="inline" gap="small-200">
              {items.map((i) => (
                <s-stack key={i.id} direction="inline" gap="none" alignItems="center">
                  <s-badge>{i.title}</s-badge>
                  <s-button
                    variant="tertiary"
                    icon="x"
                    accessibilityLabel={`Remove tag ${i.title}`}
                    onClick={() => remove(i.id)}
                  />
                </s-stack>
              ))}
            </s-stack>
          ) : (
            items.map((i) => (
              <s-grid key={i.id} gridTemplateColumns="auto 1fr auto" gap="small" alignItems="center">
                <Thumb src={i.image} alt={i.title} />
                <s-text>{i.title}</s-text>
                <s-button variant="tertiary" icon="x" accessibilityLabel={`Remove ${i.title}`} onClick={() => remove(i.id)} />
              </s-grid>
            ))
          )}
        </s-stack>
      )}
    </s-stack>
  );
}

function Thumb({ src, alt, isTag }) {
  if (isTag) return <s-icon type="hashtag" />;
  return <s-thumbnail src={src || undefined} alt={alt || ""} size="small-200" />;
}
