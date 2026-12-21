import { useFetcher, useLoaderData, useNavigate } from "react-router";
import prisma from "../db.server";
import { adminContext, listRowAction } from "../services/context.server";
import { assertContentAllowed, errorResult } from "../services/entitlements.server";
import { EmptyState, PLACEMENT_LABELS, ResultBanner, RowActions, StatusBadge, UpgradeBanner, usePlan } from "../components/ui";
import { cheapestPlanWhere } from "../lib/plans";

export const loader = async ({ request }) => {
  const { shop } = await adminContext(request);
  const banners = await prisma.banner.findMany({ where: { shop }, orderBy: [{ position: "asc" }, { createdAt: "asc" }] });
  return { banners };
};

export const action = async ({ request }) => {
  try {
    const ctx = await adminContext(request);
    const body = await request.json();
    if (body.intent !== "delete" && body.intent !== "toggle") assertContentAllowed(ctx.plan);
    return await listRowAction(ctx, "banner", body);
  } catch (error) {
    return errorResult(error);
  }
};

function schedule(m) {
  const fmt = (d) => new Date(d).toLocaleDateString();
  if (m.startsAt && m.endsAt) return `${fmt(m.startsAt)} – ${fmt(m.endsAt)}`;
  if (m.startsAt) return `From ${fmt(m.startsAt)}`;
  if (m.endsAt) return `Until ${fmt(m.endsAt)}`;
  return "Always";
}

export default function Banners() {
  const { banners } = useLoaderData();
  const { plan } = usePlan();
  const navigate = useNavigate();
  const fetcher = useFetcher();

  return (
    <s-page heading="Banners">
      {plan.content && (
        <s-button slot="primary-action" variant="primary" onClick={() => navigate("/app/banners/new")}>
          Create banner
        </s-button>
      )}
      {!plan.content && <UpgradeBanner feature="Image banners" planName={cheapestPlanWhere((p) => p.content)?.name} />}
      <ResultBanner result={fetcher.data} />

      {banners.length === 0 ? (
        plan.content && (
          <EmptyState
            heading="Add image banners"
            text="Promote a sale, a new collection or your loyalty program with an image and an optional link, on checkout or the Thank-you page."
            actionLabel="Create banner"
            onAction={() => navigate("/app/banners/new")}
          />
        )
      ) : (
        <s-section padding="none">
          <s-table>
            <s-table-header-row>
              <s-table-header>Image</s-table-header>
              <s-table-header listSlot="primary">Name</s-table-header>
              <s-table-header>Shows on</s-table-header>
              <s-table-header>Schedule</s-table-header>
              <s-table-header listSlot="secondary">Status</s-table-header>
              <s-table-header />
            </s-table-header-row>
            <s-table-body>
              {banners.map((m, i) => (
                <s-table-row key={m.id}>
                  <s-table-cell>
                    <s-thumbnail src={m.imageUrl} alt={m.altText} size="small" />
                  </s-table-cell>
                  <s-table-cell>
                    <s-link href={`/app/banners/${m.id}`}>{m.name}</s-link>
                  </s-table-cell>
                  <s-table-cell>{PLACEMENT_LABELS[m.placement]}</s-table-cell>
                  <s-table-cell>{schedule(m)}</s-table-cell>
                  <s-table-cell>
                    <StatusBadge status={m.status} />
                  </s-table-cell>
                  <s-table-cell>
                    <RowActions fetcher={fetcher} id={m.id} status={m.status} first={i === 0} last={i === banners.length - 1} />
                  </s-table-cell>
                </s-table-row>
              ))}
            </s-table-body>
          </s-table>
        </s-section>
      )}
    </s-page>
  );
}
