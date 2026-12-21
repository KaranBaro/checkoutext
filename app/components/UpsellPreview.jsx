/* eslint-disable react/prop-types */
/** Rough admin-side preview of how an upsell block will look in checkout. */
import { useState } from "react";

function Card({ item, buttonLabel, width }) {
  return (
    <s-box border="base" borderRadius="base" padding="small" inlineSize={width}>
      <s-grid gridTemplateColumns="48px 1fr auto" gap="small" alignItems="center">
        <s-thumbnail src={item.image || undefined} alt={item.title} size="small" />
        <s-stack gap="none">
          <s-text>{item.title}</s-text>
          <s-text color="subdued">Price</s-text>
        </s-stack>
        <s-button variant="primary">{buttonLabel || "Add"}</s-button>
      </s-grid>
    </s-box>
  );
}

export default function UpsellPreview({ form, maxProducts }) {
  const [index, setIndex] = useState(0);
  const sample =
    form.sourceType === "products" && form.sourceItems.length
      ? form.sourceItems
      : [1, 2, 3, 4].map((n) => ({ id: String(n), title: `Product ${n}`, image: null }));
  const items = sample.slice(0, Math.max(1, Math.min(form.maxProducts || 1, maxProducts || 1)));

  let body;
  if (form.layout === "slider") {
    const i = Math.min(index, items.length - 1);
    body = (
      <s-stack gap="small">
        <Card item={items[i]} buttonLabel={form.buttonLabel} />
        <s-stack direction="inline" justifyContent="space-between" alignItems="center">
          <s-button variant="secondary" icon="chevron-left" accessibilityLabel="Previous" onClick={() => setIndex((i - 1 + items.length) % items.length)} />
          <s-text color="subdued">
            {i + 1} / {items.length}
          </s-text>
          <s-button variant="secondary" icon="chevron-right" accessibilityLabel="Next" onClick={() => setIndex((i + 1) % items.length)} />
        </s-stack>
      </s-stack>
    );
  } else if (form.layout === "scroll") {
    body = (
      <s-box overflow="auto">
        <s-stack direction="inline" gap="small">
          {items.map((item) => (
            <Card key={item.id} item={item} buttonLabel={form.buttonLabel} width="260px" />
          ))}
        </s-stack>
      </s-box>
    );
  } else {
    body = (
      <s-grid gridTemplateColumns="repeat(auto-fit, minmax(220px, 1fr))" gap="small">
        {items.map((item) => (
          <Card key={item.id} item={item} buttonLabel={form.buttonLabel} />
        ))}
      </s-grid>
    );
  }

  return (
    <s-box padding="base" background="subdued" borderRadius="base">
      <s-stack gap="small">
        <s-text type="strong">{form.heading || "You may also like"}</s-text>
        {form.subheading && <s-text color="subdued">{form.subheading}</s-text>}
        {body}
      </s-stack>
    </s-box>
  );
}
