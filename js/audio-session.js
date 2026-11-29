// تحكم بتشغيل الصوت من خارج التطبيق: يراقب عناصر الصوت في الصفحة ويعرض إشعار تشغيل بالعنوان وأزرار التشغيل والإيقاف.
// لا يلمس أصوات التذكير والأذان التي يشغّلها النظام، ولا يغيّر الصوت نفسه.
(function () {
  "use strict";
  var current = null;
  function bridge() { return window.AnyasAndroid && window.AnyasAndroid.mediaState ? window.AnyasAndroid : null; }
  function titleOf(audio) {
    var t = audio.dataset.mediaTitle || audio.getAttribute("aria-label") || "";
    var node = audio.parentElement, depth = 0;
    while (!t && node && depth < 5) {
      var h = node.querySelector("h1, h2, h3, h4, .audio-title, .track-title, strong");
      if (h && h.textContent && h.textContent.trim()) t = h.textContent.trim();
      node = node.parentElement; depth += 1;
    }
    t = String(t || "").replace(/\s+/g, " ").trim();
    return t ? t.slice(0, 80) : "أنياس";
  }
  function report(audio, playing) {
    var b = bridge();
    if (!b) return;
    try { b.mediaState(titleOf(audio), !!playing); } catch (e) { /* optional */ }
  }
  document.addEventListener("playing", function (e) {
    if (!(e.target instanceof HTMLMediaElement)) return;
    current = e.target; report(current, true);
  }, true);
  document.addEventListener("pause", function (e) {
    if (e.target !== current || e.target.ended) return;
    report(current, false);
  }, true);
  document.addEventListener("ended", function (e) {
    if (e.target !== current) return;
    var b = bridge(); if (b && b.mediaStop) { try { b.mediaStop(); } catch (x) { /* optional */ } }
    current = null;
  }, true);
  window.__anyasMediaCommand = function (cmd) {
    if (!current) { var b = bridge(); if (b && b.mediaStop) b.mediaStop(); return; }
    if (cmd === "pause") current.pause();
    else if (cmd === "play") { var p = current.play(); if (p && p.catch) p.catch(function () {}); }
    else if (cmd === "stop") {
      current.pause(); try { current.currentTime = 0; } catch (x) { /* ignore */ }
      var s = bridge(); if (s && s.mediaStop) s.mediaStop();
      current = null;
    }
  };
})();
