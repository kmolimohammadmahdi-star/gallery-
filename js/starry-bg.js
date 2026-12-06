/* =====================================================================
   پس‌زمینهٔ زندهٔ «شبِ پرستاره» — الهام از شاهکار ونگوگ
   دو لایهٔ بوم روی هم:
     ۱) لایهٔ نقاشی ثابت: آسمان، چرخان‌های نقاشی‌شده، ماه هلالی،
        تپه‌ها، روستا با پنجره‌های روشن و سروِ شعله‌ور
     ۲) لایهٔ زنده: ضربه‌های قلم‌موی چرخان، ستاره‌های چشمک‌زن،
        هالهٔ نفس‌کشندهٔ ماه و شهاب‌سنگ‌های گاه‌به‌گاه
   بدون هیچ وابستگی؛ فقط این فایل را بعد از config.js صدا بزنید.
   ===================================================================== */
(function () {
  "use strict";
  if (window.__starryNightBG) return;
  window.__starryNightBG = true;

  var CFG = (window.SITE_CONFIG && window.SITE_CONFIG.background) || {};
  var SPEED = typeof CFG.speed === "number" ? CFG.speed : 1;
  var DENSITY = typeof CFG.density === "number" ? CFG.density : 1;
  var SHOOTING = CFG.shootingStars !== false;
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- ساخت دو بوم لایه‌ای ---------------------------------------- */
  var paintCv = document.createElement("canvas");
  var liveCv = document.createElement("canvas");
  paintCv.className = "sky-canvas sky-canvas--paint";
  liveCv.className = "sky-canvas sky-canvas--live";
  paintCv.setAttribute("aria-hidden", "true");
  liveCv.setAttribute("aria-hidden", "true");
  document.body.appendChild(paintCv);
  document.body.appendChild(liveCv);

  var pctx = paintCv.getContext("2d");
  var ctx = liveCv.getContext("2d");

  var W = 0, H = 0, DPR = 1;
  var time = 0, last = performance.now(), raf = 0;
  var nextMeteor = 2600;
  var TAU = Math.PI * 2;

  function R(a, b) { return a + Math.random() * (b - a); }

  /* ---- صحنه -------------------------------------------------------- */
  var moon, vortices, twinkles, dust, meteors, hills, cypress, baseStars, dashes;

  function vortexPos(v, t) {
    return {
      x: v.bx + Math.sin(t * 0.000055 * SPEED + v.ph) * 30 + Math.cos(t * 0.000041 * SPEED + v.ph * 2) * 14,
      y: v.by + Math.cos(t * 0.000063 * SPEED + v.ph) * 22
    };
  }

  // زاویهٔ جریانِ آسمان در یک نقطه (چرخان‌ها + نسیم ملایم)
  function fieldAngle(x, y, t) {
    var vx = Math.cos(y * 0.0042 + t * 0.00011) * 0.6;
    var vy = -Math.sin(x * 0.0036 - t * 0.00009) * 0.3;
    for (var i = 0; i < vortices.length; i++) {
      var v = vortices[i], p = vortexPos(v, t);
      var dx = x - p.x, dy = (y - p.y) / v.squash;
      var d = Math.sqrt(dx * dx + dy * dy) + 26;
      var f = v.s * 2600 / (d + 90);
      var tx = -dy / d, ty = dx / d;
      vx += tx * f;
      vy += ty * f * v.squash;
      vx += (-dx / d) * f * 0.22;
      vy += (-dy / d) * f * 0.22 * v.squash;
    }
    return Math.atan2(vy, vx);
  }

  function newMote(anywhere) {
    var gold = Math.random() < 0.14;
    return {
      x: R(0, W),
      y: anywhere ? R(H * 0.02, H * 0.8)
                  : (Math.random() < 0.5 ? R(H * 0.02, H * 0.35) : R(H * 0.3, H * 0.8)),
      px: 0, py: 0,
      v: R(0.35, 1.15) * (Math.random() < 0.18 ? 2.1 : 1),
      w: Math.random() < 0.18 ? R(2.6, 4.2) : R(1.2, 2.6),
      hue: gold ? R(42, 52) : R(206, 232),
      lum: gold ? R(66, 78) : R(60, 80),
      al: R(0.04, 0.11),
      life: R(180, 420)
    };
  }

  function buildScene() {
    moon = { x: W * 0.8, y: H * 0.2, r: Math.min(W, H) * 0.052 };

    vortices = [
      { bx: W * 0.26, by: H * 0.3, s: 1.55, squash: 0.62, ph: R(0, TAU) },
      { bx: W * 0.6, by: H * 0.46, s: -1.05, squash: 0.7, ph: R(0, TAU) },
      { bx: W * 0.47, by: H * 0.14, s: 0.9, squash: 0.55, ph: R(0, TAU) }
    ];

    var n = Math.round((W < 720 ? 16 : 26) * DENSITY);
    twinkles = [];
    for (var i = 0; i < n; i++) {
      twinkles.push({
        x: R(W * 0.03, W * 0.97),
        y: R(H * 0.04, H * 0.68),
        r: R(0.9, 2.3),
        sp: R(0.0006, 0.0016),
        ph: R(0, TAU),
        gold: Math.random() < 0.45
      });
    }

    var d = Math.round(Math.min(260, Math.max(46, (W * H) / 13000)) * DENSITY);
    dust = [];
    for (var j = 0; j < d; j++) dust.push(newMote(true));

    meteors = [];

    baseStars = [];
    var ns = Math.round((W < 720 ? 70 : 120) * DENSITY);
    for (var k = 0; k < ns; k++) {
      baseStars.push({ x: R(0, W), y: R(0, H * 0.75), r: R(0.4, 1.4), a: R(0.15, 0.7), gold: Math.random() < 0.3 });
    }

    // خط‌تیره‌های نقاشی‌گونهٔ ثابت (کاراکتر ونگوگی)
    dashes = [];
    var nd = Math.round((W < 720 ? 34 : 64) * DENSITY);
    for (var m = 0; m < nd; m++) {
      var x = R(40, Math.max(41, W - 40)), y = R(40, H * 0.72);
      var ang = fieldAngle(x, y, 0) + (Math.random() < 0.5 ? 0 : Math.PI);
      dashes.push({ x: x, y: y, ang: ang, len: R(16, 46), curve: R(0.25, 0.7), w: R(1.6, 3.4), a: R(0.05, 0.15), blue: Math.random() < 0.82 });
    }

    hills = [
      { amp: H * 0.045, base: H * 0.9, freq: 1.7, ph: 1.2, col: "#0a1531", hi: "rgba(84,118,190,0.16)" },
      { amp: H * 0.03, base: H * 0.95, freq: 2.3, ph: 4, col: "#060d20", hi: "rgba(60,92,168,0.12)" }
    ];
    cypress = { x: W * 0.115, top: H * 0.28, base: H * 0.905, w: Math.max(30, W * 0.042) };
  }

  /* ---- ابزارهای نقاشی ---------------------------------------------- */

  function drawSwirl(c, cx, cy, r0, r1, squash, rot, color, width) {
    c.save();
    c.translate(cx, cy);
    c.rotate(rot);
    c.scale(1, squash);
    c.beginPath();
    var steps = 120, span = TAU * 1.85;
    for (var i = 0; i <= steps; i++) {
      var k = i / steps;
      var a = k * span;
      var r = r0 + (r1 - r0) * k;
      var x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = "round";
    c.stroke();
    c.restore();
  }

  function drawDash(c, x, y, ang, len, curve, w, color) {
    var dx = Math.cos(ang) * len, dy = Math.sin(ang) * len;
    var mx = x + dx * 0.5 - dy * curve, my = y + dy * 0.5 + dx * curve;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(mx, my, x + dx, y + dy);
    c.strokeStyle = color;
    c.lineWidth = w;
    c.lineCap = "round";
    c.stroke();
  }

  function drawMoon(c) {
    var r = moon.r, x = moon.x, y = moon.y;

    // هالهٔ وسیع طلایی
    var g = c.createRadialGradient(x, y, r * 0.3, x, y, r * 3.6);
    g.addColorStop(0, "rgba(255,206,110,0.30)");
    g.addColorStop(0.45, "rgba(255,196,96,0.10)");
    g.addColorStop(1, "rgba(255,196,96,0)");
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r * 3.6, 0, TAU);
    c.fill();

    // حلقه‌های ونگوگی دور ماه
    c.strokeStyle = "rgba(255,214,140,0.13)";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, y, r * 1.75, 0.4, 2.6);
    c.stroke();
    c.beginPath();
    c.arc(x, y, r * 2.25, 3.6, 5.8);
    c.stroke();

    // هلال (دایرهٔ بزرگ + دایرهٔ برش معکوس = هلال با قاعدهٔ nonzero)
    var cg = c.createRadialGradient(x - r * 0.2, y - r * 0.2, r * 0.1, x, y, r * 1.25);
    cg.addColorStop(0, "#ffeeb0");
    cg.addColorStop(0.7, "#f7c95c");
    cg.addColorStop(1, "#e9a83a");
    c.fillStyle = cg;
    c.beginPath();
    c.arc(x, y, r, 0, TAU, false);
    c.arc(x + r * 0.55, y - r * 0.28, r * 0.92, 0, TAU, true);
    c.fill();
  }

  function hillY(h, x) {
    return h.base
      + Math.sin((x / W) * TAU * h.freq + h.ph) * h.amp
      + Math.sin((x / W) * TAU * h.freq * 2.7 + h.ph * 2) * h.amp * 0.35;
  }

  function paintHill(c, h, withGlow) {
    var step = Math.max(8, W / 90);
    c.beginPath();
    c.moveTo(0, H);
    var x;
    for (x = 0; x <= W + step; x += step) c.lineTo(x, hillY(h, x));
    c.lineTo(W, H);
    c.closePath();
    var g = c.createLinearGradient(0, h.base - h.amp, 0, H);
    g.addColorStop(0, h.col);
    g.addColorStop(1, "#040918");
    c.fillStyle = g;
    c.fill();
    if (withGlow) {
      c.strokeStyle = h.hi;
      c.lineWidth = 2;
      c.beginPath();
      for (x = 0; x <= W + step; x += step) {
        if (x === 0) c.moveTo(x, hillY(h, x)); else c.lineTo(x, hillY(h, x));
      }
      c.stroke();
    }
  }

  function paintVillage(c) {
    var s = Math.max(0.5, Math.min(1.1, W / 1000));
    var baseY = H * 0.915;
    var x0 = W * 0.6;
    var houses = [
      [0, 34, 26], [40, 30, 20], [76, 40, 24], [124, 28, 18], [158, 36, 22]
    ];
    var i, bx, bw, bh, by;
    for (i = 0; i < houses.length; i++) {
      bx = x0 + houses[i][0] * s * 1.6;
      bw = houses[i][1] * s * 1.6;
      bh = houses[i][2] * s * 1.6;
      by = baseY - bh;
      c.fillStyle = "#070f24";
      c.fillRect(bx, by, bw, bh);
      c.beginPath();
      c.moveTo(bx - 3 * s, by);
      c.lineTo(bx + bw / 2, by - bh * 0.42);
      c.lineTo(bx + bw + 3 * s, by);
      c.closePath();
      c.fillStyle = "#050b1c";
      c.fill();
      // پنجره‌های گرم و روشن
      c.fillStyle = "rgba(255,198,92,0.92)";
      c.shadowColor = "rgba(255,198,92,0.8)";
      c.shadowBlur = 8;
      c.fillRect(bx + bw * 0.22, by + bh * 0.32, Math.max(3, bw * 0.16), Math.max(3, bh * 0.22));
      if (bw > 50 * s) c.fillRect(bx + bw * 0.62, by + bh * 0.32, Math.max(3, bw * 0.14), Math.max(3, bh * 0.22));
      c.shadowBlur = 0;
    }
    // کلیسای نوک‌تیز
    var cx = x0 + 224 * s * 1.6;
    var cw = 26 * s * 1.6, chh = 64 * s * 1.6;
    c.fillStyle = "#070f24";
    c.fillRect(cx, baseY - chh, cw, chh);
    c.beginPath();
    c.moveTo(cx - 2, baseY - chh);
    c.lineTo(cx + cw / 2, baseY - chh - 26 * s * 1.6);
    c.lineTo(cx + cw + 2, baseY - chh);
    c.closePath();
    c.fillStyle = "#050b1c";
    c.fill();
    c.fillStyle = "rgba(255,198,92,0.9)";
    c.shadowColor = "rgba(255,198,92,0.8)";
    c.shadowBlur = 8;
    c.fillRect(cx + cw * 0.4, baseY - chh * 0.62, Math.max(2.5, cw * 0.2), Math.max(2.5, chh * 0.14));
    c.shadowBlur = 0;
  }

  function paintCypress(c) {
    var x = cypress.x, base = cypress.base, top = cypress.top;
    var hgt = base - top, w = cypress.w;
    var g = c.createLinearGradient(x - w, top, x + w, base);
    g.addColorStop(0, "#0c2029");
    g.addColorStop(0.5, "#071019");
    g.addColorStop(1, "#03080f");

    // شعلهٔ سرو: بیضی‌های روی‌هم با عرض کاهنده و خمیدگی ملایم
    var lobes = 9;
    for (var i = 0; i < lobes; i++) {
      var k = i / (lobes - 1);
      var cy = base - hgt * k * 0.96;
      var spread = w * (1 - k * 0.84) * (1 + 0.14 * Math.sin(i * 2.1));
      var cx = x + Math.sin(i * 1.55) * w * 0.18 * (1 - k * 0.55);
      var ry = hgt / lobes * 0.72;
      c.beginPath();
      c.ellipse(cx, cy, Math.max(2, spread), ry, 0, 0, TAU);
      c.fillStyle = g;
      c.fill();
    }

    // رگه‌های شعله‌ای سبز-آبی
    c.strokeStyle = "rgba(70,130,130,0.30)";
    c.lineWidth = 1.4;
    for (var j = 0; j < 6; j++) {
      var k2 = 0.12 + j * 0.15;
      var cy2 = base - hgt * k2;
      var cx2 = x + Math.sin(j * 1.9) * w * 0.14;
      var r2 = Math.max(2, w * (1 - k2 * 0.8));
      c.beginPath();
      c.ellipse(cx2, cy2, r2 * 0.5, hgt / lobes * 0.8, -0.12, 0, TAU);
      c.stroke();
    }
  }

  /* ---- لایهٔ نقاشی ثابت -------------------------------------------- */
  function paintStatic() {
    var c = pctx;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.clearRect(0, 0, W, H);

    // آسمان
    var sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#04081a");
    sky.addColorStop(0.42, "#0a1a3c");
    sky.addColorStop(0.75, "#10295e");
    sky.addColorStop(1, "#0a1734");
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);

    // هالهٔ افق
    var hz = c.createRadialGradient(W * 0.5, H * 0.92, 10, W * 0.5, H * 0.92, W * 0.62);
    hz.addColorStop(0, "rgba(46,84,158,0.30)");
    hz.addColorStop(1, "rgba(46,84,158,0)");
    c.fillStyle = hz;
    c.fillRect(0, 0, W, H);

    // چرخان‌های نقاشی‌شدهٔ ثابت
    c.globalCompositeOperation = "screen";
    drawSwirl(c, W * 0.26, H * 0.3, 30, 210, 0.6, -0.4, "rgba(139,178,235,0.10)", 15);
    drawSwirl(c, W * 0.6, H * 0.44, 24, 190, 0.66, 2.2, "rgba(139,178,235,0.08)", 13);
    drawSwirl(c, W * 0.47, H * 0.15, 18, 150, 0.52, 1.1, "rgba(139,178,235,0.08)", 11);
    drawSwirl(c, W * 0.85, H * 0.38, 16, 120, 0.6, 0.5, "rgba(139,178,235,0.05)", 10);
    drawSwirl(c, W * 0.12, H * 0.55, 14, 110, 0.58, 2.8, "rgba(139,178,235,0.06)", 10);
    drawSwirl(c, W * 0.72, H * 0.2, 12, 90, 0.55, 1.8, "rgba(240,208,140,0.05)", 9);
    drawSwirl(c, W * 0.33, H * 0.52, 10, 80, 0.6, 0.2, "rgba(240,208,140,0.045)", 8);

    // خط‌تیره‌ها
    for (var d = 0; d < dashes.length; d++) {
      var s2 = dashes[d];
      drawDash(c, s2.x, s2.y, s2.ang, s2.len, s2.curve, s2.w,
        s2.blue ? "rgba(150,186,238," + s2.a + ")" : "rgba(238,208,150," + s2.a + ")");
    }

    // ستاره‌های ریز پایه
    for (var k = 0; k < baseStars.length; k++) {
      var st = baseStars[k];
      c.fillStyle = st.gold ? "rgba(255,226,160," + st.a + ")" : "rgba(214,228,255," + st.a + ")";
      c.beginPath();
      c.arc(st.x, st.y, st.r, 0, TAU);
      c.fill();
    }

    c.globalCompositeOperation = "source-over";

    drawMoon(c);
    paintHill(c, hills[0], true);
    paintHill(c, hills[1], false);
    paintVillage(c);
    paintCypress(c);
  }

  /* ---- لایهٔ زنده ---------------------------------------------------- */

  function drawTwinkle(st, al) {
    var col = st.gold ? "255,224,150" : "224,236,255";
    var g = ctx.createRadialGradient(st.x, st.y, 0, st.x, st.y, st.r * 6);
    g.addColorStop(0, "rgba(" + col + "," + (al * 0.3).toFixed(3) + ")");
    g.addColorStop(1, "rgba(" + col + ",0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r * 6, 0, TAU);
    ctx.fill();

    ctx.fillStyle = "rgba(" + col + "," + al.toFixed(3) + ")";
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, TAU);
    ctx.fill();

    var L = st.r * (2.5 + al * 5.5);
    ctx.strokeStyle = "rgba(" + col + "," + (al * 0.5).toFixed(3) + ")";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(st.x - L, st.y);
    ctx.lineTo(st.x + L, st.y);
    ctx.moveTo(st.x, st.y - L);
    ctx.lineTo(st.x, st.y + L);
    ctx.stroke();
  }

  function frame(ts) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min(50, ts - last);
    last = ts;
    if (dt <= 0) return;
    time += dt * SPEED;
    var k = dt / 16.7;

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    // محو تدریجی ردهای قبلی = دنباله‌های نقاشی‌مانند
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,0.07)";
    ctx.fillRect(0, 0, W, H);

    // ضربه‌های قلم‌موی چرخان
    ctx.globalCompositeOperation = "lighter";
    for (var i = 0; i < dust.length; i++) {
      var p = dust[i];
      p.px = p.x; p.py = p.y;
      var a = fieldAngle(p.x, p.y, time);
      p.x += Math.cos(a) * p.v * k;
      p.y += Math.sin(a) * p.v * k * 0.86;
      p.life -= k;
      if (p.life <= 0 || p.x < -30 || p.x > W + 30 || p.y < -30 || p.y > H * 0.86) {
        dust[i] = newMote(false);
        continue;
      }
      ctx.strokeStyle = "hsla(" + Math.round(p.hue) + ",85%," + Math.round(p.lum) + "%," + p.al + ")";
      ctx.lineWidth = p.w;
      ctx.beginPath();
      ctx.moveTo(p.px, p.py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }

    // هالهٔ نفس‌کشندهٔ ماه + حلقه‌های چرخان
    ctx.globalCompositeOperation = "source-over";
    var pulse = 0.5 + 0.5 * Math.sin(time * 0.00085);
    var mg = ctx.createRadialGradient(moon.x, moon.y, moon.r * 0.5, moon.x, moon.y, moon.r * (3.2 + pulse * 0.5));
    mg.addColorStop(0, "rgba(255,204,112," + (0.08 + pulse * 0.09).toFixed(3) + ")");
    mg.addColorStop(1, "rgba(255,204,112,0)");
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(moon.x, moon.y, moon.r * 3.8, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = "rgba(255,214,140,0.10)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(moon.x, moon.y, moon.r * 1.8, time * 0.0006, time * 0.0006 + 2.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(moon.x, moon.y, moon.r * 2.4, -time * 0.0004, -time * 0.0004 + 1.6);
    ctx.stroke();

    // ستاره‌های چشمک‌زن
    for (var s = 0; s < twinkles.length; s++) {
      var st = twinkles[s];
      var al = 0.2 + 0.8 * Math.pow(Math.abs(Math.sin(time * st.sp + st.ph)), 1.7);
      drawTwinkle(st, al);
    }

    // شهاب‌سنگ‌ها
    if (SHOOTING) {
      if (time > nextMeteor) {
        meteors.push({
          x: R(W * 0.15, W * 0.9),
          y: R(H * 0.06, H * 0.35),
          vx: -R(4.2, 6.4),
          vy: R(1.6, 2.8),
          life: R(34, 60),
          age: 0
        });
        nextMeteor = time + R(5000, 12000);
      }
      for (var mI = meteors.length - 1; mI >= 0; mI--) {
        var m = meteors[mI];
        m.age += k;
        m.x += m.vx * k;
        m.y += m.vy * k;
        var fade = 1 - m.age / m.life;
        if (fade <= 0 || m.x < -160 || m.y > H * 0.8) {
          meteors.splice(mI, 1);
          continue;
        }
        var tailX = m.x - m.vx * 14, tailY = m.y - m.vy * 14;
        var lg = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
        lg.addColorStop(0, "rgba(255,240,200," + (0.85 * fade).toFixed(3) + ")");
        lg.addColorStop(1, "rgba(255,240,200,0)");
        ctx.strokeStyle = lg;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(m.x, m.y);
        ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = "source-over";
  }

  // برای حالت «کاهش حرکت»: یک نقاشی ساکن با همان جلوه‌ها
  function paintStill() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
    var mg = ctx.createRadialGradient(moon.x, moon.y, moon.r * 0.5, moon.x, moon.y, moon.r * 3.4);
    mg.addColorStop(0, "rgba(255,204,112,0.20)");
    mg.addColorStop(1, "rgba(255,204,112,0)");
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(moon.x, moon.y, moon.r * 3.6, 0, TAU);
    ctx.fill();
    for (var i = 0; i < twinkles.length; i++) drawTwinkle(twinkles[i], 0.8);
  }

  /* ---- اندازه و چرخهٔ حیات ------------------------------------------ */
  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth;
    H = window.innerHeight;
    paintCv.width = Math.round(W * DPR);
    paintCv.height = Math.round(H * DPR);
    liveCv.width = Math.round(W * DPR);
    liveCv.height = Math.round(H * DPR);
    buildScene();
    paintStatic();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (REDUCED) paintStill();
  }

  var resizeTimer = 0;
  function queueResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 180);
  }
  window.addEventListener("resize", queueResize);
  window.addEventListener("orientationchange", queueResize);

  document.addEventListener("visibilitychange", function () {
    if (REDUCED) return;
    if (document.hidden) {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
    } else if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  });

  resize();
  if (!REDUCED) raf = requestAnimationFrame(frame);
})();
