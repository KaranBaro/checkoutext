/* eslint-disable react/prop-types */
import { useState } from "react";
import { useFetcher, useLoaderData, useNavigate } from "react-router";
import prisma from "../db.server";
import { adminContext, republish } from "../services/context.server";
import { assertDiscountsAllowed, errorResult } from "../services/entitlements.server";
import { deleteShopifyDiscount, fetchDiscountStatuses, setShopifyDiscountActive } from "../services/discounts.server";
import { adminUrl, parseJson, toNumberOrNull } from "../services/admin.server";
import { Checkbox, NumberField, TextField } from "../components/fields";
import { EmptyState, PLACEMENT_LABELS, ResultBanner, UpgradeBanner, usePlan } from "../components/ui";
import { cheapestPlanWhere } from "../lib/plans";

const KIND_LABELS = {
  order: "Amount off order",
  products: "Amount off products",
  shipping: "Free shipping",
  bxgy: "Buy X get Y",
  imported: "Existing Shopify code",
};

export const loader = async ({ request }) => {
  const { admin, shop } = await adminContext(request);
  const [offers, shopRow] = await Promise.all([
    prisma.offer.findMany({ where: { shop }, orderBy: { createdAt: "asc" } }),
    prisma.shop.findUnique({ where: { shop } }),
  ]);

  let statuses = {};
  try {
    statuses = await fetchDiscountStatuses(admin, offers.map((o) => o.discountGid).filter(Boolean));
  } catch (error) {
    console.error("[discounts] status lookup failed", error.message);
  }

  return {
    offers: offers.map((o) => ({ ...o, live: statuses[o.discountGid] || null })),
    smart: { tiersEnabled: false, tiers: [], tierMessage: "Spend more, save more", ...parseJson(shopRow?.smartDiscount, {}) },
    discountsAdminUrl: adminUrl(shop, "/discounts"),
  };
};

export const action = async ({ request }) => {
  try {
    const ctx = await adminContext(request);
    assertDiscountsAllowed(ctx.plan);
    const body = await request.json();

    if (body.intent === "saveTiers") {
      const tiers = (body.tiers || [])
        .map((t) => ({ minSubtotal: toNumberOrNull(t.minSubtotal), percent: toNumberOrNull(t.percent) }))
        .filter((t) => t.minSubtotal > 0 && t.percent > 0 && t.percent <= 100)
        .sort((a, b) => a.minSubtotal - b.minSubtotal)
        .slice(0, 5);
      if (body.tiersEnabled && !tiers.length) {
        return { ok: false, error: "Add at least one tier with a minimum subtotal and a % off." };
      }
      await prisma.shop.update({
        where: { shop: ctx.shop },
        data: {
          smartDiscount: JSON.stringify({
            tiersEnabled: Boolean(body.tiersEnabled),
            tiers,
            tierMessage: String(body.tierMessage || "Spend more, save more").slice(0, 80),
          }),
        },
      });
      await republish(ctx);
      return { ok: true, message: "Tiers saved" };
    }

    const offer = await prisma.offer.findFirst({ where: { id: body.id, shop: ctx.shop } });
    if (!offer) return { ok: false, error: "Not found." };

    if (body.intent === "toggle") {
      const active = offer.status !== "active";
      if (offer.discountGid && offer.kind !== "imported") {
        await setShopifyDiscountActive(ctx.admin, offer.method, offer.discountGid, active);
      }
      await prisma.offer.update({ where: { id: offer.id }, data: { status: active ? "active" : "draft" } });
      await republish(ctx);
      return { ok: true, message: active ? "Discount activated" : "Discount deactivated" };
    }

    if (body.intent === "delete") {
      if (offer.discountGid && offer.kind !== "imported") {
        await deleteShopifyDiscount(ctx.admin, offer.method, offer.discountGid);
      }
      await prisma.offer.delete({ where: { id: offer.id } });
      await republish(ctx);
      return { ok: true, message: "Discount deleted" };
    }

    return { ok: false, error: "Unknown action" };
  } catch (error) {
    return errorResult(error);
  }
};

