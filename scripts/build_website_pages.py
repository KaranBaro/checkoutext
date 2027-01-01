"""Generates the website's inner pages (help center, support, privacy, terms)
with one shared header and footer. Edit the content here, then run:
    python3 scripts/build_website_pages.py
The generated HTML in website/ is committed; Netlify needs no build step."""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent / "website"
UPDATED = "21 December 2026"

ICON = {
    "mail": '<path d="M4 6h16v12H4z"/><path d="M4 7l8 6 8-6"/>',
    "phone": '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    "chat": '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19.7z"/><path d="M9 10h6M9 13h4"/>',
    "book": '<path d="M5 4h10a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4z"/><path d="M5 16a4 4 0 0 1 4-4h10"/>',
    "clock": '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    "shield": '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    "rocket": '<path d="M5 15c-1 1-2 4-2 6 2 0 5-1 6-2"/><path d="M9 15l-3-3c1.5-4.5 6-9 13-9 0 7-4.5 11.5-9 13z"/><circle cx="15" cy="9" r="1.5"/>',
    "tag": '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
    "info": '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    "bulb": '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3"/>',
    "alert": '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
}

def icon(name, size=22):
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
            f'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICON[name]}</svg>')

def callout(kind, text):
    ic = {"info": "info", "tip": "bulb", "warn": "alert"}[kind]
    return f'<div class="callout {kind}">{icon(ic, 20)}<p>{text}</p></div>'

def path(*parts):
    return '<span class="path">' + " → ".join(f"<span>{p}</span>" for p in parts) + "</span>"

def page(rel, title, desc, body, active=""):
    up = "../" * rel.count("/")
    def nav(href, label, key):
        cls = ' style="color:var(--violet)"' if key == active else ""
        return f'<a href="{up}{href}"{cls}>{label}</a>'
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} – Checkout EXT</title>
<meta name="description" content="{desc}">
<meta property="og:title" content="{title} – Checkout EXT">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="https://checkoutext.netlify.app/assets/img/og-image.png">
<meta name="theme-color" content="#5B3DF5">
<link rel="icon" href="{up}assets/img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{up}assets/img/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{up}assets/css/site.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="container nav">
    <a class="logo" href="{up}" aria-label="Checkout EXT home"><img src="{up}assets/img/favicon.svg" alt="" width="36" height="36">Checkout <span class="pill">EXT</span></a>
    <button class="menu-btn" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="nav-links">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
    </button>
    <nav class="nav-links" id="nav-links" aria-label="Main">
      {nav("#features", "Features", "")}
      {nav("#pricing", "Pricing", "")}
      {nav("docs/", "Help center", "docs")}
      {nav("support/", "Support", "support")}
      <a class="btn btn-primary btn-sm" data-install data-soon data-fallback="{up}#pricing" href="{up}#pricing"><span data-label>Get the app</span></a>
    </nav>
  </div>
</header>
<main id="main">
{body}
</main>
<footer style="margin-top:56px">
  <div class="container">
    <div class="foot">
      <div>
        <a class="logo" href="{up}"><img src="{up}assets/img/favicon.svg" alt="" width="36" height="36">Checkout <span class="pill">EXT</span></a>
        <p>Upsells, discounts, messages and banners for Shopify checkout and the Thank-you page.</p>
      </div>
      <div><h4>Product</h4><a href="{up}#features">Features</a><a href="{up}#pricing">Pricing</a><a href="{up}#faq">FAQ</a><a href="{up}docs/">Help center</a></div>
      <div><h4>Support</h4><a href="{up}support/">Contact support</a><a data-email data-show href="#"></a><a data-phone data-show href="#"></a><a data-whatsapp href="#">WhatsApp</a></div>
      <div><h4>Legal</h4><a href="{up}privacy/">Privacy policy</a><a href="{up}terms/">Terms of service</a></div>
    </div>
    <p class="copy">© <span data-year>2026</span> Checkout EXT. All rights reserved. Shopify is a trademark of Shopify Inc. Checkout EXT is an independent app and is not affiliated with or endorsed by Shopify.</p>
  </div>
</footer>
<script src="{up}assets/js/site-config.js"></script>
<script src="{up}assets/js/site.js"></script>
</body>
</html>
"""

def hero(crumb, h1, lead):
    return f"""<div class="page-hero"><div class="container">
