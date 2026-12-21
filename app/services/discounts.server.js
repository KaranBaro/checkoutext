/**
 * Creates and manages native Shopify discounts (they show up in Shopify admin
 * > Discounts like any other discount), plus importing an existing code so
 * the app can promote it at checkout.
 */
import { gql, throwOnUserErrors, toNumberOrNull } from "./admin.server";

const MUTATIONS = {
  "order:code": ["discountCodeBasicCreate", "discountCodeBasicUpdate", "basicCodeDiscount", "DiscountCodeBasicInput"],
  "order:automatic": ["discountAutomaticBasicCreate", "discountAutomaticBasicUpdate", "automaticBasicDiscount", "DiscountAutomaticBasicInput"],
  "products:code": ["discountCodeBasicCreate", "discountCodeBasicUpdate", "basicCodeDiscount", "DiscountCodeBasicInput"],
  "products:automatic": ["discountAutomaticBasicCreate", "discountAutomaticBasicUpdate", "automaticBasicDiscount", "DiscountAutomaticBasicInput"],
  "shipping:code": ["discountCodeFreeShippingCreate", "discountCodeFreeShippingUpdate", "freeShippingCodeDiscount", "DiscountCodeFreeShippingInput"],
  "shipping:automatic": ["discountAutomaticFreeShippingCreate", "discountAutomaticFreeShippingUpdate", "freeShippingAutomaticDiscount", "DiscountAutomaticFreeShippingInput"],
  "bxgy:code": ["discountCodeBxgyCreate", "discountCodeBxgyUpdate", "bxgyCodeDiscount", "DiscountCodeBxgyInput"],
  "bxgy:automatic": ["discountAutomaticBxgyCreate", "discountAutomaticBxgyUpdate", "automaticBxgyDiscount", "DiscountAutomaticBxgyInput"],
};

function nodeField(method) {
  return method === "code" ? "codeDiscountNode { id }" : "automaticDiscountNode { id }";
}

function itemsInput(itemType, items, previousType, previousItems) {
  const idsList = (items || []).map((i) => i.id);
  // On edits Shopify adds to the existing list, so remove what was dropped.
  const removed =
    previousType === itemType
      ? (previousItems || []).map((i) => i.id).filter((id) => !idsList.includes(id))
      : [];
  if (itemType === "collections") {
    return { collections: { add: idsList, ...(removed.length ? { remove: removed } : {}) } };
  }
  return { products: { productsToAdd: idsList, ...(removed.length ? { productsToRemove: removed } : {}) } };
}

function valueInput(form) {
  const amount = toNumberOrNull(form.value) ?? 0;
  if (form.valueType === "fixed") {
    return { discountAmount: { amount: amount.toFixed(2), appliesOnEachItem: false } };
  }
  return { percentage: Math.min(100, Math.max(0, amount)) / 100 };
}

function minimumInput(form) {
  const min = toNumberOrNull(form.minimumValue);
  if (form.minimumType === "subtotal" && min) {
    return { subtotal: { greaterThanOrEqualToSubtotal: min.toFixed(2) } };
  }
  if (form.minimumType === "quantity" && min) {
    return { quantity: { greaterThanOrEqualToQuantity: String(Math.round(min)) } };
  }
  return null;
}

/** Validates the form and returns the Shopify input for its discount type. */
export function buildDiscountInput(form, previous = {}) {
  const title = String(form.title || "").trim();
  if (!title) throw new Error("Give the discount a title.");
  if (form.method === "code" && !String(form.code || "").trim()) {
    throw new Error("Enter a discount code.");
  }

  const base = {
    title,
    startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : new Date().toISOString(),
    endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
    combinesWith: {
      productDiscounts: Boolean(form.combineProduct),
      orderDiscounts: Boolean(form.combineOrder),
      shippingDiscounts: Boolean(form.combineShipping),
    },
    context: { all: "ALL" },
  };

  if (form.method === "code") {
    base.code = String(form.code).trim().toUpperCase();
    base.appliesOncePerCustomer = Boolean(form.oncePerCustomer);
    const limit = toNumberOrNull(form.usageLimit);
    base.usageLimit = limit ? Math.round(limit) : null;
  }

  const minimumRequirement = minimumInput(form);

  switch (form.kind) {
    case "order":
      if (!(toNumberOrNull(form.value) > 0)) throw new Error("Enter the discount value.");
      // Order discounts can't combine with other order discounts of the same class unless allowed.
      return { ...base, minimumRequirement, customerGets: { value: valueInput(form), items: { all: true } } };

    case "products":
      if (!(toNumberOrNull(form.value) > 0)) throw new Error("Enter the discount value.");
      if (!form.items?.length) throw new Error("Choose the products or collections this discount applies to.");
      return {
        ...base,
        minimumRequirement,
        customerGets: {
          value: form.valueType === "fixed"
            ? { discountAmount: { amount: Number(form.value).toFixed(2), appliesOnEachItem: true } }
            : valueInput(form),
          items: itemsInput(form.itemType, form.items, previous.itemType, previous.items),
        },
      };

    case "shipping": {
      const input = { ...base, minimumRequirement, destination: { all: true } };
      delete input.combinesWith.shippingDiscounts;
      return input;
    }

    case "bxgy": {
      const buyQty = Math.max(1, Math.round(toNumberOrNull(form.buyQuantity) ?? 1));
      const getQty = Math.max(1, Math.round(toNumberOrNull(form.getQuantity) ?? 1));
      const getPercent = Math.min(100, Math.max(1, toNumberOrNull(form.getPercent) ?? 100));
      if (!form.buyItems?.length) throw new Error("Choose what customers buy.");
      if (!form.getItems?.length) throw new Error("Choose what customers get.");
      return {
        ...base,
        customerBuys: {
          value: { quantity: String(buyQty) },
          items: itemsInput(form.buyItemType, form.buyItems, previous.buyItemType, previous.buyItems),
        },
        customerGets: {
          value: { discountOnQuantity: { quantity: String(getQty), effect: { percentage: getPercent / 100 } } },
          items: itemsInput(form.getItemType, form.getItems, previous.getItemType, previous.getItems),
        },
        usesPerOrderLimit: toNumberOrNull(form.usesPerOrder) ? String(Math.round(form.usesPerOrder)) : null,
      };
    }

    default:
      throw new Error("Unknown discount type.");
  }
}

