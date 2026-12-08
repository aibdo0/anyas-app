/* أنياس — العبادات والمواسم: فصل التذكيرات الموسمية في بطاقة مستقلة أسفل التقويم
   النقل يتم على نفس العناصر (بدون نسخ) فكل المعرّفات ومستمعات الأحداث تبقى كما هي. */
(function () {
  "use strict";

  function build() {
    var content = document.getElementById("worshipContent");
    if (!content) return;
    if (content.querySelector(".worship-card-reminders")) return;

    // عنوان فارغ متبقٍ من نقل القسم إلى صفحته المستقلة
    Array.prototype.forEach.call(content.querySelectorAll(".settings-section-title"), function (t) {
      if (!t.textContent.trim()) t.remove();
    });

    var card = content.querySelector(".worship-card");
    if (!card) return;
    var rows = Array.prototype.slice.call(card.querySelectorAll(".worship-setting"));
    if (rows.length < 2) return;

    var note = card.querySelector(".worship-note");
    var card2 = document.createElement("div");
    card2.className = "worship-card worship-card-reminders";

    var head = document.createElement("div");
    head.className = "worship-card-heading";
    head.textContent = "التذكيرات الموسمية";
    card2.appendChild(head);

    rows.forEach(function (row) { card2.appendChild(row); });
    if (note) card2.appendChild(note);

    card.parentNode.insertBefore(card2, card.nextSibling);
  }

  function init() {
    build();
    window.addEventListener("load", build);
    setTimeout(build, 800);
    setTimeout(build, 2000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
