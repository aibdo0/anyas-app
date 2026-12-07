/* =========================================
   تمرير بطاقة ورد الوقت بالإصبع: الصباح والمساء يتبادلان المكان
   الشكل الحالي كما هو؛ لا تغيير في الألوان أو الخطوط.
========================================= */
(function () {
  const track = document.getElementById("azkarSmartTrack");
  const viewport = document.getElementById("azkarSmartViewport");
  const cardA = document.getElementById("azkarSmartCard");
  const cardB = document.getElementById("azkarSmartCardOther");
  const alt = document.getElementById("azkarSmartAlt");
  if (!track || !viewport || !cardA || !cardB) return;

  const WIRD = {
    morning: { icon: "☀", title: "ابدأ ورد الصباح", sub: "ابدأ يومك بالذكر", label: "أذكار الصباح", other: "evening" },
    evening: { icon: "☾", title: "ورد المساء", sub: "اختم يومك بالذكر", label: "أذكار المساء", other: "morning" },
    afterPrayer: { icon: "✦", title: "أذكار بعد الصلاة", sub: "", label: "أذكار بعد الصلاة", other: "evening" }
  };

  function paint(card, wird) {
    const w = WIRD[wird];
    if (!card || !w) return;
    card.dataset.openWird = wird;
    const icon = card.querySelector(".azkar-smart-icon");
    const title = card.querySelector(".azkar-smart-text strong");
    const sub = card.querySelector(".azkar-smart-text small");
    if (icon) icon.textContent = w.icon;
    if (title) title.textContent = w.title;
    if (sub) sub.textContent = w.sub || "";
  }

  function setChip(wird) {
    if (!alt || !WIRD[wird]) return;
    alt.dataset.openWird = wird;
    alt.textContent = WIRD[wird].label;
  }

  function sync() {
    const current = cardA.dataset.openWird || "morning";
    const other = WIRD[current] ? WIRD[current].other : "evening";
    paint(cardB, other);
    setChip(other);
  }

  let startX = 0, dx = 0, dragging = false, moved = 0, animating = false;

  function setTransform(px, animate) {
    track.style.transition = animate ? "transform .22s ease" : "none";
    track.style.transform = "translateX(" + px + "px)";
  }

  function swap(direction) {
    const width = viewport.clientWidth || 1;
    animating = true;
    setTransform(direction > 0 ? width : -width, true);
    setTimeout(function () {
      const a = cardA.dataset.openWird || "morning";
      const b = cardB.dataset.openWird || "evening";
      paint(cardA, b);
      paint(cardB, a);
      setChip(a);
      setTransform(0, false);
      animating = false;
    }, 230);
  }

  viewport.addEventListener("pointerdown", function (e) {
    if (animating) return;
    dragging = true; moved = 0; startX = e.clientX; dx = 0;
    track.classList.add("is-dragging");
    setTransform(0, false);
  });

  viewport.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    dx = e.clientX - startX;
    if (Math.abs(dx) > 6) moved = Math.abs(dx);
    setTransform(dx, false);
  });

  function end() {
    if (!dragging) return;
    dragging = false;
    track.classList.remove("is-dragging");
    if (Math.abs(dx) > 45) swap(dx);
    else setTransform(0, true);
    dx = 0;
  }
  viewport.addEventListener("pointerup", end);
  viewport.addEventListener("pointercancel", end);
  viewport.addEventListener("pointerleave", end);

  viewport.addEventListener("click", function (e) {
    if (moved > 8) { e.preventDefault(); e.stopPropagation(); moved = 0; }
  }, true);

  sync();
  document.addEventListener("DOMContentLoaded", sync);
  window.addEventListener("pageshow", sync);
  setInterval(sync, 2000);
})();
