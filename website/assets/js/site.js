(function () {
  var cfg = window.CHECKOUT_EXT || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (t) { var d = document.createElement("div"); d.textContent = t == null ? "" : String(t); return d.innerHTML; };

  // ---------- header ----------
  var header = $(".site-header");
  var onScroll = function () { if (header) header.classList.toggle("scrolled", window.scrollY > 8); };
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  var menuBtn = $(".menu-btn"), links = $(".nav-links");
  if (menuBtn && links) {
    menuBtn.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $$("a", links).forEach(function (a) { a.addEventListener("click", function () { links.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }); });
  }

  // ---------- install buttons + contact ----------
  $$("[data-install]").forEach(function (a) {
    if (cfg.installUrl) { a.href = cfg.installUrl; a.target = "_blank"; a.rel = "noopener"; }
    else {
      a.href = a.getAttribute("data-fallback") || "#pricing";
      var label = a.querySelector("[data-label]");
      if (label && a.hasAttribute("data-soon")) label.textContent = "Coming soon to Shopify";
    }
  });
  $$("[data-email]").forEach(function (a) { a.href = "mailto:" + cfg.email; if (a.hasAttribute("data-show")) a.textContent = cfg.email; });
  $$("[data-whatsapp]").forEach(function (a) { a.href = cfg.whatsapp; a.target = "_blank"; a.rel = "noopener"; });
  $$("[data-phone]").forEach(function (a) { a.href = "tel:" + cfg.phone; if (a.hasAttribute("data-show")) a.textContent = cfg.phoneDisplay; });
  $$("[data-email-text]").forEach(function (n) { n.textContent = cfg.email; });
  $$("[data-phone-text]").forEach(function (n) { n.textContent = cfg.phoneDisplay; });
  $$("[data-hours]").forEach(function (n) { n.textContent = cfg.supportHours; });
  $$("[data-response]").forEach(function (n) { n.textContent = cfg.responseTime; });
  $$("[data-year]").forEach(function (n) { n.textContent = new Date().getFullYear(); });

  // ---------- YouTube ----------
  function youtubeId(url) {
    if (!url) return "";
    var m = String(url).match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([A-Za-z0-9_-]{11})/);
    if (m) return m[1];
    return /^[A-Za-z0-9_-]{11}$/.test(url) ? url : "";
  }
  function videoBlock(url, title, poster) {
    var id = youtubeId(url);
    var box = document.createElement("div");
    box.className = "video";
    var img = poster || (id ? "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg" : "assets/shots/feature.webp");
    box.innerHTML =
      '<button class="poster" type="button" aria-label="Play video: ' + esc(title || "Checkout EXT demo") + '" style="background-image:url(\'' + img + '\')">' +
      '<span class="play"><svg width="30" height="30" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></span>' +
      (id ? "" : '<span class="soon">Demo video coming soon</span>') + "</button>";
    if (id) {
      box.querySelector("button").addEventListener("click", function () {
        box.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0" title="' + esc(title || "Checkout EXT demo") +
          '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>';
      });
    } else {
      box.querySelector("button").disabled = true;
    }
    return box;
  }
  var demo = $("#demo-video");
  if (demo) demo.appendChild(videoBlock(cfg.demoVideo, "Checkout EXT demo", youtubeId(cfg.demoVideo) ? "" : "assets/shots/feature.webp"));
  var list = $("#video-list");
  if (list && Array.isArray(cfg.videos)) {
    cfg.videos.forEach(function (v) {
      if (!youtubeId(v.youtube)) return;
      var wrap = document.createElement("div");
      wrap.appendChild(videoBlock(v.youtube, v.title));
      var h = document.createElement("h3"); h.textContent = v.title || ""; wrap.appendChild(h);
      list.appendChild(wrap);
    });
  }

  // ---------- gallery + lightbox ----------
  var gal = $("#gallery"), lb = $("#lightbox");
  if (gal && Array.isArray(cfg.gallery)) {
    cfg.gallery.forEach(function (g) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "shot reveal" + (g.tall ? " tall" : "");
      b.innerHTML = '<img loading="lazy" src="' + esc(g.src) + '" alt="' + esc(g.title) + '"><b>' + esc(g.title) + "</b><small>" + esc(g.caption || "") + "</small>";
      b.addEventListener("click", function () {
        if (!lb || !lb.showModal) { window.open(g.src, "_blank"); return; }
        $("img", lb).src = g.src; $("img", lb).alt = g.title || ""; $("p", lb).textContent = g.caption || g.title || "";
        lb.showModal();
      });
      gal.appendChild(b);
    });
  }
  if (lb) {
    $(".lb-close", lb).addEventListener("click", function () { lb.close(); });
    lb.addEventListener("click", function (e) { if (e.target === lb) lb.close(); });
  }

  // ---------- layout demo ----------
  var products = [["Ginger chai", "$9.00", "c1"], ["Green tea", "$11.00", "c2"], ["Tea mug", "$14.00", "c3"], ["Honey sticks", "$6.50", "c4"], ["Rose tea", "$12.00", "c5"]];
  var card = function (p) {
    return '<div class="p"><div class="img ' + p[2] + '"></div><b>' + p[0] + "</b><small>" + p[1] + '</small><button class="add" type="button">Add</button></div>';
  };
  var stage = $("#demo-stage"), slide = 0;
  function render(layout) {
    if (!stage) return;
    if (layout === "grid") stage.innerHTML = '<div class="d-grid">' + products.slice(0, 2).map(card).join("") + "</div>";
    else if (layout === "scroll") stage.innerHTML = '<div class="d-scroll" tabindex="0" aria-label="Scrollable products">' + products.map(card).join("") + "</div>";
    else {
      stage.innerHTML = '<div class="slider"><button class="arrow" type="button" aria-label="Previous product">‹</button><div id="slide">' + card(products[slide]) +
        '</div><button class="arrow" type="button" aria-label="Next product">›</button></div><div class="dots">' +
        products.map(function (_, i) { return '<i class="' + (i === slide ? "on" : "") + '"></i>'; }).join("") + "</div>";
      var arrows = $$(".arrow", stage);
      arrows[0].onclick = function () { slide = (slide + products.length - 1) % products.length; render("slider"); };
      arrows[1].onclick = function () { slide = (slide + 1) % products.length; render("slider"); };
    }
    $$(".add", stage).forEach(function (b) {
      b.onclick = function () { var on = b.classList.toggle("added"); b.textContent = on ? "Added ✓" : "Add"; };
    });
  }
  $$(".tabs button").forEach(function (t) {
    t.addEventListener("click", function () {
      $$(".tabs button").forEach(function (x) { x.setAttribute("aria-selected", x === t ? "true" : "false"); });
      render(t.getAttribute("data-layout"));
    });
  });
  render("grid");

  // ---------- docs: highlight the section in view ----------
  var tocLinks = $$(".toc a[href^='#']");
  if (tocLinks.length && "IntersectionObserver" in window) {
    var byId = {};
    tocLinks.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && byId[e.target.id]) {
          tocLinks.forEach(function (a) { a.classList.remove("active"); });
          byId[e.target.id].classList.add("active");
        }
      });
    }, { rootMargin: "-20% 0px -70% 0px" });
    Object.keys(byId).forEach(function (id) { var el = document.getElementById(id); if (el) spy.observe(el); });
  }

  // ---------- reveal on scroll ----------
  var items = $$(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    items.forEach(function (i) { io.observe(i); });
  } else items.forEach(function (i) { i.classList.add("in"); });
})();
