/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import { redirect, useFetcher, useLoaderData, useNavigate } from "react-router";
import prisma from "../db.server";
import { adminContext, nextPosition, republish } from "../services/context.server";
import { assertUpsellAllowed, errorResult } from "../services/entitlements.server";
import { parseJson, toNumberOrNull } from "../services/admin.server";
import { cheapestPlanWhere } from "../lib/plans";
import CatalogPicker from "../components/CatalogPicker";
import UpsellPreview from "../components/UpsellPreview";
import { Checkbox, NumberField, Segmented, Select, TextField } from "../components/fields";
import { ResultBanner, usePlan } from "../components/ui";

const EMPTY = {
  name: "",
  heading: "You may also like",
  subheading: "",
  buttonLabel: "Add",
  status: "active",
  placement: "checkout",
  layout: "grid",
  sourceType: "products",
  sourceItems: [],
  maxProducts: 2,
  triggerType: "always",
  triggerItems: [],
  minSubtotal: "",
  hideIfInCart: true,
  discountPercent: "",
  thankYouCode: "",
};

export const loader = async ({ request, params }) => {
  const { shop, plan, planInfo } = await adminContext(request);
  if (params.id === "new") {
    // Checkout-step blocks only show on Shopify Plus.
    const placement = planInfo.isPlus ? "checkout" : "thankyou";
    return { upsell: { ...EMPTY, placement, maxProducts: Math.min(4, plan.upsell.maxProducts) }, isNew: true };
  }
  const row = await prisma.upsell.findFirst({ where: { id: params.id, shop } });
  if (!row) throw redirect("/app/upsells");
  return {
    isNew: false,
    upsell: {
      ...row,
      sourceItems: parseJson(row.sourceItems, []),
      triggerItems: parseJson(row.triggerItems, []),
      minSubtotal: row.minSubtotal ?? "",
      discountPercent: row.discountPercent ?? "",
      thankYouCode: row.thankYouCode ?? "",
    },
  };
};

function clean(body) {
  const pick = (v, allowed, fallback) => (allowed.includes(v) ? v : fallback);
  const sourceType = pick(body.sourceType, ["products", "collections", "tags"], "products");
  const triggerType = pick(body.triggerType, ["always", "products", "collections", "tags"], "always");
  const items = (list) =>
    (Array.isArray(list) ? list : []).slice(0, 50).map((i) => ({
      id: String(i.id),
      title: String(i.title || i.tag || i.id).slice(0, 200),
      image: i.image || null,
      ...(i.tag ? { tag: String(i.tag) } : {}),
    }));

  return {
    name: String(body.name || "").trim().slice(0, 120),
    heading: String(body.heading || "").trim().slice(0, 120),
    subheading: String(body.subheading || "").trim().slice(0, 240),
    buttonLabel: String(body.buttonLabel || "Add").trim().slice(0, 30),
    status: body.status === "draft" ? "draft" : "active",
    placement: pick(body.placement, ["checkout", "thankyou", "both"], "checkout"),
    layout: pick(body.layout, ["grid", "slider", "scroll"], "grid"),
    sourceType,
    sourceItems: items(body.sourceItems),
    maxProducts: Math.max(1, Math.min(20, Math.round(toNumberOrNull(body.maxProducts) ?? 2))),
    triggerType,
    triggerItems: triggerType === "always" ? [] : items(body.triggerItems),
    minSubtotal: toNumberOrNull(body.minSubtotal),
    hideIfInCart: Boolean(body.hideIfInCart),
    discountPercent: toNumberOrNull(body.discountPercent),
    thankYouCode: String(body.thankYouCode || "").trim().toUpperCase() || null,
  };
}