<div class="crumbs"><a href="../">Checkout EXT</a> / {crumb}</div>
<h1>{h1}</h1><p>{lead}</p></div></div>"""

# ------------------------------------------------------------------ HELP CENTER
toc = [
    ("Get started", [("overview", "Overview"), ("install", "Install the app"), ("plans", "Choose a plan"), ("blocks", "Add blocks to checkout")]),
    ("Features", [("upsells", "Upsells"), ("targeting", "Targeting and conditions"), ("discounts", "Discounts"), ("tiers", "Spend more, save more"), ("messages", "Messages"), ("banners", "Banners")]),
    ("Account", [("billing", "Plans and billing"), ("troubleshooting", "Troubleshooting"), ("uninstall", "Uninstall and data")]),
]
toc_html = "".join(f"<h4>{g}</h4>" + "".join(f'<a href="#{i}">{t}</a>' for i, t in items) for g, items in toc)

docs_body = hero("Help center", "Help center", "Everything you need to set up Checkout EXT, from installing the app to your first offer at checkout.") + f"""
<div class="container doc-wrap">
<aside class="toc" aria-label="Help topics">{toc_html}</aside>
<article class="doc">

<div class="help-cards">
  <a class="card" href="#install"><div class="ico">{icon("rocket")}</div><b>Get started</b><small>Install, choose a plan and add your first block.</small></a>
  <a class="card" href="#upsells"><div class="ico mint">{icon("tag")}</div><b>Create an upsell</b><small>Products, layouts and when offers show.</small></a>
  <a class="card" href="../support/"><div class="ico">{icon("chat")}</div><b>Contact support</b><small>Email, phone or WhatsApp.</small></a>
</div>

<section id="overview">
<h2>Overview</h2>
<p>Checkout EXT adds four kinds of blocks to your Shopify checkout and Thank-you page:</p>
<table>
<tr><th>Block</th><th>What it shows</th><th>Where you set it up</th></tr>
<tr><td><b>EXT Upsell</b></td><td>Recommended products in a grid, slider or horizontal scroll</td><td>Upsells</td></tr>
<tr><td><b>EXT Discount offers</b></td><td>Discount codes with an Apply button, spend-more tiers and next-order codes</td><td>Discounts</td></tr>
<tr><td><b>EXT Message</b></td><td>Notices such as delivery times or return promises</td><td>Messages</td></tr>
<tr><td><b>EXT Banner</b></td><td>Images with an optional heading, text and link</td><td>Banners</td></tr>
</table>
{callout("info", "<b>Shopify Plus and checkout:</b> Shopify shows app blocks on the checkout steps (information, shipping and payment) only for stores on Shopify Plus. Blocks on the Thank-you page work on other Shopify plans as well.")}
</section>

<section id="install">
<h2>Install the app</h2>
<ol>
<li>Open Checkout EXT on the Shopify App Store and click <b>Install</b>.</li>
<li>Review the permissions and click <b>Install</b> again. Checkout EXT asks only for what it needs: reading products, collections and tags so you can pick them; creating discounts you set up; and saving banner images to your Shopify Files.</li>
<li>The app opens inside your Shopify admin under <b>Apps → Checkout EXT</b>.</li>
</ol>
</section>

<section id="plans">
<h2>Choose a plan</h2>
<p>When you first open the app, you'll see <b>Plans</b>. Pick the plan that fits and approve it on Shopify's page. Every plan starts with a free trial, and Shopify handles all billing.</p>
<table>
<tr><th>Plan</th><th>Includes</th></tr>
<tr><td><b>Starter</b></td><td>Upsells from selected products, up to 2 per offer, on checkout or the Thank-you page</td></tr>
<tr><td><b>Growth</b></td><td>Starter, plus collections and tags, up to 8 products per offer, the same offer on both pages and display conditions</td></tr>
<tr><td><b>Pro</b></td><td>Growth, plus discounts, spend-more tiers, extra savings on upsell items and next-order codes</td></tr>
<tr><td><b>Premium</b></td><td>Pro, plus custom messages and image banners</td></tr>
</table>
<p>Prices are on the <a href="../#pricing">pricing section</a>. Locked features show a 🔒 or an <b>Upgrade</b> label in the app.</p>
</section>

