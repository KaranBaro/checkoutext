import { useFetcher, useLoaderData, useNavigate } from "react-router";
import prisma from "../db.server";
import { adminContext, listRowAction } from "../services/context.server";
import { errorResult } from "../services/entitlements.server";
import { EmptyState, PLACEMENT_LABELS, ResultBanner, RowActions, StatusBadge } from "../components/ui";

export const loader = async ({ request }) => {
  const { shop } = await adminContext(request);
  const upsells = await prisma.upsell.findMany({
    where: { shop },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
  });
  return { upsells };
};

export const action = async ({ request }) => {
  try {
    const ctx = await adminContext(request);
    return await listRowAction(ctx, "upsell", await request.json());
  } catch (error) {
    return errorResult(error);
  }
};

const LAYOUTS = { grid: "Grid", slider: "Slider", scroll: "Horizontal scroll" };
const SOURCES = { products: "Selected products", collections: "Collections", tags: "Tags" };

export default function Upsells() {
  const { upsells } = useLoaderData();
  const navigate = useNavigate();
  const fetcher = useFetcher();

  return (
    <s-page heading="Upsells">
      <s-button slot="primary-action" variant="primary" onClick={() => navigate("/app/upsells/new")}>
        Create upsell
      </s-button>
      <ResultBanner result={fetcher.data} />

      {upsells.length === 0 ? (
        <EmptyState
          heading="Recommend products at checkout"
          text="Pick products, a collection or a tag, choose a layout, and add the Checkout EXT Upsell block in the checkout editor."
          actionLabel="Create upsell"
          onAction={() => navigate("/app/upsells/new")}
        />
      ) : (
        <s-section padding="none">
          <s-table>
            <s-table-header-row>
              <s-table-header listSlot="primary">Name</s-table-header>
              <s-table-header>Shows on</s-table-header>
              <s-table-header>Products from</s-table-header>
              <s-table-header>Layout</s-table-header>
              <s-table-header listSlot="secondary">Status</s-table-header>
              <s-table-header />
            </s-table-header-row>
            <s-table-body>
              {upsells.map((u, i) => (
                <s-table-row key={u.id}>
                  <s-table-cell>
                    <s-link href={`/app/upsells/${u.id}`}>{u.name}</s-link>
                  </s-table-cell>
                  <s-table-cell>{PLACEMENT_LABELS[u.placement]}</s-table-cell>
                  <s-table-cell>{SOURCES[u.sourceType]}</s-table-cell>
                  <s-table-cell>{LAYOUTS[u.layout]}</s-table-cell>
                  <s-table-cell>
                    <StatusBadge status={u.status} />
                  </s-table-cell>
                  <s-table-cell>
                    <RowActions fetcher={fetcher} id={u.id} status={u.status} first={i === 0} last={i === upsells.length - 1} />
                  </s-table-cell>
                </s-table-row>
              ))}
            </s-table-body>
          </s-table>
        </s-section>
      )}

      <s-section slot="aside" heading="Tip">
        <s-paragraph>
          To show one offer in a specific spot, copy its ID from the editor into the block&apos;s
          &quot;Offer ID&quot; setting in the checkout editor. Leave the setting empty to show every active offer
          that matches the cart.
        </s-paragraph>
      </s-section>
    </s-page>
  );
}
