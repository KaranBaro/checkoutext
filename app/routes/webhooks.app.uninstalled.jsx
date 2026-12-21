import { authenticate } from "../shopify.server";
import db from "../db.server";

export const action = async ({ request }) => {
  const { shop, session, topic } = await authenticate.webhook(request);
  console.log(`Received ${topic} webhook for ${shop}`);

  // Webhooks can arrive more than once; deleteMany is safe to repeat.
  if (session) await db.session.deleteMany({ where: { shop } });
  // Keep the shop's settings so a reinstall restores them. They're erased
  // by the shop/redact compliance webhook 48 hours after uninstall.
  await db.shop.updateMany({ where: { shop }, data: { planHandle: "none", planCheckedAt: null, smartDiscountGid: null } });

  return new Response();
};
