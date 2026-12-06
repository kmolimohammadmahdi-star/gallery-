/* =====================================================================
   اسکریپت اصلی سایت — جاوااسکریپت خالص، بدون هیچ کتابخانه خارجی
   ---------------------------------------------------------------------
   بخش‌ها:
   ۱) ابزارهای کمکی و انیمیشن اسکرول
   ۲) اینستاگرام و متن پیام سفارش
   ۳) مودال سفارش (کپی پیام + رفتن به دایرکت)
   ۴) هدر، منوی موبایل و فوتر
   ۵) اسلایدر هدر (چرخش خودکار دقیقاً هر ۴ ثانیه)
   ۶) رندر کارت‌های «سبک‌های نقاشی»
   ۷) رندر صفحه اختصاصی هر سبک (style.html?slug=...)
   ===================================================================== */
(function () {
  "use strict";

  /* ---------- ۱) ابزارهای کمکی ---------- */
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  };
  var faNum = function (n) { return Number(n).toLocaleString("fa-IR"); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  /* ---------- داده‌ها ---------- */
  var SITE = window.SITE || {};
  var styles = Array.isArray(SITE.styles) ? SITE.styles : [];
  var heroSlidesData = Array.isArray(SITE.heroSlides) ? SITE.heroSlides : [];
  var HERO_INTERVAL = 4000; /* دقیقاً ۴ ثانیه — طبق مشخصات پروژه */

  var PH = {
    artistName: "نام هنرمند",
    styleTitle: "نام سبک",
    emptyCardCount: 6
  };

  var page = document.body.getAttribute("data-page") || "";

  /* ---------- انیمیشن ظاهر شدن هنگام اسکرول ---------- */
  var io = null;
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("is-visible");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });
  }
  function watchReveal(root) {
    $$("[data-reveal]", root || document).forEach(function (el) {
      if (el.classList.contains("is-visible")) return;
      if (io) io.observe(el);
      else el.classList.add("is-visible");
    });
  }

  /* ---------- توست (پیام کوتاه) ---------- */
  var toastEl = $("#toast");
  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove("is-show");
    }, 2800);
  }

  /* ---------- ۲) اینستاگرام و پیام سفارش ---------- */
  function instagramId() {
    return String(SITE.instagramId || "").trim().replace(/^@+/, "");
  }
  /* لینک رسمی دایرکت متا — چت با هنرمند را باز می‌کند */
  function dmUrl() {
    var id = instagramId();
    return id ? "https://ig.me/m/" + encodeURIComponent(id) : "";
  }
  function profileUrl() {
    var id = instagramId();
    return id ? "https://instagram.com/" + encodeURIComponent(id) : "";
  }
  /* ساخت پیام سفارش؛ اگر سبکی انتخاب نشده باشد، عبارت نمونه همان‌جا می‌ماند */
  function buildOrderMessage(styleName) {
    var tpl = String(SITE.orderMessage ||
      "سلام، من سبک {style} را برای سفارش انتخاب کردم. می‌خواهم عکس چهره خودم را با این سبک نقاشی کنید.");
    var name = (styleName || "").trim();
    return tpl.replace("{style}", name || "[نام سبک انتخاب‌شده]");
  }

  /* ---------- ۳) مودال سفارش ---------- */
  var modal = $("#orderModal");
  var lastFocus = null;

  function openOrder(styleName) {
    if (!modal) return;
    var name = (styleName || "").trim();
    var styleField = $("#orderStyleName");
    if (styleField) styleField.textContent = name || "—";
    var msgField = $("#orderMessageText");
    if (msgField) msgField.textContent = buildOrderMessage(name);

    var go = $("#orderGo");
    var url = dmUrl();
    if (go) {
      if (url) {
        go.setAttribute("href", url);
        go.removeAttribute("aria-disabled");
        go.classList.remove("is-disabled");
      } else {
        go.removeAttribute("href");
        go.setAttribute("aria-disabled", "true");
        go.classList.add("is-disabled");
      }
    }
    lastFocus = document.activeElement;
    if (typeof modal.showModal === "function") modal.showModal();
    else modal.setAttribute("open", "");
  }

  function closeOrder() {
    if (!modal) return;
    if (typeof modal.close === "function") modal.close();
    else modal.removeAttribute("open");
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  function copyText(text, btn) {
    function legacy(t) {
      var ta = document.createElement("textarea");
      ta.value = t;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    }
    function done(ok) {
      if (ok) {
        toast("متن پیام سفارش کپی شد.");
        if (btn) {
          var t = btn.textContent;
          btn.textContent = "کپی شد";
          setTimeout(function () { btn.textContent = t; }, 1600);
        }
      } else {
        toast("کپی خودکار ممکن نشد — متن را دستی انتخاب و کپی کنید.");
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { done(true); },
        function () { done(legacy(text)); }
      );
    } else {
      done(legacy(text));
    }
  }

  if (modal) {
    var closeBtn = $("#orderClose");
    if (closeBtn) closeBtn.addEventListener("click", closeOrder);
    /* کلیک روی پس‌زمینه تیره، مودال را می‌بندد */
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeOrder();
    });
    modal.addEventListener("cancel", function (e) {
      e.preventDefault();
      closeOrder();
    });
    var copyBtn = $("#orderCopy");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        var text = ($("#orderMessageText") || {}).textContent || "";
        copyText(text, this);
      });
    }
    var goBtn = $("#orderGo");
    if (goBtn) {
      goBtn.addEventListener("click", function (e) {
        if (goBtn.getAttribute("aria-disabled") === "true") {
          e.preventDefault();
          toast("اینستاگرام هنرمند هنوز متصل نشده است — شناسه را در فایل js/data.js وارد کنید.");
        }
      });
    }
  }

  /* دکمه‌های «سفارش این سبک» (در صفحه هر سبک) */
  $$("[data-order]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      openOrder(btn.getAttribute("data-style-name") || "");
    });
  });

  /* ---------- ۴) هدر، منوی موبایل و فوتر ---------- */
  var header = $("#siteHeader");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 10);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  var navToggle = $("#navToggle");
  var nav = $("#siteNav");
  function closeMenu() {
    document.body.classList.remove("menu-open");
    if (navToggle) navToggle.setAttribute("aria-expanded", "false");
  }
  if (navToggle && nav) {
    navToggle.addEventListener("click", function () {
      var open = document.body.classList.toggle("menu-open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $$("a", nav).forEach(function (a) {
      a.addEventListener("click", closeMenu);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeMenu();
    });
  }

  /* نام هنرمند در هدر، درباره و فوتر */
  $$('[data-bind="artistName"]').forEach(function (el) {
    var v = String(SITE.artistName || "").trim();
    el.textContent = v || el.getAttribute("data-placeholder") || PH.artistName;
    el.classList.toggle("is-placeholder", !v);
  });

  var footerTag = $("#footerTag");
  if (footerTag) {
    footerTag.textContent = String(SITE.tagline || "").trim() || "گالری نقاشی سفارشی";
  }

  /* لینک اینستاگرام فوتر */
  var footerInsta = $("#footerInsta");
  if (footerInsta) {
    var purl = profileUrl();
    if (purl) {
      footerInsta.setAttribute("href", purl);
      footerInsta.setAttribute("target", "_blank");
      footerInsta.setAttribute("rel", "noopener");
      footerInsta.textContent = "@" + instagramId();
    } else {
      footerInsta.removeAttribute("href");
      footerInsta.classList.add("is-disabled");
      footerInsta.textContent = "اینستاگرام";
      footerInsta.addEventListener("click", function (e) {
        e.preventDefault();
        toast("اینستاگرام هنرمند هنوز متصل نشده است.");
      });
    }
  }

  /* ردیف ایمیل فوتر */
  var email = String(SITE.email || "").trim();
  var emailRow = $("#footerEmailRow");
  if (emailRow && email) {
    emailRow.removeAttribute("hidden");
    var emailEl = $("#footerEmail");
    if (emailEl) emailEl.textContent = email;
  }

  /* اطلاعات تماس بخش «تماس با ما» */
  var contactList = $("#contactList");
  if (contactList) {
    var rows = [];
    if (email) {
      rows.push('<li>ایمیل: <a href="mailto:' + esc(email) + '" dir="ltr">' + esc(email) + "</a></li>");
    }
    var phone = String(SITE.phone || "").trim();
    if (phone) {
      rows.push('<li>تلفن: <a href="tel:' + esc(phone.replace(/\s+/g, "")) + '" dir="ltr">' + esc(phone) + "</a></li>");
    }
    var loc = String(SITE.location || "").trim();
    if (loc) {
      rows.push("<li>" + esc(loc) + "</li>");
    }
    var id = instagramId();
    if (id) {
      rows.push('<li>اینستاگرام: <a href="' + esc(profileUrl()) + '" target="_blank" rel="noopener" dir="ltr">@' + esc(id) + "</a></li>");
    }
    contactList.innerHTML = rows.length
      ? rows.join("")
      : '<li class="is-placeholder">راه‌های تماس پس از تکمیل اطلاعات در فایل js/data.js، اینجا نمایش داده می‌شود.</li>';
  }

  /* دکمه بزرگ اینستاگرام در بخش تماس */
  var contactInstaBtn = $("#contactInstaBtn");
  if (contactInstaBtn) {
    contactInstaBtn.addEventListener("click", function () {
      var url = dmUrl();
      if (url) window.open(url, "_blank", "noopener");
      else toast("اینستاگرام هنرمند هنوز متصل نشده است — شناسه را در js/data.js وارد کنید.");
    });
  }

  /* سال شمسی برای خط کپی‌رایت */
  var copyEl = $("#copyright");
  if (copyEl) {
    var year = "";
    try {
      year = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric" }).format(new Date());
    } catch (e) { year = ""; }
    var nm = String(SITE.artistName || "").trim() || PH.artistName;
    copyEl.textContent = "© " + year + " " + nm + " — تمامی حقوق محفوظ است.";
  }

  /* ---------- قاب جای‌نمای تصویر ---------- */
  var ICON_IMAGE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
  function phFrame(label) {
    return '<span class="ph-frame">' + ICON_IMAGE +
      '<span class="ph-frame__label">' + esc(label) + "</span></span>";
  }

  /* ---------- ۵) اسلایدر هدر ---------- */
  (function initHero() {
    var wrap = $("#heroSlides");
    if (!wrap) return;

    var realSlides = heroSlidesData.filter(function (s) {
      return s && String(s.image || "").trim();
    });
    var usePlaceholder = realSlides.length === 0;
    var slides = usePlaceholder ? [1, 2, 3] : realSlides;

    wrap.innerHTML = slides.map(function (s, i) {
      var active = i === 0 ? " is-active" : "";
      var label = "اسلاید " + faNum(i + 1) + " از " + faNum(slides.length);
      if (usePlaceholder) {
        return '<div class="hero__slide' + active + '" role="group" aria-roledescription="اسلاید" aria-label="' + label + '">' +
          '<div class="ph-slide ph-slide--' + (i + 1) + '">' + phFrame("محل نمایش تصویر اثر") + "</div></div>";
      }
      var title = String(s.title || "").trim();
      var cap = String(s.caption || "").trim();
      var capHtml = (title || cap)
        ? '<div class="hero__slide-cap">' +
          (title ? "<strong>" + esc(title) + "</strong>" : "") +
          (cap ? "<span>" + esc(cap) + "</span>" : "") +
          "</div>"
        : "";
      return '<div class="hero__slide' + active + '" role="group" aria-roledescription="اسلاید" aria-label="' + label + '">' +
        '<img src="' + esc(s.image) + '" alt="' + esc(s.alt || title || "") + '" decoding="async">' + capHtml + "</div>";
    }).join("");

    var slideEls = $$(".hero__slide", wrap);
    var dotsWrap = $("#heroDots");
    var curEl = $("#heroCurrent");
    var totEl = $("#heroTotal");
    var current = 0;
    var timer = null;

    if (totEl) totEl.textContent = faNum(slideEls.length);

    if (dotsWrap) {
      dotsWrap.innerHTML = slideEls.map(function (_, i) {
        return '<button type="button" class="hero__dot' + (i === 0 ? " is-active" : "") +
          '" aria-label="رفتن به اسلاید ' + faNum(i + 1) + '" data-i="' + i + '"></button>';
      }).join("");
      $$("button", dotsWrap).forEach(function (b) {
        b.addEventListener("click", function () {
          go(Number(b.getAttribute("data-i")));
          play();
        });
      });
    }

    function go(i) {
      if (!slideEls.length) return;
      current = ((i % slideEls.length) + slideEls.length) % slideEls.length;
      slideEls.forEach(function (el, idx) {
        el.classList.toggle("is-active", idx === current);
      });
      if (dotsWrap) {
        $$("button", dotsWrap).forEach(function (b, idx) {
          b.classList.toggle("is-active", idx === current);
        });
      }
      if (curEl) curEl.textContent = faNum(current + 1);
    }
    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
    }
    /* چرخش خودکار — دقیقاً هر ۴۰۰۰ میلی‌ثانیه */
    function play() {
      if (slideEls.length < 2 || timer) return;
      timer = setInterval(function () { go(current + 1); }, HERO_INTERVAL);
    }

    var prev = $("#heroPrev");
    var next = $("#heroNext");
    if (prev) prev.addEventListener("click", function () { go(current - 1); play(); });
    if (next) next.addEventListener("click", function () { go(current + 1); play(); });

    /* توقف موقت روی هاور/فوکوس و در تب غیرفعال */
    var slider = $("#heroSlider");
    if (slider) {
      slider.addEventListener("mouseenter", stop);
      slider.addEventListener("mouseleave", play);
      slider.addEventListener("focusin", stop);
      slider.addEventListener("focusout", play);
      slider.addEventListener("keydown", function (e) {
        if (e.key === "ArrowLeft") { go(current + 1); play(); }
        if (e.key === "ArrowRight") { go(current - 1); play(); }
      });
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop(); else play();
    });

    /* کشیدن با انگشت — در RTL کشیدن به سمت راست یعنی اسلاید بعدی */
    if (slider && "PointerEvent" in window) {
      var startX = 0, startY = 0, dragging = false;
      slider.addEventListener("pointerdown", function (e) {
        startX = e.clientX; startY = e.clientY; dragging = true;
      });
      window.addEventListener("pointerup", function (e) {
        if (!dragging) return;
        dragging = false;
        var dx = e.clientX - startX;
        var dy = e.clientY - startY;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
          if (dx > 0) go(current + 1); else go(current - 1);
          play();
        }
      });
    }

    play();
  })();

  /* ---------- ۶) کارت‌های «سبک‌های نقاشی» در صفحه اصلی ---------- */
  (function renderStyles() {
    var grid = $("#stylesGrid");
    if (!grid) return;

    var cards = styles.filter(function (s) { return s; });
    var html = [];

    if (!cards.length) {
      /* حالت اولیه: هیچ سبکی ثبت نشده — چند کارت جای‌نمای خالی و زیبا */
      for (var i = 0; i < PH.emptyCardCount; i++) {
        html.push(
          '<article class="style-card style-card--empty">' +
          '<a class="style-card__media" href="style.html" aria-label="نمونه‌ی قالب صفحه‌ی سبک">' +
          phFrame("محل تصویر اثر") + "</a>" +
          '<div class="style-card__body">' +
          '<h3 class="style-card__title is-placeholder">نام سبک</h3>' +
          '<p class="style-card__desc is-placeholder">توضیح کوتاه این سبک پس از افزودن آن در فایل js/data.js اینجا نمایش داده می‌شود.</p>' +
          '<a class="btn btn--outline btn--sm" href="style.html">مشاهده سبک</a>' +
          "</div></article>"
        );
      }
    } else {
      cards.forEach(function (s, i) {
        var slug = String(s.slug || "").trim();
        var title = String(s.title || "").trim();
        var href = "style.html?slug=" + encodeURIComponent(slug);
        var media = String(s.image || "").trim()
          ? '<img src="' + esc(s.image) + '" alt="' + esc(s.alt || title) + '" loading="lazy" decoding="async">'
          : phFrame("محل تصویر اثر");
        html.push(
          '<article class="style-card" data-reveal style="transition-delay:' + (i % 3) * 80 + 'ms">' +
          '<a class="style-card__media" href="' + esc(href) + '" aria-label="مشاهده سبک ' + esc(title || "سبک") + '">' + media + "</a>" +
          '<div class="style-card__body">' +
          '<h3 class="style-card__title' + (title ? "" : " is-placeholder") + '">' + esc(title || "نام سبک") + "</h3>" +
          '<p class="style-card__desc' + (s.description ? "" : " is-placeholder") + '">' +
          esc(s.description || "توضیح کوتاه این سبک پس از افزودن آن در فایل js/data.js اینجا نمایش داده می‌شود.") + "</p>" +
          '<a class="btn btn--outline btn--sm" href="' + esc(href) + '">مشاهده سبک</a>' +
          "</div></article>"
        );
      });
    }

    grid.innerHTML = html.join("");
    watchReveal(grid);
  })();

  /* ---------- ۷) صفحه اختصاصی سبک (style.html?slug=...) ---------- */
  (function initStylePage() {
    if (page !== "style") return;

    var params = new URLSearchParams(location.search);
    var slug = String(params.get("slug") || "").trim();
    var style = null;
    for (var i = 0; i < styles.length; i++) {
      if (styles[i] && String(styles[i].slug || "").trim() === slug) { style = styles[i]; break; }
    }

    var title = style ? String(style.title || "").trim() : "";
    var desc = style ? String(style.description || "").trim() : "";

    if (title) document.title = title + " | گالری نقاشی";

    var crumb = $("#crumbName");
    if (crumb) crumb.textContent = title || PH.styleTitle;

    var h1 = $("#styleTitle");
    if (h1) {
      h1.textContent = title || PH.styleTitle;
      h1.classList.toggle("is-placeholder", !title);
    }

    var media = $("#styleMedia");
    if (media) {
      media.innerHTML = (style && String(style.image || "").trim())
        ? '<img src="' + esc(style.image) + '" alt="' + esc(style.alt || title) + '">'
        : phFrame("تصویر شاخص سبک");
    }

    var descBox = $("#styleDesc");
    if (descBox) {
      descBox.innerHTML = desc
        ? "<p>" + esc(desc) + "</p>"
        : '<div class="ph-lines" aria-label="محل توضیحات سبک"><span></span><span></span><span></span><span></span></div>';
    }

    /* نام سبک برای دکمه‌های سفارش همین صفحه */
    $$("[data-order]").forEach(function (b) {
      b.setAttribute("data-style-name", title);
    });

    /* گالری نمونه‌های بیشتر */
    var ggrid = $("#styleGallery");
    if (ggrid) {
      var shots = (style && Array.isArray(style.gallery)
        ? style.gallery : []).filter(function (g) {
          return String(g || "").trim();
        });
      var items = shots.length ? shots : [null, null, null];
      ggrid.innerHTML = items.slice(0, 6).map(function (g, i) {
        var delay = (i % 3) * 80;
        if (g) {
          return '<figure class="gitem" data-reveal style="transition-delay:' + delay + 'ms">' +
            '<img src="' + esc(g) + '" alt="' + esc((title || "سبک") + " — نمونه " + faNum(i + 1)) + '" loading="lazy"></figure>';
        }
        return '<figure class="gitem" data-reveal style="transition-delay:' + delay + 'ms">' + phFrame("نمونه اثر") + "</figure>";
      }).join("");
    }

    watchReveal(document);
  })();

  /* راه‌اندازی نهایی انیمیشن‌ها برای بخش‌های ثابت صفحه */
  watchReveal(document);
})();
