import prisma from "../db.server";
import { authenticate } from "../shopify.server";
import { getShopPlan } from "./billing.server";
import { publish } from "./publish.server";

/** Authenticates the admin request and loads the shop's plan. */
export async function adminContext(request, options) {
  const ctx = await authenticate.admin(request);
  const planInfo = await getShopPlan(ctx.admin, ctx.session.shop, options);
  return { ...ctx, shop: ctx.session.shop, planInfo, plan: planInfo.plan };
}

export async function republish(ctx) {
  return publish(ctx.admin, ctx.shop, ctx.plan);
}

const MODELS = { upsell: prisma.upsell, message: prisma.message, banner: prisma.banner };

/**
 * Shared handler for list-page row actions: up | down | toggle | delete.
 * Always scoped to the current shop so one store can't touch another's rows.
 */
export async function listRowAction(ctx, modelName, body) {
  const model = MODELS[modelName];
  const { intent, id } = body;
  const row = await model.findFirst({ where: { id, shop: ctx.shop } });
  if (!row) return { ok: false, error: "Not found. It may have been deleted already." };

  if (intent === "delete") {
    await model.delete({ where: { id } });
  } else if (intent === "toggle") {
    await model.update({ where: { id }, data: { status: row.status === "active" ? "draft" : "active" } });
  } else if (intent === "up" || intent === "down") {
    const rows = await model.findMany({ where: { shop: ctx.shop }, orderBy: [{ position: "asc" }, { createdAt: "asc" }] });
    const index = rows.findIndex((r) => r.id === id);
    const swapWith = intent === "up" ? index - 1 : index + 1;
    if (swapWith >= 0 && swapWith < rows.length) {
      [rows[index], rows[swapWith]] = [rows[swapWith], rows[index]];
      await prisma.$transaction(
        rows.map((r, position) => model.update({ where: { id: r.id }, data: { position } })),
      );
    }
  } else {
    return { ok: false, error: "Unknown action" };
  }

  await republish(ctx);
  const messages = { delete: "Deleted", toggle: "Updated", up: "Reordered", down: "Reordered" };
  return { ok: true, message: messages[intent] };
}

export async function nextPosition(modelName, shop) {
  const last = await MODELS[modelName].findFirst({ where: { shop }, orderBy: { position: "desc" } });
  return (last?.position ?? -1) + 1;
}
