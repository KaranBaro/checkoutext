/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import { redirect, useFetcher, useLoaderData, useNavigate } from "react-router";
import prisma from "../db.server";
import { adminContext, republish } from "../services/context.server";
import { assertDiscountsAllowed, errorResult } from "../services/entitlements.server";
import { findDiscountByCode, saveShopifyDiscount } from "../services/discounts.server";
import { parseJson, toNumberOrNull } from "../services/admin.server";
import CatalogPicker from "../components/CatalogPicker";
import { Checkbox, DateField, NumberField, Segmented, Select, TextArea, TextField } from "../components/fields";
import { ResultBanner, UpgradeBanner, usePlan } from "../components/ui";
import { cheapestPlanWhere } from "../lib/plans";

const EMPTY = {
  kind: "order",
  method: "code",
  title: "",
  code: "",
  valueType: "percentage",
  value: "",
  itemType: "products",
  items: [],
  minimumType: "none",
  minimumValue: "",
  buyQuantity: "1",
  buyItemType: "products",
  buyItems: [],
  getQuantity: "1",
  getPercent: "100",
  getItemType: "products",
  getItems: [],
  usesPerOrder: "",
  startsAt: "",
  endsAt: "",
  usageLimit: "",
  oncePerCustomer: false,
  combineProduct: true,
  combineOrder: false,
  combineShipping: true,
  showOn: "checkout",
  promoText: "",
};

export const loader = async ({ request, params }) => {
  const { shop } = await adminContext(request);
  const url = new URL(request.url);
  if (params.id === "new") {
    const importing = url.searchParams.has("import");
    return { isNew: true, offer: { ...EMPTY, kind: importing ? "imported" : "order" } };
  }
  const row = await prisma.offer.findFirst({ where: { id: params.id, shop } });
  if (!row) throw redirect("/app/discounts");
  return {
    isNew: false,
    offer: { ...EMPTY, ...parseJson(row.config, {}), id: row.id, kind: row.kind, method: row.method, title: row.title, code: row.code || "", showOn: row.showOn, promoText: row.promoText },
  };
};

function minSubtotalFor(form) {
  return form.minimumType === "subtotal" ? toNumberOrNull(form.minimumValue) : null;
}

export const action = async ({ request, params }) => {
  try {
    const ctx = await adminContext(request);
    assertDiscountsAllowed(ctx.plan);
    const form = await request.json();
    const showOn = ["none", "checkout", "thankyou", "both"].includes(form.showOn) ? form.showOn : "checkout";
    const promoText = String(form.promoText || "").slice(0, 200);

    // Promote an existing Shopify code without changing it.
    if (form.kind === "imported") {
      const found = await findDiscountByCode(ctx.admin, form.code);
      if (!found) return { ok: false, error: `No Shopify discount uses the code "${form.code}".` };
      const data = {
        title: form.title?.trim() || found.title,
        kind: "imported",
        method: "code",
        code: String(form.code).trim().toUpperCase(),
        discountGid: found.id,
        showOn,
        promoText,
        minSubtotal: toNumberOrNull(form.minimumValue),
        config: JSON.stringify({ minimumValue: form.minimumValue, minimumType: form.minimumValue ? "subtotal" : "none" }),
      };
      const id = await upsertOffer(ctx.shop, params.id, data);
      await republish(ctx);
      return { ok: true, message: "Code added", id };
    }

    const existing = params.id === "new" ? null : await prisma.offer.findFirst({ where: { id: params.id, shop: ctx.shop } });
    if (params.id !== "new" && !existing) return { ok: false, error: "This discount no longer exists." };
    if (existing && (existing.kind !== form.kind || existing.method !== form.method)) {
      return { ok: false, error: "The type of an existing discount can't change. Create a new one instead." };
    }

    const gid = await saveShopifyDiscount(ctx.admin, form, existing?.discountGid, parseJson(existing?.config, {}));
    const config = { ...form };
    delete config.id;

    const id = await upsertOffer(ctx.shop, params.id, {
      title: String(form.title).trim(),
      kind: form.kind,
      method: form.method,
      code: form.method === "code" ? String(form.code).trim().toUpperCase() : null,
      discountGid: gid,
      showOn,
      promoText,
      minSubtotal: minSubtotalFor(form),
      config: JSON.stringify(config),
    });
    await republish(ctx);
    return { ok: true, message: "Discount saved", id };
  } catch (error) {
    return errorResult(error);
  }
};