<section id="blocks">
<h2>Add blocks to checkout</h2>
<p>Blocks only appear once you place them in Shopify's checkout editor. You do this once; after that, every change you make in Checkout EXT shows up automatically.</p>
<ol>
<li>In Shopify admin, go to {path("Settings", "Checkout", "Customize")}.</li>
<li>Use the page menu at the top of the editor to choose <b>Checkout</b> or <b>Thank you</b>.</li>
<li>Click <b>Add app block</b> in the section where you want it, for example under the order summary, and choose an <b>EXT</b> block.</li>
<li>Click <b>Save</b>.</li>
</ol>
{callout("tip", "To show one specific upsell in a block, open the upsell in the app, copy its <b>Offer ID</b>, and paste it into the block's <b>Offer ID</b> setting in the checkout editor. Leave the setting empty to show every active upsell that matches the cart.")}
<img class="figure" src="../assets/shots/06-setup.webp" alt="Three setup steps: create an offer, place the block, go live" loading="lazy">
</section>

<hr>

<section id="upsells">
<h2>Upsells</h2>
<p>Go to <b>Upsells → Create upsell</b>.</p>
<h3>Basics</h3>
<ul>
<li><b>Name</b>: only you see this.</li>
<li><b>Heading</b> and <b>subheading</b>: shown above the products, for example "Pairs well with your order".</li>
<li><b>Button text</b>: "Add" by default.</li>
<li><b>Status</b>: <b>Active</b> shows the offer to customers; <b>Draft</b> hides it.</li>
</ul>
<h3>Where and how it shows</h3>
<ul>
<li><b>Page</b>: Checkout, Thank-you page or both.<span class="plan-chip">Both pages: Growth+</span></li>
<li><b>Layout</b>: <b>Grid</b> (side by side), <b>Slider</b> (one product at a time with arrows) or <b>Horizontal scroll</b> (a row customers swipe).</li>
<li><b>Products to show</b>: how many products appear in the offer.</li>
</ul>
<h3>Products to recommend</h3>
<p>Choose <b>Selected products</b>, a <b>Collection</b> or <b>Product tags</b>, then search by name (or SKU for products) and click <b>Add</b>. You can also click <b>Browse</b> to use Shopify's product and collection picker.</p>
<ul>
<li>Prices and stock are read live from your store in the customer's currency.</li>
<li>Out-of-stock products are skipped automatically, and the first in-stock variant is used.</li>
<li>Turn on <b>Don't recommend products that are already in the cart</b> to avoid repeats.</li>
</ul>
{callout("info", "On the <b>checkout</b>, the button adds the product straight to the order. On the <b>Thank-you page</b> the order is already placed, so the button reads <b>Buy now</b> and opens a new checkout with the product ready.")}
<img class="figure" src="../assets/shots/01-layouts.webp" alt="Upsell offers shown as a grid, a slider and a horizontal scroll" loading="lazy">
</section>

<section id="targeting">
<h2>Targeting and conditions <span class="plan-chip">Growth+</span></h2>
<p>Under <b>When to show</b>, choose when an upsell appears:</p>
<ul>
<li><b>Anything (always show)</b></li>
<li><b>Any of these products</b> is in the cart</li>
<li><b>A product from these collections</b> is in the cart</li>
<li><b>A product with these tags</b> is in the cart</li>
</ul>
<p>Add a <b>Minimum cart subtotal</b> to show the offer only above an amount, for example a premium gift for orders over 2,000.</p>
<img class="figure" src="../assets/shots/02-targeting.webp" alt="Upsell editor with collection search and cart tag conditions" loading="lazy">
</section>

