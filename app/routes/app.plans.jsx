import { useFetcher, useLoaderData } from "react-router";
import { adminContext, republish } from "../services/context.server";
import { pricingPageUrl } from "../services/billing.server";
import { PLANS, PLAN_ORDER, FEATURE_LIST, planIncludes } from "../lib/plans";

export const loader = async ({ request }) => {
  const url = new URL(request.url);
  // Shopify sends merchants back here after choosing a plan; re-check it.
  const force = url.searchParams.has("plan_handle") || url.searchParams.has("refresh");
  const ctx = await adminContext(request, { force });
  const { shop, planInfo } = ctx;
  if (force && planInfo.handle !== "none") await republish(ctx);
  return {
    current: planInfo.handle,
    trialEndsAt: planInfo.trialEndsAt,
    pricingUrl: pricingPageUrl(shop),
  };
};

export const action = async ({ request }) => {
  const ctx = await adminContext(request, { force: true });
  // Unlock or remove features at checkout to match the plan right away.
  await republish(ctx);
  return { ok: true, current: ctx.planInfo.handle };
};

function cell(feature, handle) {
  if (feature.values) return feature.values[handle];
  return planIncludes(handle, feature.minPlan) ? "✓" : "—";
}

export default function Plans() {
  const { current, pricingUrl } = useLoaderData();
  const fetcher = useFetcher();
  const active = fetcher.data?.current ?? current;

  return (
    <s-page heading="Plans">
      {active === "none" && (
        <s-banner tone="info" heading="Choose a plan to get started">
          <s-paragraph>Every plan starts with a 7-day free trial. You can change or cancel anytime.</s-paragraph>
        </s-banner>
      )}

      <s-grid gridTemplateColumns="repeat(auto-fit, minmax(200px, 1fr))" gap="base">
        {PLAN_ORDER.map((handle) => {
          const plan = PLANS[handle];
          const isCurrent = handle === active;
          return (
            <s-section key={handle}>
              <s-stack gap="small">
                <s-stack direction="inline" justifyContent="space-between" alignItems="center">
                  <s-heading>{plan.name}</s-heading>
                  {isCurrent && <s-badge tone="success">Current</s-badge>}
                </s-stack>
                <s-text type="strong">${plan.price} / month</s-text>
                <s-paragraph color="subdued">{plan.tagline}</s-paragraph>
                <s-button
                  variant={isCurrent ? "secondary" : "primary"}
                  href={pricingUrl}
                  target="_top"
                >
                  {isCurrent ? "Manage plan" : active === "none" ? "Start free trial" : "Switch to " + plan.name}
                </s-button>
              </s-stack>
            </s-section>
          );
        })}
      </s-grid>

      <s-section heading="Compare features">
        <s-table>
          <s-table-header-row>
            <s-table-header listSlot="primary">Feature</s-table-header>
            {PLAN_ORDER.map((h) => (
              <s-table-header key={h}>{PLANS[h].name}</s-table-header>
            ))}
          </s-table-header-row>
          <s-table-body>
            {FEATURE_LIST.map((f) => (
              <s-table-row key={f.label}>
                <s-table-cell>{f.label}</s-table-cell>
                {PLAN_ORDER.map((h) => (
                  <s-table-cell key={h}>{cell(f, h)}</s-table-cell>
                ))}
              </s-table-row>
            ))}
          </s-table-body>
        </s-table>
      </s-section>

      <s-section>
        <s-stack direction="inline" gap="small" alignItems="center">
          <s-paragraph color="subdued">Changed your plan just now?</s-paragraph>
          <s-button
            variant="tertiary"
            onClick={() => fetcher.submit({ intent: "refresh" }, { method: "post", encType: "application/json" })}
            {...(fetcher.state !== "idle" ? { loading: true } : {})}
          >
            Refresh plan
          </s-button>
        </s-stack>
      </s-section>
    </s-page>
  );
}
