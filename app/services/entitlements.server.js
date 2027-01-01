/**
 * Server-side plan enforcement. Every save goes through these checks, and
 * publish.server.js filters again with the same rules, so a downgrade or a
 * hand-crafted request can never show paid features at checkout.
 */
import { cheapestPlanWhere } from "../lib/plans.js";

export class PlanError extends Error {
  constructor(message, upgradeTo) {
    super(message);
    this.name = "PlanError";
    this.upgradeTo = upgradeTo?.name;
  }
}

/** isPlus decides which page is kept when a one-page plan has an offer set to both. */
export function allowedPlacements(plan, requested, isPlus = true) {
  const allowed = plan.upsell.placements;
  const pages = (requested === "both" ? ["checkout", "thankyou"] : [requested]).filter((p) => allowed.includes(p));
  if (plan.upsell.onePageOnly && pages.length > 1) return [isPlus ? "checkout" : "thankyou"];
  return pages;
}

/** Throws PlanError when an upsell uses something the plan doesn't include. */
export function assertUpsellAllowed(plan, upsell) {
  if (!plan.upsell.sources.length) {
    throw new PlanError("Choose a plan to create upsells.", cheapestPlanWhere(() => true));
  }

  if (!plan.upsell.sources.includes(upsell.sourceType)) {
    throw new PlanError(
      `Recommending from ${upsell.sourceType} needs a higher plan.`,
      cheapestPlanWhere((p) => p.upsell.sources.includes(upsell.sourceType)),
    );
  }

  const pages = upsell.placement === "both" ? ["checkout", "thankyou"] : [upsell.placement];
  for (const page of pages) {
    if (!plan.upsell.placements.includes(page)) {
      const label = page === "thankyou" ? "the Thank-you page" : "checkout";
      throw new PlanError(
        `Showing upsells on ${label} needs a higher plan.`,
        cheapestPlanWhere((p) => p.upsell.placements.includes(page)),
      );
    }
  }
  if (plan.upsell.onePageOnly && pages.length > 1) {
    throw new PlanError(
      "Your plan shows each upsell on one page. Pick checkout or Thank-you.",
      cheapestPlanWhere((p) => !p.upsell.onePageOnly),
    );
  }

  if (upsell.maxProducts > plan.upsell.maxProducts) {
    throw new PlanError(
      `Your plan shows up to ${plan.upsell.maxProducts} products per offer.`,
      cheapestPlanWhere((p) => p.upsell.maxProducts > plan.upsell.maxProducts),
    );
  }

  if (!plan.upsell.conditions && (upsell.triggerType !== "always" || upsell.minSubtotal)) {
    throw new PlanError(
      "Display conditions need a higher plan.",
      cheapestPlanWhere((p) => p.upsell.conditions),
    );
  }

  if (!plan.discounts && (upsell.discountPercent || upsell.thankYouCode)) {
    throw new PlanError(
      "Upsell discounts need a higher plan.",
      cheapestPlanWhere((p) => p.discounts),
    );
  }
}

export function assertDiscountsAllowed(plan) {
  if (!plan.discounts) {
    throw new PlanError("Discounts need a higher plan.", cheapestPlanWhere((p) => p.discounts));
  }
}

export function assertContentAllowed(plan) {
  if (!plan.content) {
    throw new PlanError(
      "Messages and banners need a higher plan.",
      cheapestPlanWhere((p) => p.content),
    );
  }
}

/** Turns any thrown error into the { ok:false, error, upgradeTo } shape the pages show. */
export function errorResult(error) {
  if (error instanceof PlanError) {
    return { ok: false, error: error.message, upgradeTo: error.upgradeTo };
  }
  console.error(error);
  return { ok: false, error: error?.message || "Something went wrong. Please try again." };
}
