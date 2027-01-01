import { useLoaderData, useNavigate } from "react-router";
import prisma from "../db.server";
import { adminContext } from "../services/context.server";
import { adminUrl } from "../services/admin.server";

export const loader = async ({ request }) => {
  const { shop, plan, planInfo } = await adminContext(request);
  const where = { shop, status: "active" };
  const [upsells, offers, messages, banners] = await Promise.all([
    prisma.upsell.count({ where }),
    prisma.offer.count({ where }),
    prisma.message.count({ where }),
    prisma.banner.count({ where }),
  ]);

  return {
    plan,
    isPlus: planInfo.isPlus,
    isDevStore: planInfo.isDevStore,
    trialEndsAt: planInfo.trialEndsAt,
    counts: { upsells, offers, messages, banners },
    editorUrl: adminUrl(shop, "/settings/checkout/editor"),
  };
};

export default function Home() {
  const { plan, isPlus, isDevStore, trialEndsAt, counts, editorUrl } = useLoaderData();
  const navigate = useNavigate();

  const cards = [
    { title: "Upsells", count: counts.upsells, to: "/app/upsells", text: "Product recommendations in grid, slider or scroll layout.", locked: false },
    { title: "Discounts", count: counts.offers, to: "/app/discounts", text: "Shopify discounts, spend-more tiers and offer codes.", locked: !plan.discounts },
    { title: "Messages", count: counts.messages, to: "/app/messages", text: "Notes, trust messages and announcements.", locked: !plan.content },
    { title: "Banners", count: counts.banners, to: "/app/banners", text: "Image banners with optional links.", locked: !plan.content },
  ];

  return (
    <s-page heading="Checkout EXT">
      <s-button slot="primary-action" variant="primary" onClick={() => navigate("/app/upsells/new")}>
        Create upsell
      </s-button>

      {!isPlus && !isDevStore && (
        <s-banner tone="warning" heading="Checkout blocks need Shopify Plus">
          <s-paragraph>
            Shopify only shows app blocks on the checkout steps for Shopify Plus stores.{" "}
            {plan.upsell.placements.includes("thankyou")
              ? "Your blocks on the Thank-you page work on your store."
              : `The ${plan.name} plan only includes checkout upsells, so they won't show on your store. Thank-you page upsells start on the Growth plan.`}
          </s-paragraph>
        </s-banner>
      )}

      {trialEndsAt && new Date(trialEndsAt) > new Date() && (
        <s-banner tone="info">
          Free trial of {plan.name} until {new Date(trialEndsAt).toLocaleDateString()}.
        </s-banner>
      )}

      <s-section heading="Get set up">
        <s-ordered-list>
          <s-list-item>Create an upsell, discount offer, message or banner and set it to Active.</s-list-item>
          <s-list-item>
            Open the checkout editor and add the <s-text type="strong">Checkout EXT</s-text> blocks where you
            want them, on checkout and on the Thank-you page.
          </s-list-item>
          <s-list-item>Save the editor. Changes you make in this app then show up automatically.</s-list-item>
        </s-ordered-list>
        <s-stack direction="inline" gap="small">
          <s-button href={editorUrl} target="_top">
            Open checkout editor
          </s-button>
        </s-stack>
      </s-section>

      <s-grid gridTemplateColumns="repeat(auto-fit, minmax(240px, 1fr))" gap="base">
        {cards.map((c) => (
          <s-section key={c.title}>
            <s-stack gap="small">
              <s-stack direction="inline" justifyContent="space-between" alignItems="center">
                <s-heading>{c.title}</s-heading>
                {c.locked ? <s-badge>Upgrade</s-badge> : <s-badge tone="success">{c.count} active</s-badge>}
              </s-stack>
              <s-paragraph color="subdued">{c.text}</s-paragraph>
              <s-button onClick={() => navigate(c.locked ? "/app/plans" : c.to)}>
                {c.locked ? "See plans" : `Manage ${c.title.toLowerCase()}`}
              </s-button>
            </s-stack>
          </s-section>
        ))}
      </s-grid>

      <s-section slot="aside" heading="Your plan">
        <s-stack gap="small">
          <s-text type="strong">
            {plan.name} · ${plan.price}/month
          </s-text>
          <s-paragraph color="subdued">{plan.tagline}</s-paragraph>
          <s-button onClick={() => navigate("/app/plans")}>Compare plans</s-button>
        </s-stack>
      </s-section>
    </s-page>
  );
}