export default function Discounts() {
  const { offers, smart, discountsAdminUrl } = useLoaderData();
  const { plan } = usePlan();
  const navigate = useNavigate();
  const fetcher = useFetcher();

  if (!plan.discounts) {
    return (
      <s-page heading="Discounts">
        <UpgradeBanner feature="Discounts" planName={cheapestPlanWhere((p) => p.discounts)?.name} />
      </s-page>
    );
  }

  const send = (intent, id) => fetcher.submit({ intent, id }, { method: "post", encType: "application/json" });

  return (
    <s-page heading="Discounts">
      <s-button slot="primary-action" variant="primary" onClick={() => navigate("/app/discounts/new")}>
        Create discount
      </s-button>
      <s-button slot="secondary-actions" onClick={() => navigate("/app/discounts/new?import=1")}>
        Promote an existing code
      </s-button>
      <s-button slot="secondary-actions" href={discountsAdminUrl} target="_top">
        Open Shopify discounts
      </s-button>

      <ResultBanner result={fetcher.data} />

      {offers.length === 0 ? (
        <EmptyState
          heading="Create discounts that customers see at checkout"
          text="Amount off, free shipping and buy X get Y discounts are created in Shopify and can be shown at checkout with an Apply button, or on the Thank-you page as a next-order code."
          actionLabel="Create discount"
          onAction={() => navigate("/app/discounts/new")}
        />
      ) : (
        <s-section padding="none">
          <s-table>
            <s-table-header-row>
              <s-table-header listSlot="primary">Title</s-table-header>
              <s-table-header>Type</s-table-header>
              <s-table-header>Code</s-table-header>
              <s-table-header>Shown on</s-table-header>
              <s-table-header listSlot="secondary">Status</s-table-header>
              <s-table-header />
            </s-table-header-row>
            <s-table-body>
              {offers.map((o) => (
                <s-table-row key={o.id}>
                  <s-table-cell>
                    <s-link href={`/app/discounts/${o.id}`}>{o.title}</s-link>
                  </s-table-cell>
                  <s-table-cell>{KIND_LABELS[o.kind]}</s-table-cell>
                  <s-table-cell>{o.method === "code" ? o.code : "Automatic"}</s-table-cell>
                  <s-table-cell>{PLACEMENT_LABELS[o.showOn]}</s-table-cell>
                  <s-table-cell>
                    <s-badge tone={o.status === "active" ? "success" : "neutral"}>
                      {o.live?.status ? o.live.status.toLowerCase() : o.status}
                    </s-badge>
                  </s-table-cell>
                  <s-table-cell>
                    <s-stack direction="inline" gap="small-200" justifyContent="end">
                      <s-button variant="tertiary" onClick={() => send("toggle", o.id)}>
                        {o.status === "active" ? "Deactivate" : "Activate"}
                      </s-button>
                      <s-button
                        variant="tertiary"
                        tone="critical"
                        onClick={() => {
                          const what = o.kind === "imported" ? "Stop promoting this code?" : "Delete this discount from Shopify too?";
                          // eslint-disable-next-line no-alert
                          if (window.confirm(what)) send("delete", o.id);
                        }}
                      >
                        Delete
                      </s-button>
                    </s-stack>
                  </s-table-cell>
                </s-table-row>
              ))}
            </s-table-body>
          </s-table>
        </s-section>
      )}

      <TierEditor initial={smart} fetcher={fetcher} />

      <s-section slot="aside" heading="Upsell discounts">
        <s-paragraph>
          To give extra % off an item when it&apos;s added from an upsell, set &quot;Extra % off&quot; on that
          upsell.
        </s-paragraph>
        <s-button onClick={() => navigate("/app/upsells")}>Go to upsells</s-button>
      </s-section>
    </s-page>
  );
}

function TierEditor({ initial, fetcher }) {
  const [enabled, setEnabled] = useState(initial.tiersEnabled);
  const [message, setMessage] = useState(initial.tierMessage);
  const [tiers, setTiers] = useState(initial.tiers.length ? initial.tiers : [{ minSubtotal: "", percent: "" }]);
  const update = (i, key) => (v) => setTiers((list) => list.map((t, j) => (i === j ? { ...t, [key]: v } : t)));

  return (
    <s-section heading="Spend more, save more">
      <s-stack gap="base">
        <s-paragraph color="subdued">
          An automatic order discount that grows with the cart, for example 5% off over 1,000 and 10% off over
          2,000. Customers see how much more to spend in the Discount offers block.
        </s-paragraph>
        <Checkbox label="Turn on tiered discount" checked={enabled} onChange={setEnabled} />
        {enabled && (
          <>
            <TextField label="Discount name shown at checkout" value={message} onChange={setMessage} maxLength={80} />
            {tiers.map((t, i) => (
              <s-grid key={i} gridTemplateColumns="1fr 1fr auto" gap="base" alignItems="end">
                <NumberField label="Cart subtotal at least" value={t.minSubtotal} onChange={update(i, "minSubtotal")} min={0} />
                <NumberField label="% off order" value={t.percent} onChange={update(i, "percent")} min={1} max={100} suffix="%" />
                <s-button
                  variant="tertiary"
                  icon="delete"
                  accessibilityLabel="Remove tier"
                  onClick={() => setTiers((list) => list.filter((_, j) => j !== i))}
                />
              </s-grid>
            ))}
            {tiers.length < 5 && (
              <s-button onClick={() => setTiers((list) => [...list, { minSubtotal: "", percent: "" }])}>Add tier</s-button>
            )}
          </>
        )}
        <s-stack direction="inline">
          <s-button
            variant="primary"
            onClick={() =>
              fetcher.submit(
                { intent: "saveTiers", tiersEnabled: enabled, tiers, tierMessage: message },
                { method: "post", encType: "application/json" },
              )
            }
          >
            Save tiers
          </s-button>
        </s-stack>
      </s-stack>
    </s-section>
  );
}