<section id="discounts">
<h2>Discounts <span class="plan-chip">Pro+</span></h2>
<p>Discounts you create in Checkout EXT are real Shopify discounts. They appear in {path("Shopify admin", "Discounts")}, follow Shopify's combination rules and show in your reports.</p>
<h3>Create a discount</h3>
<ol>
<li>Go to <b>Discounts → Create discount</b>.</li>
<li>Choose a type: <b>Amount off order</b>, <b>Amount off products</b>, <b>Free shipping</b> or <b>Buy X get Y</b>.</li>
<li>Choose <b>Discount code</b> (customers enter or apply it) or <b>Automatic</b> (applies by itself).</li>
<li>Set the value, any minimum purchase, usage limits, dates and which other discounts it can combine with.</li>
<li>Under <b>Show to customers</b>, choose where the <b>EXT Discount offers</b> block shows it: checkout (with an <b>Apply</b> button), the Thank-you page (as a next-order code), both, or nowhere.</li>
</ol>
<h3>Promote a code you already have</h3>
<p>Click <b>Promote an existing code</b>, enter the code from Shopify admin, and choose where to show it. Checkout EXT doesn't change the discount itself.</p>
<h3>Extra savings on upsell items</h3>
<p>In an upsell, set <b>Extra % off the upsell item</b>. When a customer adds that item from the offer at checkout, the discount applies automatically.</p>
{callout("tip", "If a code has a minimum purchase, customers see how much more they need to spend before they can use it.")}
<img class="figure" src="../assets/shots/03-discounts.webp" alt="Discount editor and discount offers with Apply buttons at checkout" loading="lazy">
</section>

<section id="tiers">
<h2>Spend more, save more <span class="plan-chip">Pro+</span></h2>
<p>On the <b>Discounts</b> page, turn on <b>Tiered discount</b> and add up to 5 tiers, for example 5% off over 1,000 and 10% off over 2,000. The best tier the cart reaches applies automatically, and the <b>EXT Discount offers</b> block shows customers how much more to spend for the next tier.</p>
</section>

<section id="messages">
<h2>Messages <span class="plan-chip">Premium</span></h2>
<ol>
<li>Go to <b>Messages → Create message</b>.</li>
<li>Add an optional heading and the text.</li>
<li>Choose a style: <b>Info</b>, <b>Success</b>, <b>Warning</b>, <b>Important</b> or <b>Plain text</b>.</li>
<li>Choose where it shows, optional start and end dates, and an optional minimum cart subtotal.</li>
</ol>
<p>Place the <b>EXT Message</b> block in the checkout editor where you want messages to appear.</p>
</section>

<section id="banners">
<h2>Banners <span class="plan-chip">Premium</span></h2>
<ol>
<li>Go to <b>Banners → Create banner</b>.</li>
<li>Click <b>Upload image</b>. PNG, JPG, GIF or WebP up to 5 MB; wide images around 1200 × 400 px work best. Images are saved to your Shopify Files.</li>
<li>Add <b>alt text</b> describing the image for screen readers.</li>
<li>Optionally add a heading, text and a link. Links can be a full address starting with <code>https://</code> or a page on your store such as <code>/collections/sale</code>.</li>
<li>Choose where it shows and optional start and end dates.</li>
</ol>
<img class="figure" src="../assets/shots/05-messages-banners.webp" alt="Message editor with checkout notices and an image banner" loading="lazy">
</section>

<hr>

<section id="billing">
<h2>Plans and billing</h2>
<ul>
<li>Billing is handled by Shopify and appears on your Shopify invoice, every 30 days, in USD.</li>
<li>To change plans, open <b>Plans</b> in the app and click <b>Switch</b> or <b>Manage plan</b>.</li>
<li>When you move to a smaller plan, features that aren't included stop showing at checkout right away. Your settings are kept, so they come back if you upgrade again.</li>
<li>To cancel, uninstall the app. This ends your plan; Shopify handles any final charge on your next invoice.</li>
</ul>
</section>

<section id="troubleshooting">
<h2>Troubleshooting</h2>
<h3>Blocks don't appear at checkout</h3>
<ul>
<li>Check the block is added and saved in {path("Settings", "Checkout", "Customize")}, on the right page (Checkout or Thank you).</li>
<li>Checkout-step blocks need Shopify Plus. On other plans, use the Thank-you page.</li>
<li>Make sure the offer, message or banner is <b>Active</b> and, if it has dates, that today is within them.</li>
</ul>
<h3>An upsell doesn't show</h3>
<ul>
<li>The cart may not match its conditions, or its minimum subtotal isn't reached.</li>
<li>All of its products may be out of stock or already in the cart.</li>
<li>If the block has an <b>Offer ID</b> set, it only shows that one upsell.</li>
</ul>
<h3>A discount code won't apply</h3>
<ul>
<li>Check the code's minimum purchase, dates and usage limits in {path("Shopify admin", "Discounts")}.</li>
<li>Another discount in the cart may not be allowed to combine with it.</li>
</ul>
<h3>A feature is locked</h3>
<p>It belongs to a higher plan. Open <b>Plans</b> to compare and upgrade.</p>
<p>Still stuck? <a href="../support/">Contact support</a>. Include your store's <code>.myshopify.com</code> address and a screenshot.</p>
</section>

