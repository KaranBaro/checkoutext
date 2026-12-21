/*
  ============================================================
  CHECKOUT EXT – SITE CONTENT YOU CAN EDIT
  ============================================================
  This is the only file you need to touch to add videos,
  images or change links. Save, then redeploy on Netlify
  (drag the folder in again, or push to Git).

  VIDEOS: paste a YouTube link (any format works):
    https://www.youtube.com/watch?v=XXXXXXXXXXX
    https://youtu.be/XXXXXXXXXXX
    https://www.youtube.com/shorts/XXXXXXXXXXX

  IMAGES: put the file in  assets/shots/  then add a line to
  "gallery" below. PNG, JPG or WebP. 1600 x 900 looks best.
  ============================================================
*/
window.CHECKOUT_EXT = {
  // Your App Store link. Leave "" until the app is approved –
  // buttons then scroll to Pricing and say "Coming soon".
  installUrl: "",

  // Main demo video shown in "See it in action".
  demoVideo: "",

  // Extra tutorial videos (shown under the demo). Add as many as you like.
  videos: [
    // { title: "Create your first upsell", youtube: "https://youtu.be/XXXXXXXXXXX" },
    // { title: "Add blocks in the checkout editor", youtube: "https://youtu.be/XXXXXXXXXXX" },
  ],

  // Screenshot gallery. Order here = order on the page.
  gallery: [
    { src: "assets/shots/feature.webp", title: "Grow every order at checkout", caption: "Upsells, discount offers and messages in one checkout." },
    { src: "assets/shots/01-layouts.webp", title: "Grid, slider or horizontal scroll", caption: "Pick the layout that fits your store." },
    { src: "assets/shots/02-targeting.webp", title: "Smart targeting", caption: "Search products, collections and tags. Show offers only when the cart matches." },
    { src: "assets/shots/03-discounts.webp", title: "Shopify discounts at checkout", caption: "Codes with one-tap Apply, tiers and free shipping." },
    { src: "assets/shots/04-thank-you.webp", title: "Thank-you page offers", caption: "Buy-again upsells, next-order codes and banners." },
    { src: "assets/shots/05-messages-banners.webp", title: "Messages and banners", caption: "Scheduled notices and image banners." },
    { src: "assets/shots/06-setup.webp", title: "Live in three steps", caption: "No code and no theme edits." },
    { src: "assets/shots/07-mobile.webp", title: "Mobile checkout", caption: "Looks great on every phone.", tall: true },
  ],

  // Contact details used across the site.
  email: "karanbaro.kb@gmail.com",
  phone: "+918107895012",            // used for click-to-call
  phoneDisplay: "+91 81078 95012",   // how it's shown on the page
  whatsapp: "https://wa.me/918107895012",
  supportHours: "Monday to Saturday, 10 AM to 7 PM IST",
  responseTime: "within 1 business day",
};
