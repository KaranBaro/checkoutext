# Checkout EXT – launch checklist

Checkout EXT uses the same setup as Dupli Products: one app ("Checkout EXT", Karan Baro organization), one config file (`shopify.app.toml`), and a server on Render.

| Piece | Where |
|---|---|
| App | Dev Dashboard → Checkout EXT (Client ID `ef89f77b…`) |
| Server and database | Render: https://checkout-ext-8g2w.onrender.com (health check `/healthz`) |
| Website | Netlify: https://checkoutext.netlify.app, deployed from `website/` |
| Code | github.com/KaranBaro/checkoutext |

## Done
- [x] App created and linked
- [x] Server and database live on Render
- [x] Website live, with privacy, terms, support and help center

## 1. Push the checkout blocks to Shopify
```
git pull
npm install
npm run deploy
```
Choose **Yes, release this new version**. This sends the 4 checkout blocks, the discount function, webhooks, permissions and the Render URL to Shopify. Run it again whenever extension code or `shopify.app.toml` changes.

## 2. Test on your development store
1. On Render, go to checkout-ext → Environment and add `DEV_PLAN = premium` (unlocks all features while billing isn't set up).
2. On your computer, make sure `.env` has `DATABASE_URL` (Render's external URL plus `?sslmode=require`) and `DEV_PLAN=premium`.
3. Run `npm run dev`, choose the dupli-products store (or a Plus dev store), then press **p**.
   - The app pages load from the Render server, which is exactly what merchants will get. Your local copy only previews checkout block changes.
   - `automatically_update_urls_on_dev = false`, so this never changes the live app's URL.
4. Go through every test in `LISTING.md` → "Testing instructions".

Checkout-step blocks render only on Shopify Plus stores, so create a Plus dev store (Dev Dashboard → Stores → Create dev store → Plus) to test them. The Thank-you page works on any dev store.

## 3. Billing (Shopify App Pricing)
1. Dev Dashboard → Checkout EXT → **Pricing**. Add 4 monthly plans with handles `starter`, `growth`, `pro` and `premium` ($10/$15/$20/$25). Set the welcome link to `/app/plans`.
2. Partner Dashboard → Settings → Partner API clients → create a client with the **Manage apps** permission.
3. On Render, add:
   - `PARTNER_API_TOKEN`: the token
   - `PARTNER_ORG_ID`: the number in `partners.shopify.com/<ORG_ID>/…`
   - `SHOPIFY_APP_GID`: `gid://shopify/App/<app id>`
4. Remove `DEV_PLAN` from Render once billing works.

## 4. Distribution and listing
1. Finish **identity verification** (the banner on the Distribution page).
2. Distribution → **Public** → Confirm. Never choose Custom, because it can't be undone.
3. Fill in the listing from `LISTING.md` and upload the brand kit images.
4. Add your demo screencast (unlisted YouTube) and the test store details to the review notes.
5. Check that each of your existing public apps (Dupli Products) has **10+ installs on full-priced stores**. Shopify requires this before you can list another app.
6. Submit.

## Monthly cost
Render Starter web service plus Basic-256MB Postgres: about $13/month.
