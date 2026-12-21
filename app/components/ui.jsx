/* eslint-disable react/prop-types */
import { useEffect } from "react";
import { useNavigate, useRouteLoaderData } from "react-router";

/** Plan info loaded once in routes/app.jsx. */
export function usePlan() {
  return useRouteLoaderData("routes/app")?.planInfo;
}

export function UpgradeBanner({ feature, planName }) {
  const navigate = useNavigate();
  return (
    <s-banner tone="info" heading={`${feature} is on the ${planName} plan`}>
      <s-paragraph>Upgrade to use it. Your current settings are kept.</s-paragraph>
      <s-button slot="secondary-actions" onClick={() => navigate("/app/plans")}>
        See plans
      </s-button>
    </s-banner>
  );
}

/** Shows a save result: toast on success, banner with upgrade link on failure. */
export function ResultBanner({ result }) {
  const navigate = useNavigate();
  useEffect(() => {
    if (result?.ok && result.message && typeof shopify !== "undefined") {
      shopify.toast.show(result.message);
    }
  }, [result]);

  if (!result || result.ok) return null;
  return (
    <s-banner tone="critical" heading="Not saved">
      <s-paragraph>{result.error}</s-paragraph>
      {result.upgradeTo && (
        <s-button slot="secondary-actions" onClick={() => navigate("/app/plans")}>
          Upgrade to {result.upgradeTo}
        </s-button>
      )}
    </s-banner>
  );
}

export const PLACEMENT_LABELS = {
  checkout: "Checkout",
  thankyou: "Thank-you page",
  both: "Checkout + Thank-you",
  none: "Hidden",
};

export function StatusBadge({ status }) {
  const active = status === "active";
  return <s-badge tone={active ? "success" : "neutral"}>{active ? "Active" : "Draft"}</s-badge>;
}

export function EmptyState({ heading, text, actionLabel, onAction }) {
  return (
    <s-section>
      <s-stack gap="base" alignItems="center" padding="large">
        <s-heading>{heading}</s-heading>
        <s-paragraph color="subdued">{text}</s-paragraph>
        {actionLabel && (
          <s-button variant="primary" onClick={onAction}>
            {actionLabel}
          </s-button>
        )}
      </s-stack>
    </s-section>
  );
}

/** Used by list pages: move an item up/down, activate/deactivate, delete. */
export function RowActions({ fetcher, id, status, first, last }) {
  const send = (intent) =>
    fetcher.submit({ intent, id }, { method: "post", encType: "application/json" });
  return (
    <s-stack direction="inline" gap="small-200" justifyContent="end">
      <s-button variant="tertiary" icon="arrow-up" accessibilityLabel="Move up" onClick={() => send("up")} {...(first ? { disabled: true } : {})} />
      <s-button variant="tertiary" icon="arrow-down" accessibilityLabel="Move down" onClick={() => send("down")} {...(last ? { disabled: true } : {})} />
      <s-button variant="tertiary" onClick={() => send("toggle")}>
        {status === "active" ? "Deactivate" : "Activate"}
      </s-button>
      <s-button
        variant="tertiary"
        tone="critical"
        onClick={() => {
          // eslint-disable-next-line no-alert
          if (window.confirm("Delete this? It disappears from checkout right away.")) send("delete");
        }}
      >
        Delete
      </s-button>
    </s-stack>
  );
}