export const action = async ({ request, params }) => {
  try {
    const ctx = await adminContext(request);
    const data = clean(await request.json());

    if (!data.name) return { ok: false, error: "Give the upsell a name." };
    if (!data.sourceItems.length) return { ok: false, error: "Choose at least one product, collection or tag to recommend." };
    if (data.triggerType !== "always" && !data.triggerItems.length) {
      return { ok: false, error: "Choose what must be in the cart, or set the condition to Always." };
    }
    if (data.discountPercent !== null && (data.discountPercent <= 0 || data.discountPercent > 100)) {
      return { ok: false, error: "Upsell discount must be between 1 and 100%." };
    }
    assertUpsellAllowed(ctx.plan, data);

    const record = {
      ...data,
      sourceItems: JSON.stringify(data.sourceItems),
      triggerItems: JSON.stringify(data.triggerItems),
    };

    let id = params.id;
    if (id === "new") {
      const created = await prisma.upsell.create({
        data: { ...record, shop: ctx.shop, position: await nextPosition("upsell", ctx.shop) },
      });
      id = created.id;
    } else {
      const { count } = await prisma.upsell.updateMany({ where: { id, shop: ctx.shop }, data: record });
      if (!count) return { ok: false, error: "This upsell no longer exists." };
    }

    await republish(ctx);
    return { ok: true, message: "Upsell saved", id };
  } catch (error) {
    return errorResult(error);
  }
};

export default function UpsellEditor() {
  const { upsell, isNew } = useLoaderData();
  // key resets the form when moving between records.
  return <Editor key={upsell.id || "new"} initial={upsell} isNew={isNew} />;
}