export async function saveShopifyDiscount(admin, form, existingGid, previousForm = {}) {
  const key = `${form.kind}:${form.method}`;
  const entry = MUTATIONS[key];
  if (!entry) throw new Error("Unsupported discount type.");
  const [createName, updateName, argName, inputType] = entry;
  const input = buildDiscountInput(form, existingGid ? previousForm : {});

  if (existingGid) {
    const data = await gql(
      admin,
      `mutation CheckoutExtUpdateDiscount($id: ID!, $input: ${inputType}!) {
        ${updateName}(id: $id, ${argName}: $input) {
          ${nodeField(form.method)}
          userErrors { field message }
        }
      }`,
      { id: existingGid, input },
    );
    throwOnUserErrors(data[updateName], "Saving discount");
    return existingGid;
  }

  const data = await gql(
    admin,
    `mutation CheckoutExtCreateDiscount($input: ${inputType}!) {
      ${createName}(${argName}: $input) {
        ${nodeField(form.method)}
        userErrors { field message }
      }
    }`,
    { input },
  );
  const result = throwOnUserErrors(data[createName], "Creating discount");
  return (result.codeDiscountNode || result.automaticDiscountNode).id;
}

export async function setShopifyDiscountActive(admin, method, gid, active) {
  const name =
    method === "code"
      ? active ? "discountCodeActivate" : "discountCodeDeactivate"
      : active ? "discountAutomaticActivate" : "discountAutomaticDeactivate";
  const nodeSelection = method === "code" ? "codeDiscountNode { id }" : "automaticDiscountNode { id }";
  const data = await gql(
    admin,
    `mutation CheckoutExtToggleDiscount($id: ID!) {
      ${name}(id: $id) { ${nodeSelection} userErrors { field message } }
    }`,
    { id: gid },
  );
  throwOnUserErrors(data[name], "Updating discount");
}

export async function deleteShopifyDiscount(admin, method, gid) {
  const name = method === "code" ? "discountCodeDelete" : "discountAutomaticDelete";
  const field = method === "code" ? "deletedCodeDiscountId" : "deletedAutomaticDiscountId";
  const data = await gql(
    admin,
    `mutation CheckoutExtDeleteDiscount($id: ID!) {
      ${name}(id: $id) { ${field} userErrors { field message } }
    }`,
    { id: gid },
  );
  const errors = data[name].userErrors || [];
  // Already deleted in Shopify admin is fine.
  if (errors.length && !/not exist|not found/i.test(errors[0].message)) {
    throwOnUserErrors(data[name], "Deleting discount");
  }
}

/** Finds an existing Shopify discount code so it can be promoted at checkout. */
export async function findDiscountByCode(admin, code) {
  const data = await gql(
    admin,
    `#graphql
    query CheckoutExtDiscountByCode($code: String!) {
      codeDiscountNodeByCode(code: $code) {
        id
        codeDiscount {
          __typename
          ... on DiscountCodeBasic { title status }
          ... on DiscountCodeBxgy { title status }
          ... on DiscountCodeFreeShipping { title status }
          ... on DiscountCodeApp { title status }
        }
      }
    }`,
    { code: String(code || "").trim() },
  );
  const node = data.codeDiscountNodeByCode;
  if (!node) return null;
  return { id: node.id, title: node.codeDiscount?.title || code, status: node.codeDiscount?.status };
}

/** Live status of the app's discounts, keyed by gid, for the list page. */
export async function fetchDiscountStatuses(admin, gids) {
  if (!gids.length) return {};
  const data = await gql(
    admin,
    `#graphql
    query CheckoutExtDiscountStatuses($ids: [ID!]!) {
      nodes(ids: $ids) {
        ... on DiscountCodeNode { id codeDiscount { ... on DiscountCodeBasic { status asyncUsageCount }
          ... on DiscountCodeBxgy { status asyncUsageCount } ... on DiscountCodeFreeShipping { status asyncUsageCount } } }
        ... on DiscountAutomaticNode { id automaticDiscount { ... on DiscountAutomaticBasic { status }
          ... on DiscountAutomaticBxgy { status } ... on DiscountAutomaticFreeShipping { status } } }
      }
    }`,
    { ids: gids },
  );
  const out = {};
  for (const node of data.nodes || []) {
    if (!node?.id) continue;
    const d = node.codeDiscount || node.automaticDiscount || {};
    out[node.id] = { status: d.status || "UNKNOWN", used: d.asyncUsageCount ?? null };
  }
  return out;
}
