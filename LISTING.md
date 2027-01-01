# Checkout EXT – App Store listing copy

Paste these into Dev Dashboard → Checkout EXT → Distribution → App Store listing. The character counts were checked against Shopify's limits.

## Basic info
**App name** (12/30): Checkout EXT

**App introduction** (86/100):
Add upsells, discount offers, messages and banners to checkout and the Thank-you page.

**App details** (484/500):
Checkout EXT helps you raise average order value where shoppers are ready to buy. Recommend products in a grid, slider or scroll layout, chosen by product, collection or tag, and show them only when the cart matches. Create Shopify discounts that shoppers apply in one tap, add spend-more-save-more tiers, and share next-order codes after purchase. Add delivery notes, trust messages and image banners. Blocks use Shopify's checkout components, so they match your brand and load fast.

**Feature list** (each 80 characters or fewer):
1. Upsells in grid, slider or horizontal scroll layouts
2. Recommend by product, collection or tag, with search
3. Show offers only when the cart has the right items or total
4. Create Shopify discounts with one-tap Apply at checkout
5. Spend-more-save-more tiers and extra savings on upsell items
6. Next-order codes and buy-again offers on the Thank-you page
7. Custom messages and image banners with start and end dates

## Media
| Slot | File (brand kit) | Alt text |
|---|---|---|
| Feature media | YouTube demo, or `00-feature-image.png` | Checkout page with upsell products, a spend-more discount hint and a delivery message |
| Screenshot 1 | `01-layouts.png` | Upsell offers shown as a grid, a slider and a horizontal scroll |
| Screenshot 2 | `02-targeting.png` | Upsell editor with collection search and cart tag conditions |
| Screenshot 3 | `03-discounts.png` | Discount editor and discount offers with Apply buttons at checkout |
| Screenshot 4 | `04-thank-you.png` | Thank-you page with buy-again products, a next-order code and a banner |
| Screenshot 5 | `05-messages-banners.png` | Message editor with checkout notices and an image banner |
| Screenshot 6 | `06-setup.png` | Three setup steps: create an offer, place the block, go live |
| Mobile screenshot | `07-mobile.png` | Mobile checkout with upsells, a free-shipping hint and a discount offer |

Shopify allows 3 to 6 desktop screenshots, so the 6 above is the maximum.

## Search terms (5 maximum)
checkout upsell · thank you page · cross sell · checkout discount · post purchase

## Categories
- **Primary:** Upselling and cross-selling
- **Secondary:** Checkout customization (or Discounts)

## Pricing (Dev Dashboard → Pricing, Shopify App Pricing)
| Handle | Name | Price | Trial |
|---|---|---|---|
| starter | Starter | $7 / 30 days | 7 days |
| growth | Growth | $11 / 30 days | 7 days |
| pro | Pro | $16 / 30 days | 7 days |
| premium | Premium | $20 / 30 days | 7 days |

Shopify recommends a 14-day trial for paid plans. You can change the trial length in the plan settings without touching any code.

Plan feature bullets (from the website):
- **Starter:** Upsells from selected products · Up to 2 products per offer · Grid, slider and scroll layouts · Checkout or Thank-you page
- **Growth:** Everything in Starter · Collections and tags · Up to 8 products per offer · Same offer on both pages · Display conditions
- **Pro:** Everything in Growth · Create Shopify discounts · One-tap Apply · Spend-more-save-more tiers · Extra % off upsell items · Next-order codes
- **Premium:** Everything in Pro · Custom messages · Image banners with links · Start and end dates

Additional charges note: "Checkout-step blocks require Shopify Plus. Thank-you page blocks work on other plans."

Welcome link: `/app/plans`

## Links
- **Privacy policy:** https://checkoutext.netlify.app/privacy/
- **Terms of service:** https://checkoutext.netlify.app/terms/
- **Support / FAQ:** https://checkoutext.netlify.app/support/
- **Support email:** karanbaro.kb@gmail.com
- **Demo store:** your Plus dev store's checkout or Thank-you page (see the testing instructions below)

## Testing instructions (for the review team)
```
Checkout EXT adds blocks to checkout (Shopify Plus) and the Thank-you page.
The test store below is a Shopify Plus development store.

1. Install the app. You'll land on Plans – choose any plan (test charge) to unlock it.
2. Upsells > Create upsell. Name it, pick "Selected products", search and add
   2 products, choose a layout, set Active, Save.
3. Discounts > Create discount. Amount off order, code TEST10, 10%, Save.
   (Pro or Premium plan.)
4. Messages > Create message, Info style, Save. Banners > Create banner,
   upload any image, Save. (Premium plan.)
5. The blocks are already placed in the checkout editor on the test store.
   To place them yourself: Settings > Checkout > Customize > Add app block >
   EXT Upsell / EXT Discount offers / EXT Message / EXT Banner > Save.
6. On the storefront, add a product to the cart and go to checkout. You'll see
   the upsell (click Add – the item joins the order), the TEST10 offer
   (click Apply), the message and the banner.
7. Complete a test order with the Bogus gateway (card number 1). The Thank-you
   page shows Thank-you upsells ("Buy now" opens a new checkout) and banners
   set to Thank-you or Both.
8. Plans > switch to Starter: collection/tag sources, showing on both pages,
   discounts, messages and banners lock, and checkout updates to match.

No third-party accounts or credentials are needed.
Screencast: <unlisted YouTube link>
```

## Screencast script (60 to 90 seconds, unlisted on YouTube)
1. **0:00:** Install from the dev store, approve, then choose a plan on the Plans page.
2. **0:10:** Create an upsell: search products, pick Slider, set Active, Save.
3. **0:25:** Create discount TEST10 and choose "Show at checkout".
4. **0:35:** Create a message and a banner.
5. **0:45:** In the checkout editor, add the 4 EXT blocks and save.
6. **0:55:** On the storefront checkout: Add an upsell, Apply TEST10, show the message and banner.
7. **1:10:** Place the order and show the Thank-you page offers.
8. **1:20:** Switch to Starter to show features locking.
