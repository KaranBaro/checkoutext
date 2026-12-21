# Checkout EXT

A Shopify app for checkout and the Thank-you page:

- **Upsells**: grid, slider or horizontal-scroll layouts. Products come from hand-picked products, collections or tags, with search for all three. Offers can show only when the cart has certain products, collections or tags, or reaches a minimum subtotal.
- **Discounts**: creates real Shopify discounts (amount off order or products, free shipping, buy X get Y, as a code or automatic) and shows them at checkout with an Apply button. Also includes:
  - extra % off on items added from an upsell
  - spend-more-save-more tiers with a "spend X more" hint
  - "next order" codes on the Thank-you page
- **Messages**: styled notices on checkout and the Thank-you page, with an optional schedule and minimum subtotal.
- **Banners**: images uploaded to Shopify Files, with optional heading, text and link, and an optional schedule.

## Pricing (Shopify App Pricing)

Each plan includes everything below it.

| Handle | Price | Unlocks |
|---|---|---|
| `starter` | $10/mo | Upsells from hand-picked products, 2 per offer, checkout only, all layouts |
| `growth` | $15/mo | Collections and tags, up to 8 per offer, Thank-you page, display conditions |
| `pro` | $20/mo | Discounts: Shopify discounts, upsell discounts, tiers, next-order codes |
| `premium` | $25/mo | Custom messages and image banners |

Plans are defined in `app/lib/plans.js`. Plan checks run in two places:

- **On every save** (`app/services/entitlements.server.js`).
- **On every publish** (`app/services/config-shape.js`). A downgrade therefore removes paid features from checkout automatically.

> **Shopify Plus note:** blocks on the checkout steps (information, shipping, payment) only render on Shopify Plus stores. Thank-you page blocks work on every plan except Shopify Starter. The Starter plan is "checkout only" as specified. To offer non-Plus stores something on that plan, set `starter.upsell.placements = ["checkout", "thankyou"]` and `onePageOnly = true`.

## How it works

```
Admin (React Router + Polaris web components)
  └─ save ─► SQLite/Postgres (Prisma) ─► publish() ─► shop metafield $app:config (plan-filtered JSON)
                                                  └─► discount metafield for the smart-discount function
Checkout / Thank-you UI extensions ─ read $app:config (no call to your server)
  └─ upsell block fetches live price/stock from the Storefront API
Discount function ─ reads its metafield, discounts lines tagged _cext_upsell + order tiers
```

Checkout never calls your app server, so checkout keeps working even if your server is slow or down.

| Folder | What it is |
|---|---|
| `app/routes/app.*` | Admin pages: Home, Upsells, Discounts, Messages, Banners, Plans |
| `app/routes/api.search.jsx` | Search for products, collections and tags |
| `app/routes/api.upload.jsx` | Banner image upload to Shopify Files |
| `app/services/` | Billing, publishing, discounts, catalog, plan checks |
| `extensions/checkout-ext-upsell` | Upsell block (checkout + Thank-you) |
| `extensions/checkout-ext-offers` | Discount offers / tiers block |
| `extensions/checkout-ext-message` | Message block |
| `extensions/checkout-ext-banner` | Banner block |
| `extensions/checkout-ext-discount` | Discount function (JavaScript) |
| `shared/checkout.js` | Helpers bundled into each UI extension |
| `tests/` | Unit tests: plans, publish filtering, discount function, extension helpers |

## Setup

1. `npm install`
2. `npm run config:link`: create or link the app in your Partner Dashboard. This fills `client_id` and the URLs in `shopify.app.toml`.
3. Generate the discount function's schema once:
   `cd extensions/checkout-ext-discount && npx shopify app function schema && npx shopify app function typegen`
4. Copy `.env.example` to `.env` and fill it in (see "Billing" below).
5. `npm run dev`, then install on a development store. Set `DEV_PLAN=premium` in `.env` to test every feature without billing.
6. In Shopify admin, open **Settings → Checkout → Customize**. Add the **EXT Upsell**, **EXT Discount offers**, **EXT Message** and **EXT Banner** blocks on checkout and on the Thank-you page, then save.

### Billing

Billing uses **Shopify App Pricing**, which Shopify now expects for new public apps. Shopify hosts plan selection and charging, so the app never creates charges itself.

1. In the Partner Dashboard, go to **App → Distribution / Pricing**. Create 4 monthly plans with handles `starter`, `growth`, `pro` and `premium`, priced $10, $15, $20 and $25, each with a 7-day free trial.
2. Set the welcome link to `/app/plans`. Shopify adds `plan_handle`, and the app then re-checks the plan.
3. Create a Partner API client with "View financials" access. Put its token in `PARTNER_API_TOKEN`, your organization ID in `PARTNER_ORG_ID`, and the app's GID in `SHOPIFY_APP_GID`.

As Shopify recommends, the app reads the plan from the Partner API `activeSubscription` query, not from `billing.check()`. It caches the plan for an hour and re-checks it on the `app_subscriptions/update` webhook. If the Partner API fails, the last known plan is kept so paying merchants are never locked out.

### Production database

`prisma/schema.prisma` uses SQLite for local development. For production:

- Switch the provider to `postgresql` and set `url = env("DATABASE_URL")`.
- Delete `prisma/migrations`.
- Run `npx prisma migrate dev --name init` against a Postgres database.
- Deploy with `npm run setup && npm run start`, or use the Dockerfile.

## Scripts

- `npm test`: unit tests
- `npm run lint`
- `npm run build`
- `npm run deploy`: pushes the app config and extensions to Shopify

## App Store checklist

- [x] Privacy webhooks (`customers/data_request`, `customers/redact`, `shop/redact`). No customer data is stored.
- [x] Shopify-hosted billing with a free trial.
- [x] Extensions use Shopify's checkout components and read only their own metafield.
- [x] No checkout calls to your own server.
- [ ] Add app listing images, a privacy policy URL and support contact in the Partner Dashboard.
- [ ] Test on a Shopify Plus development store (checkout steps) and a regular one (Thank-you page).

## Ideas for later

- Analytics: count upsell adds and revenue from orders whose lines have `_cext_upsell`. This needs the orders webhook and protected customer data approval.
- Free gift at a spend threshold, using the same discount function.
- A/B testing between two offers.
- Post-purchase one-click upsell. This needs Shopify's post-purchase extension, which requires separate approval.
