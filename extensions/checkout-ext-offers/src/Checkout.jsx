/* eslint-disable react/prop-types */
import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useState } from "preact/hooks";
import { canCompareMinimums, currentPage, money, readConfig, storefrontBase, subtotal } from "../../../shared/checkout.js";

export default async () => {
  render(<OffersBlock />, document.body);
};

function OffersBlock() {
  const config = readConfig();
  const page = currentPage();
  const cartSubtotal = subtotal();
  const offers = config.offers.filter((o) => o.pages.includes(page));
  // Shopify still applies tiers and codes in other currencies; only the "spend X more" hints are hidden.
  const comparable = canCompareMinimums(config);
  const tiers = page === "checkout" && comparable ? config.tiers || [] : [];

  if (!offers.length && !tiers.length) return null;

  return (
    <s-stack gap="base">
      {tiers.length > 0 && <TierProgress tiers={tiers} label={config.tierMessage} cartSubtotal={cartSubtotal} />}
      {offers.map((offer) =>
        page === "checkout" ? (
          <CheckoutOffer key={offer.id} offer={offer} cartSubtotal={cartSubtotal} comparable={comparable} />
        ) : (
          <NextOrderOffer key={offer.id} offer={offer} />
        ),
      )}
    </s-stack>
  );
}

/** "Spend 300 more to get 10% off" / "You're getting 10% off". */
function TierProgress({ tiers, label, cartSubtotal }) {
  const reached = [...tiers].reverse().find((t) => cartSubtotal >= t.minSubtotal);
  const next = tiers.find((t) => cartSubtotal < t.minSubtotal);

  if (!reached && !next) return null;

  return (
    <s-banner tone={reached ? "success" : "info"} heading={label}>
      <s-stack gap="small-200">
        {reached && <s-text>You&apos;re getting {reached.percent}% off this order.</s-text>}
        {next && (
          <s-text>
            Spend {money(next.minSubtotal - cartSubtotal)} more to get {next.percent}% off.
          </s-text>
        )}
      </s-stack>
    </s-banner>
  );
}

function CheckoutOffer({ offer, cartSubtotal, comparable }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const applied = (shopify.discountCodes?.value || []).some(
    (d) => d.code?.toUpperCase() === String(offer.code || "").toUpperCase(),
  );
  const canUpdate = shopify.instructions?.value?.discounts?.canUpdateDiscountCodes !== false;
  const shortBy = comparable && offer.minSubtotal ? Number(offer.minSubtotal) - cartSubtotal : 0;

  const toggle = async () => {
    setBusy(true);
    setError("");
    const result = await shopify.applyDiscountCodeChange({
      type: applied ? "removeDiscountCode" : "addDiscountCode",
      code: offer.code,
    });
    setBusy(false);
    if (result?.type === "error") {
      setError(shortBy > 0 ? `Add ${money(shortBy)} more to use this code.` : "This code can't be used on this order.");
    }
  };

  return (
    <s-box border="base" borderRadius="base" padding="base">
      <s-stack gap="small">
        <s-grid gridTemplateColumns="1fr auto" gap="base" alignItems="center">
          <s-stack gap="small-300">
            <s-text type="strong">{offer.title}</s-text>
            {offer.text && <s-text color="subdued">{offer.text}</s-text>}
            {offer.code && <s-text>Code: {offer.code}</s-text>}
          </s-stack>
          {offer.code && canUpdate && (
            <s-button variant={applied ? "secondary" : "primary"} onClick={toggle} loading={busy}>
              {applied ? "Remove" : "Apply"}
            </s-button>
          )}
          {!offer.code && <s-badge tone="neutral">Applied automatically</s-badge>}
        </s-grid>
        {!applied && shortBy > 0 && <s-text color="subdued">Add {money(shortBy)} more to unlock this offer.</s-text>}
        {error && <s-text tone="critical">{error}</s-text>}
      </s-stack>
    </s-box>
  );
}

function NextOrderOffer({ offer }) {
  const shopUrl = storefrontBase();
  const href = offer.code && shopUrl ? `${shopUrl}/discount/${encodeURIComponent(offer.code)}` : shopUrl;
  return (
    <s-box border="base" borderRadius="base" padding="base">
      <s-stack gap="small">
        <s-text type="strong">{offer.title}</s-text>
        {offer.text && <s-text color="subdued">{offer.text}</s-text>}
        {offer.code && (
          <s-text>
            Use code <s-text type="strong">{offer.code}</s-text> on your next order.
          </s-text>
        )}
        {href && (
          <s-button variant="secondary" href={href} target="_blank">
            Shop again
          </s-button>
        )}
      </s-stack>
    </s-box>
  );
}
