/* =====================================================================
   منطق تعاملی گالری — بدون هیچ کتابخانه‌ای
   منو، اسلایدر ۴ ثانیه‌ای، ساخت کارت سبک‌ها از config،
   سیستم سفارش اینستاگرام (کپی متن آماده + رفتن به دایرکت)،
   انیمیشن‌های اسکرول و صفحهٔ اختصاصی هر سبک.
   ===================================================================== */
(function () {
  "use strict";

  var CFG = window.SITE_CONFIG || {};

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  function faNum(n) {
    var map = { "0": "۰", "1": "۱", "2": "۲", "3": "۳", "4": "۴", "5": "۵", "6": "۶", "7": "۷", "8": "۸", "9": "۹" };
    return String(n).replace(/[0-9]/g, function (d) { return map[d]; });
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function findStyle(slug) {
    var list = CFG.styles || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].slug === slug) return list[i];
    }
    return null;
  }

  /* ----------------------------------------------------------------
     SVG جای‌نگه‌دار هنری (ماه، چرخان و ستاره) برای قاب‌های خالی
     ---------------------------------------------------------------- */
  var phId = 0;
  function phArt() {
    phId++;
    var g = "phg" + phId;
    return '<svg class="ph-art" viewBox="0 0 150 96" aria-hidden="true">' +
      '<defs><linearGradient id="' + g + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#f2da92"/><stop offset="1" stop-color="#b9923c"/>' +
      '</linearGradient></defs>' +
      '<g fill="none" stroke="url(#' + g + ')" stroke-width="2" stroke-linecap="round">' +
      '<path d="M88 58c10-5 23-3 31 6" opacity=".65"/>' +
      '<path d="M92 46c8-9 20-12 32-8" opacity=".85"/>' +
      '<path d="M28 68c8-2 15 2 19 9" opacity=".55"/>' +
      '<path d="M58 24c11-6 25-6 35 2" opacity=".8"/>' +
      '</g>' +
      '<circle cx="44" cy="38" r="11" fill="url(#' + g + ')" opacity=".92"/>' +
      '<path d="M118 12l1.6 4.6 4.6 1.6-4.6 1.6-1.6 4.6-1.6-4.6-4.6-1.6 4.6-1.6z" fill="url(#' + g + ')"/>' +
      '<g fill="#e9d8a6"><circle cx="128" cy="52" r="1.8"/><circle cx="100" cy="18" r="1.6"/><circle cx="20" cy="52" r="1.7"/><circle cx="64" cy="76" r="1.4"/></g>' +
      '</svg>';
  }

  /* ----------------------------------------------------------------
     پیام‌ها و سیستم سفارش اینستاگرام
     ---------------------------------------------------------------- */
  function orderMessage(styleName) {
    if (styleName) {
      return "سلام، من سبک «" + styleName + "» را برای سفارش انتخاب کردم. می‌خواهم عکس چهره خودم را با این سبک نقاشی کنید.";
    }
    return "سلام، می‌خواهم برای سفارش یک نقاشی اختصاصی از عکس چهره‌ام با شما صحبت کنم.";
  }

  function dmUrl() {
    var id = (CFG.instagramId || "").replace(/^@/, "").trim();
    return id ? "https://ig.me/m/" + encodeURIComponent(id) : "";
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        if (document.execCommand("copy")) resolve();
        else reject(new Error("copy failed"));
      } catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  }

  var toastEl, toastTimer;
  function toast(msg, ms) {
    toastEl = toastEl || $("#toast");
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, ms || 4200);
  }

  var modal, modalMsg, modalDm, modalCopy;
  function openModal(msg, url) {
    modal = modal || $("#orderModal");
    if (!modal) return;
    modalMsg = modalMsg || $("#orderMessage");
    modalDm = modalDm || $("#openDm");
    modalCopy = modalCopy || $("#copyOrder");
    modalMsg.value = msg;
    if (url) {
      modalDm.href = url;
      modalDm.style.display = "";
    } else {
      modalDm.style.display = "none";
    }
    modal.hidden = false;
    document.body.classList.add("modal-open");
  }
  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("modal-open");
  }

  function orderFlow(styleName) {
    var url = dmUrl();
    var msg = orderMessage(styleName);
    if (!url) {
      toast("اینستاگرام هنرمند به‌زودی فعال می‌شود؛ متن سفارش شما از همین حالا آماده است.");
      openModal(msg, "");
      return;
    }
    copyText(msg).then(function () {
      toast("متن سفارش کپی شد؛ در پنجرهٔ دایرکت بفرستید و عکس چهره‌تان را پیوست کنید.");
      window.open(url, "_blank", "noopener");
    }).catch(function () {
      openModal(msg, url);
      toast("متن سفارش آماده است؛ آن را کپی کنید و در دایرکت اینستاگرام بفرستید.");
    });
  }

  /* ----------------------------------------------------------------
     رویدادهای سراسری (دکمه‌های سفارش، اینستاگرام، مودال)
     ---------------------------------------------------------------- */
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-order-style]");
    if (t) {
      e.preventDefault();
      var st = findStyle(t.getAttribute("data-order-style"));
      orderFlow(st && (st.name || "").trim() ? st.name.trim() : "");
      return;
    }
    var g = e.target.closest("[data-order-generic]");
    if (g) {
      e.preventDefault();
      orderFlow("");
      return;
    }
    var ig = e.target.closest("[data-ig-link]");
    if (ig) {
      var u = dmUrl();
      if (!u) {
        e.preventDefault();
        toast("شناسهٔ اینستاگرام هنوز در فایل js/config.js تنظیم نشده است.");
      } else if (ig.getAttribute("href") !== u) {
        ig.setAttribute("href", u);
        ig.setAttribute("target", "_blank");
        ig.setAttribute("rel", "noopener");
      }
      return;
    }
    var c = e.target.closest("[data-close-modal]");
    if (c) { closeModal(); return; }
    if (e.target.closest("#copyOrder") && modalMsg) {
      copyText(modalMsg.value).then(function () {
        toast("متن کپی شد؛ حالا در دایرکت اینستاگرام بفرستید.");
      }).catch(function () {
        modalMsg.focus();
        modalMsg.select();
      });
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeModal();
  });

  /* ----------------------------------------------------------------
     جای‌گذاری اطلاعات هنرمند از config
     ---------------------------------------------------------------- */
  function fillArtistInfo() {
    var name = (CFG.artistName || "").trim();
    $$("[data-artist-name]").forEach(function (el) {
      el.textContent = name || el.getAttribute("data-ph") || "نام هنرمند";
      el.classList.toggle("is-ph", !name);
    });
    var tag = (CFG.tagline || "").trim();
    $$("[data-artist-tagline]").forEach(function (el) {
      el.textContent = tag || el.getAttribute("data-ph") || "گالری نقاشی اختصاصی";
      el.classList.toggle("is-ph", !tag);
    });
    $$("[data-email]").forEach(function (el) {
      var v = (CFG.email || "").trim();
      el.textContent = v || "به‌زودی";
      if (v) el.setAttribute("dir", "ltr");
    });
    $$("[data-phone]").forEach(function (el) {
      var v = (CFG.phone || "").trim();
      el.textContent = v ? faNum(v) : "به‌زودی";
      if (v) el.setAttribute("dir", "ltr");
    });
    var y = $("#year");
    if (y) y.textContent = faNum(new Date().getFullYear());
  }

  /* ----------------------------------------------------------------
     هدر و منوی موبایل
     ---------------------------------------------------------------- */
  function initHeader() {
    var header = $("#siteHeader");
    var floatIg = $("#floatIg");
    function onScroll() {
      if (header) header.classList.toggle("scrolled", window.scrollY > 30);
      if (floatIg) floatIg.classList.toggle("show", window.scrollY > 480);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    var toggle = $("#navToggle"), nav = $("#mainNav");
    if (!toggle || !nav) return;
    function closeNav() {
      document.body.classList.remove("nav-open");
      toggle.setAttribute("aria-expanded", "false");
    }
    toggle.addEventListener("click", function () {
      var open = document.body.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) {
      if (e.target === nav || e.target.closest("a")) closeNav();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeNav();
    });
  }

  /* ----------------------------------------------------------------
     هایلایت لینک فعال منو در صفحهٔ اصلی
     ---------------------------------------------------------------- */
  function initActiveNav() {
    var links = $$("#mainNav a[href^='#']");
    if (!links.length || !("IntersectionObserver" in window)) return;
    var map = {};
    links.forEach(function (a) {
      var id = a.getAttribute("href").slice(1);
      var sec = document.getElementById(id);
      if (sec) map[id] = a;
    });
    var ob = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove("active"); });
        if (map[en.target.id]) map[en.target.id].classList.add("active");
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    Object.keys(map).forEach(function (id) { ob.observe(document.getElementById(id)); });
  }

  /* ----------------------------------------------------------------
     اسلایدر اصلی — دقیقاً هر ۴ ثانیه
     ---------------------------------------------------------------- */
  function initCarousel() {
    var root = $("#heroCarousel");
    if (!root) return;
    var track = $("#carouselTrack");
    var dots = $("#carouselDots");
    var plaque = $("#carouselPlaque");
    if (!track || !dots) return;

    var cfgCar = CFG.carousel || {};
    var slides = cfgCar.slides && cfgCar.slides.length ? cfgCar.slides : [{ image: "", caption: "" }];
    var interval = typeof cfgCar.interval === "number" && cfgCar.interval > 800 ? cfgCar.interval : 4000;

    var idx = 0, timer = 0, inView = true, hovered = false;

    slides.forEach(function (s, i) {
      var fig = document.createElement("figure");
      fig.className = "slide";
      var img = (s.image || "").trim();
      var cap = (s.caption || "").trim();
      if (img) {
        fig.innerHTML = '<div class="mframe"><div class="mframe-inner is-photo">' +
          '<img src="' + esc(img) + '" alt="' + esc(cap || "تابلوی گالری") + '" loading="eager">' +
          '</div></div>';
      } else {
        fig.innerHTML = '<div class="mframe"><div class="mframe-inner slide-ph">' + phArt() +
          '<p class="ph-title">تصویر تابلو</p>' +
          '<p class="ph-hint">assets/img/hero</p>' +
          '</div></div>';
      }
      track.appendChild(fig);

      var d = document.createElement("button");
      d.className = "dot";
      d.type = "button";
      d.setAttribute("aria-label", "نمایش اسلاید " + faNum(i + 1));
      d.addEventListener("click", function () { go(i); restart(); });
      dots.appendChild(d);
    });

    var slideEls = $$(".slide", track);
    var dotEls = $$(".dot", dots);

    function render() {
      slideEls.forEach(function (el, i) { el.classList.toggle("active", i === idx); });
      dotEls.forEach(function (el, i) { el.classList.toggle("active", i === idx); });
      if (plaque) {
        var cap = slides[idx] && (slides[idx].caption || "").trim();
        plaque.textContent = cap || "قاب خالی — اینجا میزبان تابلوهای شماست";
      }
    }
    function go(i) { idx = (i + slides.length) % slides.length; render(); }
    function next() { go(idx + 1); }
    function prev() { go(idx - 1); }
    function restart() {
      clearInterval(timer);
      timer = setInterval(function () {
        if (inView && !hovered && !document.hidden) next();
      }, interval);
    }

    var nBtn = $(".carousel-arrow.next", root);
    var pBtn = $(".carousel-arrow.prev", root);
    if (nBtn) nBtn.addEventListener("click", function () { next(); restart(); });
    if (pBtn) pBtn.addEventListener("click", function () { prev(); restart(); });

    root.addEventListener("mouseenter", function () { hovered = true; });
    root.addEventListener("mouseleave", function () { hovered = false; });

    // سوایپ لمسی
    var sx = 0, sy = 0, down = false;
    track.addEventListener("pointerdown", function (e) { down = true; sx = e.clientX; sy = e.clientY; });
    window.addEventListener("pointerup", function (e) {
      if (!down) return;
      down = false;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) next(); else prev();
        restart();
      }
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        inView = en[0].isIntersecting;
      }, { threshold: 0.15 }).observe(root);
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) clearInterval(timer);
      else restart();
    });

    render();
    restart();
  }

  /* ----------------------------------------------------------------
     ساخت کارت‌های سبک‌ها از config
     ---------------------------------------------------------------- */
  function renderStyles() {
    var grid = $("#stylesGrid");
    if (!grid) return;
    var styles = CFG.styles || [];
    if (!styles.length) {
      grid.innerHTML = '<p class="empty-note panel">هنوز سبکی ثبت نشده است؛ فایل js/config.js را باز کنید و در بخش styles سبک‌ها را اضافه کنید.</p>';
      return;
    }
    grid.innerHTML = styles.map(function (s, i) {
      var name = (s.name || "").trim();
      var img = (s.image || "").trim();
      var desc = (s.description || "").trim();
      var href = "style.html?style=" + encodeURIComponent(s.slug);
      var media = img
        ? '<img src="' + esc(img) + '" alt="' + esc(name || "نمونهٔ سبک نقاشی") + '" loading="lazy">'
        : '<div class="slide-ph">' + phArt() +
            '<p class="ph-title">تصویر نمونهٔ سبک</p>' +
            '<p class="ph-hint">assets/img/styles</p>' +
          '</div>';
      return '<article class="style-card panel reveal" style="transition-delay:' + (i % 3) * 90 + 'ms">' +
        '<a class="style-media mframe" href="' + href + '">' +
          '<div class="mframe-inner">' + media + '</div>' +
        '</a>' +
        '<div class="style-body">' +
          '<h3 class="style-name' + (name ? "" : " is-ph") + '">' + esc(name || "نام سبک") + '</h3>' +
          (desc ? '<p class="style-desc">' + esc(desc) + '</p>' : '') +
          '<div class="style-actions">' +
            '<a class="btn btn-ghost btn-sm" href="' + href + '">مشاهدهٔ سبک</a>' +
            '<button class="btn btn-gold btn-sm" type="button" data-order-style="' + esc(s.slug) + '">سفارش این سبک</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join("");
  }

  /* ----------------------------------------------------------------
     انیمیشن ظهور هنگام اسکرول
     ---------------------------------------------------------------- */
  function initReveal() {
    var els = $$(".reveal");
    if (!els.length) return;
    if (!("IntersectionObserver" in window)) {
      els.forEach(function (e) { e.classList.add("in"); });
      return;
    }
    var ob = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          ob.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    els.forEach(function (e) { ob.observe(e); });
  }

  /* ----------------------------------------------------------------
     صفحهٔ اختصاصی سبک (style.html?style=slug)
     ---------------------------------------------------------------- */
  function initStylePage() {
    if (document.body.getAttribute("data-page") !== "style") return;

    var params = new URLSearchParams(location.search);
    var slug = params.get("style") || "";
    var st = findStyle(slug);

    var content = $("#styleContent");
    var missing = $("#styleMissing");
    if (!st) {
      if (content) content.hidden = true;
      if (missing) missing.hidden = false;
      document.title = "سبک پیدا نشد | گالری نقاشی";
      return;
    }

    var name = (st.name || "").trim();
    var img = (st.image || "").trim();
    var desc = (st.description || "").trim();

    document.title = (name ? name + " | " : "") + "گالری نقاشی";
    var md = document.querySelector('meta[name="description"]');
    if (md && desc) md.setAttribute("content", desc.slice(0, 150));

    // نام
    var titleEl = $("#styleTitle");
    if (titleEl) {
      titleEl.textContent = name || "نام سبک";
      titleEl.classList.toggle("is-ph", !name);
    }
    var crumbEl = $("#crumbName");
    if (crumbEl) crumbEl.textContent = name || "نام سبک";

    // تصویر اصلی
    var media = $("#styleMedia");
    if (media) {
      media.innerHTML = img
        ? '<div class="mframe"><div class="mframe-inner is-photo"><img src="' + esc(img) + '" alt="' + esc(name || "نمونهٔ سبک") + '"></div></div>'
        : '<div class="mframe"><div class="mframe-inner slide-ph">' + phArt() +
            '<p class="ph-title">تصویر نمونهٔ سبک</p>' +
            '<p class="ph-hint">assets/img/styles</p>' +
          '</div></div>';
    }

    // توضیحات
    var descEl = $("#styleDesc");
    if (descEl) {
      if (desc) {
        descEl.innerHTML = desc.split(/\n+/).map(function (p) {
          return "<p>" + esc(p) + "</p>";
        }).join("");
        descEl.classList.remove("ph-note");
      } else {
        descEl.innerHTML = "<p>توضیح کامل این سبک به‌زودی اینجا نوشته می‌شود؛ برای افزودن، فیلد description را در فایل js/config.js تکمیل کنید.</p>";
        descEl.classList.add("ph-note");
      }
    }

    // دکمهٔ سفارش
    var orderBtn = $("#orderBtn");
    if (orderBtn) orderBtn.setAttribute("data-order-style", st.slug);

    // نمونه‌های بیشتر
    var ex = $("#examplesGrid");
    if (ex) {
      var items = (st.examples || []).filter(function (p) { return (p || "").trim(); });
      if (!items.length) {
        items = ["", "", ""];
      }
      ex.innerHTML = items.map(function (p) {
        var frame = '<div class="mframe"><div class="mframe-inner">';
        frame += p
          ? '<img src="' + esc(p) + '" alt="نمونهٔ بیشتر سبک ' + esc(name || "") + '" loading="lazy">'
          : '<div class="slide-ph">' + phArt() + '<p class="ph-title">نمونهٔ دیگر</p><p class="ph-hint">assets/img/styles</p></div>';
        frame += '</div></div>';
        return '<figure class="example-item">' + frame + '</figure>';
      }).join("");
    }

    // سبک‌های دیگر
    var chips = $("#otherStyles");
    if (chips) {
      var others = (CFG.styles || []).filter(function (s) { return s.slug !== st.slug; });
      chips.innerHTML = others.map(function (s) {
        var n = (s.name || "").trim() || "نام سبک";
        return '<a class="chip' + ((s.name || "").trim() ? "" : " is-ph") +
          '" href="style.html?style=' + encodeURIComponent(s.slug) + '">' + esc(n) + '</a>';
      }).join("");
    }
  }

  /* ----------------------------------------------------------------
     شروع
     ---------------------------------------------------------------- */
  fillArtistInfo();
  initHeader();
  initActiveNav();
  renderStyles();
  initCarousel();
  initReveal();
  initStylePage();
})();
