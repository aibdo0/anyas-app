// مشاركة آية/حديث اليوم كصورة (مقاس ٩:١٦ مناسب لحالة واتساب) بنفس هوية التطبيق.
(function () {
  "use strict";
  var W = 1080, H = 1920;

  function wrap(ctx, text, maxWidth) {
    var words = String(text).replace(/\s+/g, " ").trim().split(" "), lines = [], line = "";
    words.forEach(function (w) {
      var test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; } else line = test;
    });
    if (line) lines.push(line);
    return lines;
  }

  function loadImage(src) {
    return new Promise(function (res) {
      var img = new Image();
      img.onload = function () { res(img); };
      img.onerror = function () { res(null); };
      img.src = src;
    });
  }

  var STYLES = {
    photo: { name: "المسجد", chip: "#171821", fg: "#fff8e8", gold: "#e3c98f", gold2: "#c6a363", top: "#0d111c", bot: "#171821" },
    emerald: { name: "زمردي", chip: "#0f4a3a", fg: "#fdf6e0", gold: "#e8cf8f", gold2: "#c6a363", top: "#0b3b2e", bot: "#126650", pattern: true },
    night: { name: "ليل", chip: "#14183a", fg: "#fff8e8", gold: "#e3c98f", gold2: "#c6a363", top: "#070a1c", bot: "#1d2350", stars: true },
    sand: { name: "رملي", chip: "#efe2c6", fg: "#3b2a14", gold: "#8a6a2e", gold2: "#a98443", top: "#f6ecd4", bot: "#e6d5ae", light: true },
    ink: { name: "أسود", chip: "#000", fg: "#f4e7c4", gold: "#d8b96e", gold2: "#b8975a", top: "#000", bot: "#0b0b0b" }
  };
  function drawPattern(ctx, c) {
    ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 2; var r = 90;
    for (var y = -r; y < H + r; y += r) for (var x = -r; x < W + r; x += r) {
      var ox = ((y / r) % 2 ? r / 2 : 0);
      ctx.beginPath(); ctx.moveTo(x + ox, y - r / 2); ctx.lineTo(x + ox + r / 2, y); ctx.lineTo(x + ox, y + r / 2); ctx.lineTo(x + ox - r / 2, y); ctx.closePath(); ctx.stroke();
    }
    ctx.restore();
  }
  function drawStars(ctx) {
    var seed = 7; function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    ctx.save();
    for (var i = 0; i < 140; i++) { ctx.globalAlpha = .25 + rnd() * .6; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H, .8 + rnd() * 2, 0, 7); ctx.fill(); }
    ctx.restore();
  }

  // بطاقة مواقيت الصلاة: المدينة والتاريخ والمواقيت بتنسيق مرتب (text = JSON: {city, date, rows:[[name,time],...]}).
  function drawPrayer(ctx, json, ST) {
    var d = {}; try { d = JSON.parse(json) || {}; } catch (e) { d = {}; }
    var rows = Array.isArray(d.rows) ? d.rows : [];
    var GOLD = ST.gold, GOLD2 = ST.gold2, FG = ST.fg;
    ctx.fillStyle = GOLD; ctx.font = "800 54px Tajawal, sans-serif";
    ctx.fillText("مواقيت الصلاة", W / 2, 250);
    var tw = ctx.measureText("مواقيت الصلاة").width;
    ctx.strokeStyle = GOLD2; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(W / 2 - tw / 2 - 150, 234); ctx.lineTo(W / 2 - tw / 2 - 30, 234); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W / 2 + tw / 2 + 30, 234); ctx.lineTo(W / 2 + tw / 2 + 150, 234); ctx.stroke();
    var city = String(d.city || ""), csize = 96;
    for (; csize >= 52; csize -= 4) { ctx.font = "800 " + csize + "px Tajawal, sans-serif"; if (ctx.measureText(city).width <= W - 240) break; }
    ctx.fillStyle = FG; ctx.fillText(city, W / 2, 400);
    ctx.fillStyle = ST.light ? "rgba(59,42,20,.72)" : "rgba(255,248,232,.72)"; ctx.font = "500 42px Tajawal, sans-serif";
    ctx.fillText(String(d.date || ""), W / 2, 478);
    var x0 = 130, x1 = W - 130, top = 560, rh = 168, n = rows.length || 1, h = rh * n;
    ctx.fillStyle = ST.light ? "rgba(255,255,255,.55)" : "rgba(255,255,255,.06)";
    ctx.strokeStyle = ST.light ? "rgba(138,106,46,.35)" : "rgba(227,201,143,.28)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x0, top, x1 - x0, h, 40) : ctx.rect(x0, top, x1 - x0, h); ctx.fill(); ctx.stroke();
    rows.forEach(function (r, i) {
      var cy = top + i * rh + rh / 2;
      if (i) { ctx.strokeStyle = ST.light ? "rgba(138,106,46,.22)" : "rgba(227,201,143,.16)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 + 50, top + i * rh); ctx.lineTo(x1 - 50, top + i * rh); ctx.stroke(); }
      ctx.textAlign = "right"; ctx.fillStyle = FG; ctx.font = "700 60px Tajawal, sans-serif";
      ctx.fillText(String(r[0]), x1 - 60, cy + 20);
      ctx.textAlign = "left"; ctx.fillStyle = GOLD; ctx.font = "800 64px Tajawal, sans-serif";
      ctx.direction = "ltr"; ctx.fillText(String(r[1]), x0 + 60, cy + 22); ctx.direction = "rtl";
    });
    ctx.textAlign = "center";
    ctx.fillStyle = ST.light ? "#3b2a14" : "#fff"; ctx.font = "800 64px Tajawal, sans-serif";
    ctx.fillText("أنياس", W / 2, H - 150);
    ctx.fillStyle = ST.light ? "rgba(59,42,20,.7)" : "rgba(255,255,255,.7)"; ctx.font = "500 32px Tajawal, sans-serif";
    ctx.fillText("رفيقك اليومي للصلاة والذكر", W / 2, H - 100);
  }

  async function render(kind, text, reference, styleKey) {
    var ST = STYLES[styleKey] || STYLES.photo, GOLD = ST.gold, GOLD2 = ST.gold2;
    try {
      await Promise.all([document.fonts.load("700 60px Amiri"), document.fonts.load("800 40px Tajawal"), document.fonts.load("400 40px Amiri")]);
    } catch (e) { /* الخط الاحتياطي يكفي */ }
    var canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d");
    ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";

    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, ST.top); bg.addColorStop(1, ST.bot);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    if (ST.pattern) { drawPattern(ctx, "rgba(232,207,143,.12)"); }
    if (ST.stars) { drawStars(ctx); }
    var photo = (styleKey && styleKey !== "photo") || kind === "prayer" ? null : await loadImage("assets/prayer-hero.jpg");
    if (photo) {
      var ph = 760, scale = Math.max(W / photo.width, ph / photo.height);
      var dw = photo.width * scale, dh = photo.height * scale;
      ctx.save();
      ctx.beginPath(); ctx.rect(0, H - ph, W, ph); ctx.clip();
      ctx.drawImage(photo, (W - dw) / 2, H - ph + (ph - dh) / 2, dw, dh);
      ctx.restore();
      var fade = ctx.createLinearGradient(0, H - ph, 0, H);
      fade.addColorStop(0, "#0f1320"); fade.addColorStop(.45, "rgba(15,19,32,.55)"); fade.addColorStop(1, "rgba(10,10,16,.35)");
      ctx.fillStyle = fade; ctx.fillRect(0, H - ph, W, ph);
    }

    // إطار ذهبي رفيع
    ctx.strokeStyle = "rgba(227,201,143,.55)"; ctx.lineWidth = 3;
    ctx.strokeRect(54, 54, W - 108, H - 108);
    ctx.strokeStyle = "rgba(227,201,143,.22)"; ctx.lineWidth = 1.5;
    ctx.strokeRect(72, 72, W - 144, H - 144);

    if (kind === "prayer") { drawPrayer(ctx, text, ST); return canvas; }

    // العنوان بين خطين ذهبيين
    var title = kind === "dhikr" ? "من حصن المسلم" : kind === "verse" ? "من القرآن الكريم" : kind === "ayah" ? "آية اليوم" : "حديث اليوم";
    ctx.fillStyle = GOLD; ctx.font = "800 54px Tajawal, sans-serif";
    ctx.fillText(title, W / 2, 250);
    var tw = ctx.measureText(title).width;
    ctx.strokeStyle = GOLD2; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(W / 2 - tw / 2 - 150, 234); ctx.lineTo(W / 2 - tw / 2 - 30, 234); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W / 2 + tw / 2 + 30, 234); ctx.lineTo(W / 2 + tw / 2 + 150, 234); ctx.stroke();

    // النص: يصغَّر الخط تدريجيًا حتى يتّسع
    var body = kind === "ayah" ? text : text;
    var maxW = W - 240, top = 340, bottom = 1130, size = kind === "ayah" || kind === "verse" ? 78 : 66, lines, lh;
    for (; size >= 34; size -= 2) {
      ctx.font = "700 " + size + "px Amiri, serif";
      lines = wrap(ctx, body, maxW); lh = size * 1.85;
      if (lines.length * lh <= bottom - top) break;
    }
    var blockH = lines.length * lh, y = top + (bottom - top - blockH) / 2 + size;
    ctx.fillStyle = ST.fg;
    ctx.shadowColor = ST.light ? "rgba(0,0,0,0)" : "rgba(0,0,0,.5)"; ctx.shadowBlur = 12;
    lines.forEach(function (l) { ctx.fillText(l, W / 2, y); y += lh; });
    ctx.shadowBlur = 0;

    // المرجع
    if (reference) {
      ctx.fillStyle = GOLD; ctx.font = "700 44px Tajawal, sans-serif";
      ctx.fillText(reference, W / 2, Math.min(y + 40, 1220));
    }

    // الاسم
    ctx.fillStyle = ST.light ? "#3b2a14" : "#fff"; ctx.font = "800 64px Tajawal, sans-serif";
    ctx.fillText("أنياس", W / 2, H - 150);
    ctx.fillStyle = ST.light ? "rgba(59,42,20,.7)" : "rgba(255,255,255,.7)"; ctx.font = "500 32px Tajawal, sans-serif";
    ctx.fillText("رفيقك اليومي للصلاة والذكر", W / 2, H - 100);
    return canvas;
  }

  function toBlob(canvas) { return new Promise(function (res) { canvas.toBlob(res, "image/png"); }); }
  function toBase64(canvas) { return canvas.toDataURL("image/png").split(",")[1]; }


  // الحفظ في المعرض متاح فقط داخل تطبيق أندرويد المحدّث. على الويب الزر «تنزيل الصورة» ولا نقول أبدًا إنه حُفظ في المعرض.
  function saveMode() {
    var a = window.AnyasAndroid;
    if (a && typeof a.shareImage === "function") return typeof a.saveImage === "function" ? "gallery" : "none";
    return "download";
  }

  // يرجع رسالة للمستخدم ("" = لا رسالة).
  async function deliver(canvas, title, fname, action) {
    var hasNative = !!(window.AnyasAndroid && typeof window.AnyasAndroid.shareImage === "function");
    if (action === "save") {
      if (hasNative && typeof window.AnyasAndroid.saveImage === "function") {
        var r = String(window.AnyasAndroid.saveImage(toBase64(canvas), fname) || "");
        return r === "ok" ? "تم حفظ الصورة في المعرض." : "تعذّر الحفظ في المعرض. جرّب المشاركة.";
      }
      if (hasNative) return "حدّث التطبيق لحفظ الصورة في المعرض. يمكنك المشاركة الآن.";
      var blob0 = await toBlob(canvas);
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob0); a.download = fname;
      document.body.appendChild(a); a.click(); a.remove();
      return "تم تنزيل الصورة على الجهاز.";
    }
    if (hasNative) { window.AnyasAndroid.shareImage(toBase64(canvas), title); return ""; }
    var blob = await toBlob(canvas);
    var file = new File([blob], fname, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: title });
      return "";
    }
    var b = document.createElement("a");
    b.href = URL.createObjectURL(blob); b.download = fname;
    document.body.appendChild(b); b.click(); b.remove();
    return "تم تنزيل الصورة على الجهاز.";
  }

  var note;
  function say(msg) {
    var el = document.getElementById("homeShareStatus");
    if (!el) return;
    el.hidden = false; el.textContent = msg;
    clearTimeout(note); note = setTimeout(function () { el.hidden = true; }, 3500);
  }

  async function share(kind) {
    var id = kind === "ayah" ? ["dailyAyahText", "dailyAyahReference"] : ["dailyHadithText", "dailyHadithReference"];
    var text = (document.getElementById(id[0]) || {}).textContent || "";
    var ref = (document.getElementById(id[1]) || {}).textContent || "";
    ref = ref.replace(/\s*اليوم\s*[\d٠-٩]+\s*هجريًا?/g, "").trim();
    if (!text.trim()) return;
    openPicker(function (st) { return render(kind, text, ref, st); }, kind === "ayah" ? "آية اليوم" : "حديث اليوم", say, "anyas-" + kind + ".png", "photo");
  }

  async function sendCanvas(canvas, ref, tell, fname, action) {
    fname = fname || "anyas-ayah.png";
    try {
      tell(await deliver(canvas, ref || "آية", fname, action));
    } catch (e) {
      if (e && e.name === "AbortError") { tell(""); return; }
      tell("تعذرت مشاركة الصورة. حاول مرة أخرى.");
    }
  }

  // نص (آية، حديث، ذكر): اختيار الخلفية ثم الحفظ/المشاركة.
  function shareCustom(text, ref, notify, kind) {
    kind = kind || "verse";
    if (!String(text || "").trim()) return;
    openPicker(function (st) { return render(kind, text, ref, st); }, ref, notify, "anyas-" + kind + ".png", "photo");
  }

  // منتقي الخلفية العام: renderFn(styleKey) يرجع canvas. بعده يظهر اختيار «حفظ/مشاركة».
  function openPicker(renderFn, ref, notify, fname, startStyle) {
    var tell = notify || function () {};
    var old = document.getElementById("shareStylePicker"); if (old) old.remove();
    var cur = startStyle || "photo", last = null;
    var ov = document.createElement("div"); ov.id = "shareStylePicker"; ov.className = "share-picker";
    ov.innerHTML = '<div class="share-picker-box" dir="rtl"><h2>اختر الخلفية</h2><div class="share-picker-prev"><canvas id="sharePickerCanvas"></canvas></div><div class="share-picker-chips"></div><div class="share-picker-actions"><button type="button" class="sp-cancel">إلغاء</button><button type="button" class="sp-save"></button><button type="button" class="sp-go">مشاركة</button></div><p class="share-picker-note" aria-live="polite"></p></div>';
    document.body.appendChild(ov);
    var tb = document.getElementById("quranToolbar"); if (tb) tb.style.visibility = "hidden";
    var obs = new MutationObserver(function () { if (!document.body.contains(ov)) { if (tb) tb.style.visibility = ""; obs.disconnect(); } }); obs.observe(document.body, { childList: true });
    var chips = ov.querySelector(".share-picker-chips"), note = ov.querySelector(".share-picker-note"), pv = ov.querySelector("#sharePickerCanvas");
    async function draw() {
      note.textContent = "جارٍ التجهيز…";
      var mine = cur, c = await renderFn(mine);
      if (mine !== cur) return;
      last = c; pv.width = 270; pv.height = Math.round(270 * c.height / c.width); pv.getContext("2d").drawImage(c, 0, 0, pv.width, pv.height); note.textContent = "";
    }
    Object.keys(STYLES).forEach(function (k) {
      var b = document.createElement("button"); b.type = "button"; b.className = "sp-chip" + (k === cur ? " on" : "");
      b.style.background = STYLES[k].chip; b.style.color = STYLES[k].light ? "#3b2a14" : "#f4e7c4"; b.textContent = STYLES[k].name;
      b.addEventListener("click", function () { cur = k; chips.querySelectorAll(".sp-chip").forEach(function (x) { x.classList.remove("on"); }); b.classList.add("on"); draw(); });
      chips.appendChild(b);
    });
    ov.querySelector(".sp-cancel").addEventListener("click", function () { ov.remove(); });
    ov.addEventListener("click", function (e) { if (e.target === ov) ov.remove(); });
    var mode = saveMode(), saveBtn = ov.querySelector(".sp-save");
    if (mode === "none") saveBtn.remove(); else saveBtn.textContent = mode === "gallery" ? "حفظ في المعرض" : "تنزيل";
    function act(action) {
      return async function () {
        note.textContent = "جارٍ تجهيز الصورة…";
        var c = await renderFn(cur); ov.remove(); sendCanvas(c, ref, tell, fname, action);
      };
    }
    ov.querySelector(".sp-go").addEventListener("click", act("share"));
    if (mode !== "none") saveBtn.addEventListener("click", act("save"));
    draw();
  }

  async function sharePrayerCard(data, styleKey, tell) {
    openPicker(function (st) { return render("prayer", JSON.stringify(data), "مواقيت الصلاة", st); }, "مواقيت الصلاة", tell, "anyas-prayer-times.png", styleKey || "night");
  }


  // جدول مواقيت الشهر كاملًا كصورة طويلة. data = {title, city, heads:[...], rows:[{d, w, t:[...], fri}]}
  async function renderMonthCard(data, styleKey) {
    var ST = STYLES[styleKey] || STYLES.night, rows = data.rows || [];
    try { await Promise.all([document.fonts.load("800 40px Tajawal"), document.fonts.load("500 30px Tajawal")]); } catch (e) { /* الخط الاحتياطي يكفي */ }
    var RH = 78, TOP = 640, MH = TOP + 90 + rows.length * RH + 320, MW = W;
    var canvas = document.createElement("canvas"); canvas.width = MW; canvas.height = MH;
    var ctx = canvas.getContext("2d"); ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    var bg = ctx.createLinearGradient(0, 0, 0, MH); bg.addColorStop(0, ST.top); bg.addColorStop(1, ST.bot);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, MW, MH);
    if (ST.stars) { var seed = 7; for (var i = 0; i < 220; i++) { seed = (seed * 9301 + 49297) % 233280; var a = seed / 233280; seed = (seed * 9301 + 49297) % 233280; var bx = seed / 233280; seed = (seed * 9301 + 49297) % 233280; ctx.globalAlpha = .2 + a * .55; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(a * MW, bx * MH, .8 + (seed / 233280) * 1.8, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
    ctx.strokeStyle = "rgba(227,201,143,.55)"; ctx.lineWidth = 3; ctx.strokeRect(54, 54, MW - 108, MH - 108);
    ctx.strokeStyle = "rgba(227,201,143,.22)"; ctx.lineWidth = 1.5; ctx.strokeRect(72, 72, MW - 144, MH - 144);
    var GOLD = ST.gold, GOLD2 = ST.gold2, FG = ST.fg, SOFT = ST.light ? "rgba(59,42,20,.72)" : "rgba(255,248,232,.72)";
    ctx.fillStyle = GOLD; ctx.font = "800 54px Tajawal, sans-serif"; ctx.fillText("مواقيت الصلاة", MW / 2, 250);
    var tw = ctx.measureText("مواقيت الصلاة").width; ctx.strokeStyle = GOLD2; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(MW / 2 - tw / 2 - 150, 234); ctx.lineTo(MW / 2 - tw / 2 - 30, 234); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(MW / 2 + tw / 2 + 30, 234); ctx.lineTo(MW / 2 + tw / 2 + 150, 234); ctx.stroke();
    var city = String(data.city || ""), cs = 96;
    for (; cs >= 52; cs -= 4) { ctx.font = "800 " + cs + "px Tajawal, sans-serif"; if (ctx.measureText(city).width <= MW - 240) break; }
    ctx.fillStyle = FG; ctx.fillText(city, MW / 2, 400);
    ctx.fillStyle = SOFT; ctx.font = "500 44px Tajawal, sans-serif"; ctx.fillText(String(data.title || ""), MW / 2, 480);
    var x0 = 96, x1 = MW - 96, tw2 = x1 - x0, dateW = 326, colW = (tw2 - dateW) / 5, hy = TOP;
    ctx.fillStyle = ST.light ? "rgba(255,255,255,.55)" : "rgba(255,255,255,.06)"; ctx.strokeStyle = ST.light ? "rgba(138,106,46,.35)" : "rgba(227,201,143,.28)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x0, hy, tw2, 90 + rows.length * RH, 36) : ctx.rect(x0, hy, tw2, 90 + rows.length * RH); ctx.fill(); ctx.stroke();
    ctx.fillStyle = GOLD; ctx.font = "800 28px Tajawal, sans-serif";
    ctx.textAlign = "right"; ctx.fillText("اليوم", x1 - 36, hy + 58);
    ctx.textAlign = "center";
    (data.heads || []).forEach(function (h, i) { ctx.fillText(h, x1 - dateW - colW * i - colW / 2, hy + 58); });
    rows.forEach(function (r, i) {
      var y = hy + 90 + i * RH, cy = y + RH / 2;
      ctx.strokeStyle = ST.light ? "rgba(138,106,46,.22)" : "rgba(227,201,143,.16)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x0 + 30, y); ctx.lineTo(x1 - 30, y); ctx.stroke();
      if (r.fri) { ctx.fillStyle = ST.light ? "rgba(138,106,46,.10)" : "rgba(227,201,143,.08)"; ctx.fillRect(x0 + 14, y + 2, tw2 - 28, RH - 3); }
      ctx.textAlign = "right"; ctx.fillStyle = GOLD; ctx.font = "800 40px Tajawal, sans-serif"; ctx.fillText(String(r.d), x1 - 36, cy + 14);
      ctx.fillStyle = r.fri ? GOLD : FG; ctx.font = "500 24px Tajawal, sans-serif"; ctx.fillText(String(r.w), x1 - 92, cy + 10);
      ctx.direction = "ltr";
      r.t.forEach(function (v, j) {
        var parts = String(v).split(" "), cx = x1 - dateW - colW * j - colW / 2;
        ctx.font = "700 31px Tajawal, sans-serif"; var w1 = ctx.measureText(parts[0]).width;
        ctx.font = "500 20px Tajawal, sans-serif"; var w2 = parts[1] ? ctx.measureText(parts[1]).width + 5 : 0;
        var left = cx - (w1 + w2) / 2; ctx.textAlign = "left"; ctx.fillStyle = FG; ctx.font = "700 31px Tajawal, sans-serif"; ctx.fillText(parts[0], left, cy + 12);
        if (parts[1]) { ctx.fillStyle = SOFT; ctx.font = "500 20px Tajawal, sans-serif"; ctx.fillText(parts[1], left + w1 + 5, cy + 12); }
      });
      ctx.textAlign = "center"; ctx.direction = "rtl";
    });
    if (data.note) { ctx.textAlign = "center"; ctx.fillStyle = SOFT; ctx.font = "500 28px Tajawal, sans-serif"; ctx.fillText(String(data.note), MW / 2, hy + 90 + rows.length * RH + 70); }
    ctx.textAlign = "center"; ctx.fillStyle = ST.light ? "#3b2a14" : "#fff"; ctx.font = "800 64px Tajawal, sans-serif"; ctx.fillText("أنياس", MW / 2, MH - 170);
    ctx.fillStyle = ST.light ? "rgba(59,42,20,.7)" : "rgba(255,255,255,.7)"; ctx.font = "500 32px Tajawal, sans-serif"; ctx.fillText("رفيقك اليومي للصلاة والذكر", MW / 2, MH - 120);
    return canvas;
  }
  async function shareMonthCard(data, styleKey, tell) {
    openPicker(function (st) { return renderMonthCard(data, st); }, "مواقيت الشهر", tell, "anyas-prayer-month.png", styleKey || "night");
  }

  // نسخ نص (ليس صورة). يرجع true عند النجاح.
  async function copyText(text) {
    text = String(text || "");
    if (!text) return false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; }
    } catch (e) { /* نجرّب الطريقة القديمة */ }
    try {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = document.execCommand("copy"); ta.remove(); return !!ok;
    } catch (e2) { return false; }
  }
  async function copyDaily(kind) {
    var id = kind === "ayah" ? ["dailyAyahText", "dailyAyahReference"] : ["dailyHadithText", "dailyHadithReference"];
    var text = ((document.getElementById(id[0]) || {}).textContent || "").trim();
    var ref = ((document.getElementById(id[1]) || {}).textContent || "").replace(/\s*اليوم\s*[\d٠-٩]+\s*هجريًا?/g, "").trim();
    if (!text) return;
    say((await copyText(ref ? text + "\n" + ref : text)) ? "تم نسخ النص." : "تعذّر النسخ.");
  }

  window.anyasCopyText = copyText;
  window.anyasShareImage = { shareMonthCard: shareMonthCard, renderMonthCard: renderMonthCard, sharePrayerCard: sharePrayerCard, render: render, share: share, shareCustom: shareCustom };

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-share-daily]").forEach(function (btn) {
      btn.addEventListener("click", function (e) { e.stopPropagation(); share(btn.dataset.shareDaily); });
    });
    document.querySelectorAll("[data-copy-daily]").forEach(function (btn) {
      btn.addEventListener("click", function (e) { e.stopPropagation(); copyDaily(btn.dataset.copyDaily); });
    });
  });
})();