<section id="uninstall">
<h2>Uninstall and data</h2>
<ol>
<li>Go to {path("Settings", "Apps and sales channels")}, find Checkout EXT and click <b>Uninstall</b>.</li>
<li>Remove the EXT blocks from the checkout editor if you no longer need them.</li>
</ol>
<p>Discounts the app created stay in Shopify admin until you delete them. Your Checkout EXT settings are deleted 48 hours after you uninstall, when Shopify sends the data removal request. See the <a href="../privacy/">privacy policy</a>.</p>
</section>

</article>
</div>"""

# ------------------------------------------------------------------ SUPPORT
support_body = hero("Support", "We're here to help", "Questions about setup, offers or billing? Reach us by email, phone or WhatsApp.") + f"""
<div class="container" style="padding-top:44px">
<div class="contact-grid">
  <a class="card contact-card" data-email href="#"><div class="ico">{icon("mail")}</div><b>Email</b><span class="val" data-email-text></span><small>Best for detailed questions and screenshots</small></a>
  <a class="card contact-card" data-phone href="#"><div class="ico mint">{icon("phone")}</div><b>Phone</b><span class="val" data-phone-text></span><small>Call during support hours</small></a>
  <a class="card contact-card" data-whatsapp href="#"><div class="ico">{icon("chat")}</div><b>WhatsApp</b><span class="val" data-phone-text></span><small>Quick questions and setup help</small></a>
</div>
<div class="info-row">
  <div class="card"><div class="ico">{icon("clock")}</div><h3 style="margin:14px 0 4px">Support hours</h3><p style="margin:0;color:var(--muted)"><span data-hours></span>. We reply <span data-response></span>.</p></div>
  <div class="card"><div class="ico mint">{icon("book")}</div><h3 style="margin:14px 0 4px">Help center</h3><p style="margin:0;color:var(--muted)">Step-by-step guides for every feature. <a href="../docs/">Open the help center</a></p></div>
</div>

<div class="split">
<div>
<h2 style="font-size:30px;margin:0 0 8px">Send us a message</h2>
<p style="color:var(--muted);margin:0 0 20px">Include your store's <code>.myshopify.com</code> address so we can look into it faster.</p>
<form class="form" name="support" method="POST" data-netlify="true" netlify-honeypot="company" action="../support/thanks/">
  <input type="hidden" name="form-name" value="support">
  <p class="hidden"><label>Company <input name="company"></label></p>
  <label>Your name <input name="name" autocomplete="name" required></label>
  <label>Email <input type="email" name="email" autocomplete="email" required></label>
  <label>Store address <input name="store" placeholder="your-store.myshopify.com"></label>
  <label>Topic
    <select name="topic"><option>Setup help</option><option>Upsells</option><option>Discounts</option><option>Messages or banners</option><option>Plans and billing</option><option>Report a problem</option><option>Something else</option></select>
  </label>
  <label>Message <textarea name="message" rows="6" required></textarea></label>
  <button class="btn btn-primary" type="submit" style="justify-self:start">Send message</button>
