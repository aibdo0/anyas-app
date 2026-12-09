/* إذاعة القرآن الكريم من القاهرة: بث مباشر واحد واضح أعلى صفحة الإذاعة.
   في تطبيق أندرويد يعمل عبر خدمة أمامية في الخلفية مع إشعار ثابت وزر إيقاف،
   وفي المتصفح يعمل بعنصر صوت عادي. الرابط تحقّق منه فعليًا قبل إضافته. */
(function () {
  "use strict";
  var STREAM = "https://stream.radiojar.com/8s5u5tpdtwzuv";
  var TITLE = "إذاعة القرآن الكريم من القاهرة";

  var toggle = document.getElementById("quranRadioToggle");
  var stopButton = document.getElementById("quranRadioStop");
  var stateLabel = document.getElementById("quranRadioState");
  var audio = document.getElementById("radioAudio");
  if (!toggle) return;

  var playing = false;

  function hasNative() {
    return !!(window.AnyasAndroid && typeof window.AnyasAndroid.startRadio === "function");
  }

  function setUI(isPlaying, message) {
    playing = isPlaying;
    toggle.textContent = isPlaying ? "إيقاف" : "تشغيل";
    toggle.setAttribute("aria-pressed", isPlaying ? "true" : "false");
    if (stopButton) stopButton.hidden = !isPlaying;
    if (stateLabel) {
      stateLabel.textContent = message || (isPlaying ? "يُبث الآن · يعمل في الخلفية" : "اضغط تشغيل للاستماع");
    }
  }

  function play() {
    if (!navigator.onLine) { setUI(false, "لا يوجد اتصال بالإنترنت"); return; }
    if (hasNative()) {
      try {
        window.AnyasAndroid.startRadio(STREAM, TITLE);
        setUI(true, "جارٍ التشغيل…");
        setTimeout(function () {
          var live = false;
          try { live = !!window.AnyasAndroid.isRadioPlaying(); } catch (error) { live = true; }
          if (live) setUI(true);
          else setUI(false, "تعذّر التشغيل، تحقّق من الاتصال");
        }, 2600);
      } catch (error) { setUI(false, "تعذّر التشغيل على هذا الجهاز"); }
      return;
    }
    if (!audio) return;
    try {
      audio.src = STREAM;
      var attempt = audio.play();
      if (attempt && attempt.then) {
        attempt.then(function () { setUI(true); }).catch(function () { setUI(false, "تعذّر التشغيل، تحقّق من الاتصال"); });
      } else { setUI(true); }
    } catch (error) { setUI(false, "تعذّر التشغيل، تحقّق من الاتصال"); }
  }

  function stop() {
    if (hasNative()) { try { window.AnyasAndroid.stopRadio(); } catch (error) { } }
    if (audio) {
      try { audio.pause(); } catch (error) { }
      audio.removeAttribute("src");
      try { audio.load(); } catch (error) { }
    }
    setUI(false);
  }

  // حالة الزر تتبع الخدمة فعليًا لا نيّة الضغط: لو توقّف البث من الإشعار، يرجع الزر إلى «تشغيل».
  setInterval(function () {
    if (!playing || !hasNative()) return;
    var live = true;
    try { live = !!window.AnyasAndroid.isRadioPlaying(); } catch (error) { live = true; }
    if (!live) setUI(false, "توقّف البث");
  }, 4000);

  toggle.addEventListener("click", function () { playing ? stop() : play(); });
  if (stopButton) stopButton.addEventListener("click", stop);

  // أي صوت آخر في التطبيق (أذان أو تذكير) له الأولوية على الإذاعة.
  document.addEventListener("anyas:audio-started", function () { if (playing) stop(); });
  window.addEventListener("pagehide", function () { if (!hasNative() && playing) stop(); });

  setUI(false);
})();