async function upsertOffer(shop, id, data) {
  if (id === "new") {
    const created = await prisma.offer.create({ data: { ...data, shop, status: "active" } });
    return created.id;
  }
  await prisma.offer.updateMany({ where: { id, shop }, data });
  return id;
}

export default function DiscountEditor() {
  const { offer, isNew } = useLoaderData();
  return <Editor key={offer.id || offer.kind} initial={offer} isNew={isNew} />;
}

function Editor({ initial, isNew }) {
  const { plan } = usePlan();
  const fetcher = useFetcher();
  const navigate = useNavigate();
  const [form, setForm] = useState(initial);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const savedId = fetcher.data?.ok ? fetcher.data.id : null;

  useEffect(() => {
    if (isNew && savedId) navigate(`/app/discounts/${savedId}`, { replace: true });
  }, [isNew, savedId, navigate]);

  if (!plan.discounts) {
    return (
      <s-page heading="Discount">
        <UpgradeBanner feature="Discounts" planName={cheapestPlanWhere((p) => p.discounts)?.name} />
      </s-page>
    );
  }

  const importing = form.kind === "imported";
  const save = () => fetcher.submit(form, { method: "post", encType: "application/json" });
  const heading = importing ? "Promote an existing code" : isNew ? "Create discount" : form.title || "Edit discount";

  return (
    <s-page heading={heading}>
      <s-button slot="primary-action" variant="primary" onClick={save} {...(fetcher.state !== "idle" ? { loading: true } : {})}>
        Save
      </s-button>
      <s-button slot="secondary-actions" onClick={() => navigate("/app/discounts")}>
        Back to discounts
      </s-button>
      <ResultBanner result={fetcher.data} />

      {importing ? (
        <s-section heading="Discount code">
          <s-stack gap="base">
            <TextField label="Code" value={form.code} onChange={set("code")} details="The code must already exist in Shopify admin > Discounts." />
            <TextField label="Title shown to customers (optional)" value={form.title} onChange={set("title")} />
            <NumberField
              label="Minimum subtotal for the &quot;spend more&quot; hint (optional)"
              value={form.minimumValue}
              onChange={set("minimumValue")}
              min={0}
              details="If the code has a minimum, enter it so customers see how much more they need to spend."
            />
          </s-stack>
        </s-section>
      ) : (
        <>
          <s-section heading="Type">
            <s-stack gap="base">
              <Segmented
                value={form.kind}
                onChange={set("kind")}
                options={[
                  { value: "order", label: "Amount off order", locked: !isNew && form.kind !== "order" },
                  { value: "products", label: "Amount off products", locked: !isNew && form.kind !== "products" },
                  { value: "shipping", label: "Free shipping", locked: !isNew && form.kind !== "shipping" },
                  { value: "bxgy", label: "Buy X get Y", locked: !isNew && form.kind !== "bxgy" },
                ]}
              />
              <Segmented
                label="Method"
                value={form.method}
                onChange={set("method")}
                options={[
                  { value: "code", label: "Discount code", locked: !isNew && form.method !== "code" },
                  { value: "automatic", label: "Automatic", locked: !isNew && form.method !== "automatic" },
                ]}
              />
              <TextField label="Title" value={form.title} onChange={set("title")} details="Shown to customers in checkout." />
              {form.method === "code" && (
                <s-stack direction="inline" gap="small" alignItems="end">
                  <s-box inlineSize="100%" maxInlineSize="360px">
                    <TextField label="Code" value={form.code} onChange={(v) => set("code")(v.toUpperCase())} />
                  </s-box>
                  <s-button onClick={() => set("code")(randomCode())}>Generate</s-button>
                </s-stack>
              )}
            </s-stack>
          </s-section>

          {form.kind !== "shipping" && form.kind !== "bxgy" && (
            <s-section heading="Value">
              <s-stack gap="base">
                <s-grid gridTemplateColumns="1fr 1fr" gap="base">
                  <Select
                    label="Discount"
                    value={form.valueType}
                    onChange={set("valueType")}
                    options={[
                      { value: "percentage", label: "Percentage" },
                      { value: "fixed", label: "Fixed amount" },
                    ]}
                  />
                  <NumberField label="Value" value={form.value} onChange={set("value")} min={0} suffix={form.valueType === "percentage" ? "%" : undefined} />
                </s-grid>
                {form.kind === "products" && (
                  <>
                    <Select
                      label="Applies to"
                      value={form.itemType}
                      onChange={(v) => setForm((f) => ({ ...f, itemType: v, items: [] }))}
                      options={[
                        { value: "products", label: "Specific products" },
                        { value: "collections", label: "Specific collections" },
                      ]}
                    />
                    <CatalogPicker type={form.itemType} items={form.items} onChange={set("items")} />
                  </>
                )}
              </s-stack>
            </s-section>
          )}

          {form.kind === "bxgy" && (
            <s-section heading="Customer buys / gets">
              <s-stack gap="base">
                <s-heading>Customer buys</s-heading>
                <NumberField label="Quantity" value={form.buyQuantity} onChange={set("buyQuantity")} min={1} />
                <Select
                  label="Of"
                  value={form.buyItemType}
                  onChange={(v) => setForm((f) => ({ ...f, buyItemType: v, buyItems: [] }))}
                  options={[
                    { value: "products", label: "Specific products" },
                    { value: "collections", label: "Specific collections" },
                  ]}
                />
                <CatalogPicker type={form.buyItemType} items={form.buyItems} onChange={set("buyItems")} />
                <s-divider />
                <s-heading>Customer gets</s-heading>
                <s-grid gridTemplateColumns="1fr 1fr" gap="base">
                  <NumberField label="Quantity" value={form.getQuantity} onChange={set("getQuantity")} min={1} />
                  <NumberField label="% off (100 = free)" value={form.getPercent} onChange={set("getPercent")} min={1} max={100} suffix="%" />
                </s-grid>
                <Select
                  label="Of"
                  value={form.getItemType}
                  onChange={(v) => setForm((f) => ({ ...f, getItemType: v, getItems: [] }))}
                  options={[
                    { value: "products", label: "Specific products" },
                    { value: "collections", label: "Specific collections" },
                  ]}
                />
                <CatalogPicker type={form.getItemType} items={form.getItems} onChange={set("getItems")} />
                <NumberField label="Max uses per order (optional)" value={form.usesPerOrder} onChange={set("usesPerOrder")} min={1} />
              </s-stack>
            </s-section>
          )}

          {form.kind !== "bxgy" && (
            <s-section heading="Minimum purchase">
              <s-grid gridTemplateColumns="1fr 1fr" gap="base">
                <Select
                  label="Requirement"
                  value={form.minimumType}
                  onChange={set("minimumType")}
                  options={[
                    { value: "none", label: "None" },
                    { value: "subtotal", label: "Minimum subtotal" },
                    { value: "quantity", label: "Minimum quantity of items" },
                  ]}
                />
                {form.minimumType !== "none" && (
                  <NumberField label={form.minimumType === "subtotal" ? "Amount" : "Items"} value={form.minimumValue} onChange={set("minimumValue")} min={0} />
                )}
              </s-grid>
            </s-section>
          )}

          <s-section heading="Limits and dates">
            <s-stack gap="base">
              {form.method === "code" && (
                <s-grid gridTemplateColumns="1fr 1fr" gap="base">
                  <NumberField label="Total uses (optional)" value={form.usageLimit} onChange={set("usageLimit")} min={1} />
                  <s-box paddingBlockStart="large">
                    <Checkbox label="One use per customer" checked={form.oncePerCustomer} onChange={set("oncePerCustomer")} />
                  </s-box>
                </s-grid>
              )}
              <s-grid gridTemplateColumns="1fr 1fr" gap="base">
                <DateField label="Starts" value={form.startsAt} onChange={set("startsAt")} details="Empty = today" />
                <DateField label="Ends (optional)" value={form.endsAt} onChange={set("endsAt")} />
              </s-grid>
              <s-text type="strong">Can combine with</s-text>
              <Checkbox label="Product discounts" checked={form.combineProduct} onChange={set("combineProduct")} />
              <Checkbox label="Order discounts" checked={form.combineOrder} onChange={set("combineOrder")} />
              {form.kind !== "shipping" && (
                <Checkbox label="Shipping discounts" checked={form.combineShipping} onChange={set("combineShipping")} />
              )}
            </s-stack>
          </s-section>
        </>
      )}

      <s-section heading="Show to customers">
        <s-stack gap="base">
          <Select
            label="Show in the Discount offers block on"
            value={form.showOn}
            onChange={set("showOn")}
            options={[
              { value: "checkout", label: "Checkout (with an Apply button for codes)" },
              { value: "thankyou", label: "Thank-you page (as a next-order code)" },
              { value: "both", label: "Both" },
              { value: "none", label: "Don't show – just create the discount" },
            ]}
          />
          <TextArea
            label="Short description (optional)"
            value={form.promoText}
            onChange={set("promoText")}
            maxLength={200}
            placeholder="e.g. Use this on your next order within 30 days"
          />
        </s-stack>
      </s-section>
    </s-page>
  );
}

function randomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "EXT";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}