function Editor({ initial, isNew }) {
  const fetcher = useFetcher();
  const navigate = useNavigate();
  const plan = usePlan().plan;
  const [form, setForm] = useState(initial);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const saving = fetcher.state !== "idle";
  const savedId = fetcher.data?.ok ? fetcher.data.id : null;

  useEffect(() => {
    // Move to the saved record's URL so a second save updates it.
    if (isNew && savedId) navigate(`/app/upsells/${savedId}`, { replace: true });
  }, [isNew, savedId, navigate]);

  const save = () => fetcher.submit(form, { method: "post", encType: "application/json" });

  const placementOptions = [
    { value: "checkout", label: "Checkout" },
    { value: "thankyou", label: "Thank-you page" },
    { value: "both", label: "Both" },
  ].map((o) => ({
    ...o,
    locked:
      o.value === "both"
        ? !(plan.upsell.placements.length > 1 && !plan.upsell.onePageOnly)
        : !plan.upsell.placements.includes(o.value),
  }));

  const sourceOptions = [
    { value: "products", label: "Selected products" },
    { value: "collections", label: "Collection" },
    { value: "tags", label: "Product tags" },
  ].map((o) => ({ ...o, locked: !plan.upsell.sources.includes(o.value) }));

  const sourceUpgrade = cheapestPlanWhere((p) => p.upsell.sources.includes("collections"));
  const conditionsUpgrade = cheapestPlanWhere((p) => p.upsell.conditions);
  const discountUpgrade = cheapestPlanWhere((p) => p.discounts);

  return (
    <s-page heading={isNew ? "Create upsell" : form.name || "Edit upsell"}>
      <s-button slot="primary-action" variant="primary" onClick={save} {...(saving ? { loading: true } : {})}>
        Save
      </s-button>
      <s-button slot="secondary-actions" onClick={() => navigate("/app/upsells")}>
        Back to upsells
      </s-button>

      <ResultBanner result={fetcher.data} />

      <s-section heading="Basics">
        <s-stack gap="base">
          <TextField label="Name (only you see this)" value={form.name} onChange={set("name")} placeholder="e.g. Tea add-ons" />
          <s-grid gridTemplateColumns="1fr 1fr" gap="base">
            <TextField label="Heading" value={form.heading} onChange={set("heading")} maxLength={120} />
            <TextField label="Button text" value={form.buttonLabel} onChange={set("buttonLabel")} maxLength={30} />
          </s-grid>
          <TextField label="Subheading (optional)" value={form.subheading} onChange={set("subheading")} maxLength={240} />
          <Select
            label="Status"
            value={form.status}
            onChange={set("status")}
            options={[
              { value: "active", label: "Active – shows to customers" },
              { value: "draft", label: "Draft – hidden" },
            ]}
          />
        </s-stack>
      </s-section>

      <s-section heading="Where and how it shows">
        <s-stack gap="base">
          <Segmented label="Page" value={form.placement} onChange={set("placement")} options={placementOptions} />
          {form.placement !== "checkout" && (
            <s-paragraph color="subdued">
              On the Thank-you page the order is already placed, so the button opens a new checkout with the
              product added{form.thankYouCode ? ` and code ${form.thankYouCode} applied` : ""}.
            </s-paragraph>
          )}
          <Segmented
            label="Layout"
            value={form.layout}
            onChange={set("layout")}
            options={[
              { value: "grid", label: "Grid" },
              { value: "slider", label: "Slider" },
              { value: "scroll", label: "Horizontal scroll" },
            ]}
          />
          <NumberField
            label="Products to show"
            value={form.maxProducts}
            onChange={(v) => set("maxProducts")(v)}
            min={1}
            max={plan.upsell.maxProducts}
            details={`Your plan shows up to ${plan.upsell.maxProducts} per offer.`}
          />
        </s-stack>
      </s-section>

      <s-section heading="Products to recommend">
        <s-stack gap="base">
          <Segmented
            value={form.sourceType}
            onChange={(v) => setForm((f) => ({ ...f, sourceType: v, sourceItems: [] }))}
            options={sourceOptions}
          />
          {sourceOptions.some((o) => o.locked) && sourceUpgrade && (
            <s-text color="subdued">Collections and tags are on the {sourceUpgrade.name} plan.</s-text>
          )}
          <CatalogPicker type={form.sourceType} items={form.sourceItems} onChange={set("sourceItems")} />
          <s-paragraph color="subdued">
            {form.sourceType === "products"
              ? "Products show in the order you add them. Out-of-stock products are skipped."
              : "The first available products from your selection are shown, using each product's first in-stock variant."}
          </s-paragraph>
          <Checkbox
            label="Don't recommend products that are already in the cart"
            checked={form.hideIfInCart}
            onChange={set("hideIfInCart")}
          />
        </s-stack>
      </s-section>

      <s-section heading="When to show">
        {!plan.upsell.conditions ? (
          <s-paragraph color="subdued">
            Shows on every order. Showing it only for certain products, collections, tags or cart totals is on
            the {conditionsUpgrade?.name} plan.
          </s-paragraph>
        ) : (
          <s-stack gap="base">
            <Select
              label="Show when the cart contains"
              value={form.triggerType}
              onChange={(v) => setForm((f) => ({ ...f, triggerType: v, triggerItems: [] }))}
              options={[
                { value: "always", label: "Anything (always show)" },
                { value: "products", label: "Any of these products" },
                { value: "collections", label: "A product from these collections" },
                { value: "tags", label: "A product with these tags" },
              ]}
            />
            {form.triggerType !== "always" && (
              <CatalogPicker type={form.triggerType} items={form.triggerItems} onChange={set("triggerItems")} />
            )}
            <NumberField
              label="Minimum cart subtotal (optional)"
              value={form.minSubtotal}
              onChange={set("minSubtotal")}
              min={0}
              step={1}
              details="In your store currency. Leave empty for no minimum."
            />
          </s-stack>
        )}
      </s-section>

      <s-section heading="Offer discount">
        {!plan.discounts ? (
          <s-paragraph color="subdued">
            Give an extra discount on the upsell item, or add a code to Thank-you page offers, on the{" "}
            {discountUpgrade?.name} plan.
          </s-paragraph>
        ) : (
          <s-stack gap="base">
            <NumberField
              label="Extra % off the upsell item (checkout)"
              value={form.discountPercent}
              onChange={set("discountPercent")}
              min={1}
              max={100}
              suffix="%"
              details="Applied automatically when the customer adds the item from this offer. Leave empty for none."
            />
            {form.placement !== "checkout" && (
              <TextField
                label="Discount code for Thank-you page offer"
                value={form.thankYouCode}
                onChange={set("thankYouCode")}
                details="Must be an existing, active Shopify discount code. It's added to the Buy now link."
              />
            )}
          </s-stack>
        )}
      </s-section>

      <s-section slot="aside" heading="Preview">
        <UpsellPreview form={form} maxProducts={plan.upsell.maxProducts} />
      </s-section>

      {!isNew && (
        <s-section slot="aside" heading="Offer ID">
          <s-stack gap="small">
            <s-text>{initial.id}</s-text>
            <s-paragraph color="subdued">
              Paste into a block&apos;s Offer ID setting to show only this offer there.
            </s-paragraph>
          </s-stack>
        </s-section>
      )}
    </s-page>
  );
}