</form>
</div>
<aside class="card">
<h3 style="margin:0 0 10px">Quick answers</h3>
<ul style="padding-left:20px;margin:0;display:grid;gap:10px;color:var(--ink-2)">
<li><a href="../docs/#blocks">Blocks don't show at checkout</a></li>
<li><a href="../docs/#upsells">Create your first upsell</a></li>
<li><a href="../docs/#discounts">Show a discount code at checkout</a></li>
<li><a href="../docs/#billing">Change or cancel your plan</a></li>
<li><a href="../docs/#uninstall">Uninstall and your data</a></li>
</ul>
{callout("info", "Checkout-step blocks need Shopify Plus. Thank-you page blocks work on other plans.")}
</aside>
</div>
</div>"""

thanks_body = """<div class="container" style="text-align:center;padding:96px 24px 40px">
<img src="../../assets/img/favicon.svg" alt="" width="72" height="72" style="margin:0 auto 20px">
<h1 style="font-size:44px">Thanks, we got your message</h1>
<p style="color:var(--muted);font-size:19px">We'll reply by email <span data-response></span>.</p>
<p><a class="btn btn-primary" href="../../docs/">Browse the help center</a> <a class="btn btn-ghost" href="../../">Back to home</a></p>
</div>"""

# ------------------------------------------------------------------ PRIVACY
privacy_body = hero("Privacy policy", "Privacy policy", f"Last updated: {UPDATED}") + f"""
<div class="legal-wrap">
<div class="summary-box"><h3>In short</h3><ul>
<li>We store only what the app needs: your store details, access token and the offers you create.</li>
<li>We don't collect, store or sell your customers' personal information.</li>
<li>Your data is deleted 48 hours after you uninstall.</li>
</ul></div>

<p>This policy describes how Checkout EXT ("the app", "we", "us"), a Shopify app operated by Karan Baro, collects, uses and shares information when a merchant ("you") installs and uses the app.</p>

