# Checkout EXT – launch checklist

Steps marked 👤 need your logins. Everything else is already in the code.

## 1. Add this update to your repo
Copy the files from this update into the repo, run `npm install` (vite moved into dependencies), commit and push.
- **Don't overwrite your `shopify.app.toml`.** If you've already linked it, it holds your dev app's `client_id`. It isn't included in this update.

## 2. 👤 Create two apps (5 min)
Shopify recommends separate development and production apps.
- **Dev app:** you already have it if you ran `npm run dev`. It uses `shopify.app.toml`. Optionally rename it to "Checkout EXT Dev" in the Dev Dashboard.
- **Production app:** run `npm run config:link`, choose **Create a new app**, and name it **Checkout EXT**. When it asks for a configuration file name, type `production`. This writes `shopify.app.production.toml` with your `client_id`. Then copy the `[webhooks]`, `[access_scopes]` and `[auth]` sections from the template in this update into that file, and commit it.

## 3. 👤 Host the server on Render (10 min)
1. On render.com, sign in with GitHub, then New + → **Blueprint** → choose your repo. `render.yaml` creates:
   - the web service (Starter plan)
   - a Postgres database (Basic-256MB)
   - the connection between them (`DATABASE_URL`)
2. When asked, fill in these values:
   - `SHOPIFY_API_KEY`: the production app's Client ID (Dev Dashboard → app → Settings).
   - `SHOPIFY_API_SECRET`: the production app's Client secret.
   - `SHOPIFY_APP_URL`: your Render URL, e.g. `https://checkout-ext.onrender.com`.
   - `SHOPIFY_APP_GID`: `gid://shopify/App/<number>`. The number is in the app's Dev Dashboard / Partner Dashboard URL.
   - `PARTNER_ORG_ID` and `PARTNER_API_TOKEN`: see step 5.
3. Wait for the deploy, then open `https://YOUR-URL/healthz`. It should say `ok`.

## 4. 👤 Push config and extensions to Shopify
1. In `shopify.app.production.toml`, replace `checkout-ext.onrender.com` with your real Render URL in both places.
2. Run:
   ```
   npx shopify app function schema --path extensions/checkout-ext-discount
   npm run deploy -- --config production
   ```
   This releases the 4 checkout blocks, the discount function, webhooks and scopes.

## 5. 👤 Billing (10 min)
1. Dev Dashboard → Checkout EXT → **Pricing** → Shopify App Pricing. Add the 4 plans from `LISTING.md`, using exactly these handles: starter, growth, pro, premium.
2. Set the welcome link to `/app/plans`.
3. Partner Dashboard → Settings → **Partner API clients** → create a client with **View financials** access. The token goes in `PARTNER_API_TOKEN`. Your org ID is the number in the Partner Dashboard URL (`partners.shopify.com/<ORG_ID>/…`) and goes in `PARTNER_ORG_ID`. Redeploy on Render after saving them.

## 6. 👤 Test on a Shopify Plus dev store
1. Dev Dashboard → Stores → **Create dev store** → choose the **Plus** plan, with test data.
2. Install the production app with Distribution → Public, then the install link.
3. Go through every step in "Testing instructions" in `LISTING.md`. Fix anything that breaks before submitting, because a rejection comes with a waiting period before you can resubmit.
4. Leave the EXT blocks placed in that store's checkout editor, so reviewers see them straight away.
5. Record the screencast with the script in `LISTING.md` and upload it to YouTube as unlisted.
6. Optionally, run Shopify's AI self-review in your editor: `/shopify-app-store-review`.

## 7. 👤 Listing and submission
1. Dev Dashboard → Checkout EXT → Distribution → **Public**.
2. Fill in the listing from `LISTING.md` and upload the brand kit images.
3. Fill in the app icon, emergency developer contact and support email.
4. Open the App Store review page, complete the automated checks, then **Submit**.
5. After approval, paste the App Store link into `installUrl` in the website's `assets/js/site-config.js` and redeploy Netlify.

## Monthly cost to run
Render Starter web service plus Basic-256MB Postgres: roughly $13/month at Render's current prices. Check render.com/pricing.
