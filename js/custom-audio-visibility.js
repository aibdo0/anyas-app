/* أنياس — صف «أذان آخر — صوت مخصص»: زر المعاينة (تشغيل/إيقاف) يظهر فقط
   عندما يكون هناك ملف مخصص محفوظ فعلًا، ويختفي مع «لم يتم اختيار ملف». */
(function () {
  "use strict";
  function sync() {
    var cards = document.querySelectorAll(".muezzin-card");
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var custom = card.querySelector('input[type="radio"][value="custom"]');
      if (!custom) continue;
      var buttons = card.querySelectorAll(".preview-button[data-audio]");
      for (var j = 0; j < buttons.length; j++) {
        var btn = buttons[j];
        var saved = null;
        try { saved = localStorage.getItem("anyas_audio_" + btn.dataset.audio); } catch (e) { saved = null; }
        var has = !!saved;
        btn.hidden = !has;
        if (!has && btn.textContent.trim() === "إيقاف") btn.textContent = "تشغيل";
      }
    }
  }
  function start() {
    sync();
    document.addEventListener("click", function () { setTimeout(sync, 80); }, true);
    document.addEventListener("change", function () { setTimeout(sync, 80); }, true);
    var names = document.querySelectorAll(".audio-file-name");
    for (var i = 0; i < names.length; i++) {
      new MutationObserver(sync).observe(names[i], { childList: true, characterData: true, subtree: true });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