<h2>1. Information we collect</h2>
<p>When you install the app, we access certain information from your Shopify store through Shopify's APIs, with the permissions you approve:</p>
<table>
<tr><th>Information</th><th>Why we need it</th></tr>
<tr><td>Store domain, Shopify shop ID, Shopify plan type (for example whether it's Shopify Plus)</td><td>To identify your store and show the right features</td></tr>
<tr><td>Access token issued by Shopify</td><td>To act on your store on your behalf</td></tr>
<tr><td>Your Checkout EXT plan</td><td>To unlock the features you pay for</td></tr>
<tr><td>Products, collections, tags and discounts (read)</td><td>So you can search and choose them; we store only the IDs and names you select</td></tr>
<tr><td>Offers, messages and banners you create</td><td>To show them at checkout</td></tr>
<tr><td>Banner images you upload</td><td>Saved to your own Shopify Files, not on our servers</td></tr>
<tr><td>Messages you send to support</td><td>To answer you</td></tr>
</table>

<h2>2. Information about your customers</h2>
<p>Checkout EXT does <b>not</b> collect, store or sell personal information about your customers. The app's checkout blocks run inside Shopify's checkout, in the customer's browser. They read the items and subtotal of the cart to decide which offers to show, and nothing about the customer is sent to our servers. When a customer adds an upsell item, the app adds a hidden line-item property so its discount can apply.</p>

<h2>3. How we use information</h2>
<ul>
<li>To provide, run and improve the app</li>
<li>To check your plan and unlock the matching features</li>
<li>To respond to support requests</li>
<li>To meet legal obligations</li>
</ul>
<p>We don't use your information for advertising, and we don't sell or rent it.</p>

<h2>4. Sharing and service providers</h2>
<p>We share information only with service providers that help us run the app, under agreements that require them to protect it:</p>
<table>
<tr><th>Provider</th><th>Purpose</th></tr>
<tr><td>Shopify</td><td>Platform, billing and app data access (<a href="https://www.shopify.com/legal/privacy" rel="noopener">Shopify's privacy policy</a>)</td></tr>
<tr><td>Render</td><td>Hosting for the app and its database (Singapore region)</td></tr>
<tr><td>Netlify</td><td>Hosting for this website and support form submissions</td></tr>
</table>
<p>We may also disclose information if required by law or to protect our rights.</p>

<h2>5. Data retention and deletion</h2>
<p>We keep your data while the app is installed. When you uninstall, Shopify sends us a <code>shop/redact</code> request 48 hours later, and we permanently delete your store's data, settings and access token. We also respond to Shopify's <code>customers/data_request</code> and <code>customers/redact</code> requests; because we store no customer data, there is nothing to return or delete for individual customers. Support emails are kept only as long as needed to help you.</p>

<h2>6. Security</h2>
<p>All data is sent over encrypted HTTPS connections. Access tokens are stored in a private database, and access to our systems is limited to what's needed to run the app.</p>

<h2>7. Your rights</h2>
<p>Depending on where you live (for example the EU, UK, California or India), you may have the right to access, correct, export or delete your personal information, and to object to how it's used. Email us and we'll respond within 30 days. If you're a customer of a store that uses Checkout EXT, please contact that store, as it controls your data.</p>

<h2>8. Children</h2>
<p>The app is for businesses and isn't directed to children.</p>

<h2>9. Changes</h2>
<p>We may update this policy. We'll change the date at the top and, for important changes, let merchants know in the app.</p>

<h2>10. Contact</h2>
<p>Karan Baro, Checkout EXT<br>Email: <a data-email data-show href="#"></a><br>Phone: <a data-phone data-show href="#"></a></p>
</div>"""

# ------------------------------------------------------------------ TERMS
terms_body = hero("Terms of service", "Terms of service", f"Last updated: {UPDATED}") + f"""
<div class="legal-wrap">
<p>These terms govern your use of the Checkout EXT Shopify app and this website, operated by Karan Baro ("we", "us"). By installing or using the app you agree to them.</p>

<h2>1. The service</h2>
<p>Checkout EXT lets Shopify merchants add upsells, discounts, messages and banners to their checkout and Thank-you page. Some features depend on your Shopify plan; for example, Shopify shows app blocks on the checkout steps only for Shopify Plus stores.</p>

<h2>2. Plans and billing</h2>
<ul>
<li>Paid plans are billed by Shopify every 30 days in USD, after any free trial, and appear on your Shopify invoice.</li>
<li>You can upgrade, downgrade or cancel at any time. Changes and refunds follow Shopify's billing terms; any other refunds are at our discretion.</li>
<li>We may change prices with at least 30 days' notice in the app.</li>
</ul>

<h2>3. Your responsibilities</h2>
<ul>
<li>Keep the offers, discounts, messages and images you publish accurate and lawful, and only upload images you have the right to use.</li>
<li>Review discounts before activating them. They are real Shopify discounts and change what your customers pay.</li>
<li>Follow Shopify's terms and policies.</li>
</ul>

<h2>4. Acceptable use</h2>
<p>Don't use the app to mislead customers, to break the law, or to try to access, disrupt or reverse-engineer the service.</p>

<h2>5. Availability and changes</h2>
<p>We work to keep the app reliable, but we can't guarantee it will be uninterrupted or error-free. We may improve, change or remove features over time.</p>

<h2>6. Intellectual property</h2>
<p>The app, its design and content belong to us. You keep all rights to your store data and content.</p>

<h2>7. Limitation of liability</h2>
<p>To the extent allowed by law, the app is provided "as is", and we aren't liable for indirect or consequential losses, including lost sales or profits. Our total liability is limited to the fees you paid for the app in the three months before the claim.</p>

<h2>8. Ending use</h2>
<p>You can stop using the app at any time by uninstalling it. We may suspend access if these terms are broken. Data deletion after uninstall is described in our <a href="../privacy/">privacy policy</a>.</p>

<h2>9. Governing law</h2>
<p>These terms are governed by the laws of India.</p>

<h2>10. Contact</h2>
<p>Email <a data-email data-show href="#"></a> or call <a data-phone data-show href="#"></a>.</p>
</div>"""

pages = [
    ("docs/index.html", "Help center", "Guides for setting up Checkout EXT: install, plans, upsells, discounts, messages, banners and troubleshooting.", docs_body, "docs"),
    ("support/index.html", "Support", "Contact Checkout EXT support by email, phone or WhatsApp.", support_body, "support"),
    ("support/thanks/index.html", "Message sent", "We received your message.", thanks_body, "support"),
    ("privacy/index.html", "Privacy policy", "How Checkout EXT collects, uses and protects data.", privacy_body, ""),
    ("terms/index.html", "Terms of service", "Terms for using the Checkout EXT Shopify app.", terms_body, ""),
]
for rel, title, desc, body, active in pages:
    out = ROOT / rel
    out.parent.mkdir(parents=True, exist_ok=True)
    html = page(rel, title, desc, body, active)
    # page-hero breadcrumbs use ../ ; fix depth for nested pages
    if rel.count("/") == 2:
        html = html.replace('<a href="../">Checkout EXT</a>', '<a href="../../">Checkout EXT</a>')
    out.write_text(html)
    print("wrote", rel)
