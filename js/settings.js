// =====================================================
// مَآبُ الأوَّاب
// الإعدادات
// الأذان + الوضع الليلي + اللغة
// الإشعارات + الاهتزاز + العبادات والمواسم
// =====================================================


// =====================================================
// مشغل الأذان الرئيسي
// =====================================================


const ANYAS_REMINDER_LEVELS = { low: 35, mid: 65, high: 100 };
function anyasReminderLevelKey() {
  const saved = localStorage.getItem("anyas_reminderLevel");
  return ANYAS_REMINDER_LEVELS[saved] ? saved : null;
}
// قبل اختيار مستوى: يبقى الصوت كما كان فعليًا (قيمة الشريط القديم) فلا يعلو فجأة.
function anyasLegacyReminderVolume() {
  const raw = localStorage.getItem("anyas_adhanVolume");
  const n = raw === null ? 100 : Number(raw);
  return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 100;
}
function anyasReminderVolume() {
  const k = anyasReminderLevelKey();
  return k ? ANYAS_REMINDER_LEVELS[k] : anyasLegacyReminderVolume();
}
window.anyasReminderVolume = anyasReminderVolume;
function anyasPaintReminderLevel() {
  if (!window.AnyasAndroid) {
    const rn = document.getElementById("reminderLevelNote");
    if (rn) rn.textContent = "في الموقع يسري على معاينة الصوت فقط. تذكيرات الخلفية تعمل في تطبيق أندرويد.";
    const mn = document.getElementById("masterVolumeNote");
    if (mn) mn.textContent = "يسري على معاينات الصوت في الموقع. للتذكيرات مستوى منفصل أدناه";
  }
  const k = anyasReminderLevelKey();
  document.querySelectorAll("[data-rlevel]").forEach(b => b.setAttribute("aria-checked", b.dataset.rlevel === k ? "true" : "false"));
  const cur = document.getElementById("reminderLevelCurrent");
  if (cur) { cur.hidden = !!k; cur.textContent = k ? "" : "الحالي: " + String(anyasLegacyReminderVolume()).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]) + "٪ (مستوى مخصص). اختر مستوى ليستبدله."; }
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-rlevel]");
  if (!b) return;
  try { localStorage.setItem("anyas_reminderLevel", b.dataset.rlevel); } catch (_) {}
  anyasPaintReminderLevel();
  try { if (typeof syncAndroidNotificationSettings === "function") syncAndroidNotificationSettings(); } catch (_) {}
});
document.addEventListener("DOMContentLoaded", anyasPaintReminderLevel);

function setupAdhan() {

  const button =
    document.getElementById("adhanButton");

  const audio =
    document.getElementById("adhanAudio");

  if (!button || !audio) return;

  button.addEventListener("click", () => {

    if (audio.paused) {

      syncSelectedMuezzinAudio("adhanAudio", "normalMuezzin", "anyas_normalMuezzin", "normalMuezzinOptions");
      audio.currentTime = 0;

      audio.play()
        .then(() => {

          button.textContent =
            "إيقاف الأذان";

        })
        .catch(error => {

          console.error(
            "تعذر تشغيل الأذان:",
            error
          );

        });

    } else {

      audio.pause();

      button.textContent =
        "تشغيل الأذان";

    }

  });

  audio.addEventListener("ended", () => {

    button.textContent =
      "تشغيل الأذان";

  });

}


// =====================================================
// إعدادات الأذان
// =====================================================

function setupAdhanSettings() {

  const auto =
    document.getElementById("autoAdhan");

  const volume =
    document.getElementById("adhanVolume");

  const volumeValue =
    document.getElementById("volumeValue");
  const muteToggle = document.getElementById("audioMuteToggle");
  const volumeStatus = document.getElementById("audioVolumeStatus");

  const formatVolumeLabel = value => {
    const locale = document.documentElement.lang === "en" ? "en" : "ar";
    return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0, useGrouping: false }).format(value)}%`;
  };

  const testButton =
    document.getElementById("testAdhanButton");

  const testAdhkarButton = document.getElementById("testAdhkarButton");
  const testNotificationButton = document.getElementById("testNotificationButton");
  const testReminderButton = document.getElementById("testReminderButton");
  const audioTestStatus = document.getElementById("audioTestStatus");

  const adhan =
    document.getElementById("adhanAudio");

  const fajr =
    document.getElementById("fajrAudio");

  const savedAuto =
    localStorage.getItem("anyas_autoAdhan");

  const savedVolume =
    localStorage.getItem("anyas_adhanVolume");
  window.anyasAudioMuted = localStorage.getItem("anyas_audio_muted") === "true";
  const renderMuteState = () => {
    const english = document.documentElement.lang === "en";
    if (muteToggle) {
      muteToggle.setAttribute("aria-pressed", String(window.anyasAudioMuted));
      muteToggle.textContent = window.anyasAudioMuted ? (english ? "Unmute" : "إلغاء الكتم") : (english ? "Mute" : "كتم الصوت");
    }
    if (volumeStatus) volumeStatus.textContent = window.anyasAudioMuted ? (english ? "Sound is muted" : "الصوت مكتوم") : (english ? "Sound is on" : "الصوت يعمل");
  };

  const volumeRecoveryKey = "anyas_audio_zero_volume_recovered_v1";
  const recoveredLegacySilentVolume = savedVolume !== null
    && Number(savedVolume) === 0
    && localStorage.getItem(volumeRecoveryKey) !== "done";
  if (recoveredLegacySilentVolume) {
    try {
      localStorage.setItem("anyas_adhanVolume", "70");
      localStorage.setItem(volumeRecoveryKey, "done");
    } catch (error) {
      console.warn("تعذر حفظ استعادة مستوى الصوت:", error);
    }
  }

  if (savedAuto !== null && auto) {

    auto.checked =
      savedAuto === "true";

  }

  const parsedInitialVolume = savedVolume === null ? 100 : Number(savedVolume);
  const storedInitialVolume = Number.isFinite(parsedInitialVolume)
    ? Math.max(0, Math.min(100, parsedInitialVolume))
    : 100;
  const initialVolume = recoveredLegacySilentVolume ? 70 : storedInitialVolume;

  if (volume) {

    volume.value =
      initialVolume;

  }

  if (volumeValue) {

    volumeValue.textContent = formatVolumeLabel(initialVolume);

  }

  applyAudioVolume(initialVolume);
  renderMuteState();

  muteToggle?.addEventListener("click", () => {
    window.anyasAudioMuted = !window.anyasAudioMuted;
    localStorage.setItem("anyas_audio_muted", String(window.anyasAudioMuted));
    applyAudioVolume(Number(volume ? volume.value : initialVolume));
    renderMuteState();
    syncAndroidNotificationSettings();
  });

  if (auto) {

    auto.addEventListener("change", () => {

      localStorage.setItem(
        "anyas_autoAdhan",
        auto.checked
      );

    });

  }

  if (volume) {

    volume.addEventListener("input", () => {

      const value =
        Number(volume.value);

      if (volumeValue) {

        volumeValue.textContent = formatVolumeLabel(value);

      }

      applyAudioVolume(value);

      localStorage.setItem(
        "anyas_adhanVolume",
        value
      );
      syncAndroidNotificationSettings();

    });

    window.addEventListener("anyas:languagechange", () => {
      if (volumeValue) volumeValue.textContent = formatVolumeLabel(Number(volume.value));
      renderMuteState();
    });

  }

  let audioTestStopTimer = null;
  let audioTestRun = 0;
  const playAudioTest = (button, audio, label, audioId) => {
    if (!button || !audio) return;
    button.addEventListener("click", () => {
      const masterVolume = window.anyasAudioMuted ? 0 : (volume ? Number(volume.value) : initialVolume);
      if (masterVolume <= 0) {
        if (audioTestStatus) audioTestStatus.textContent = "مستوى الصوت الموحد صفر؛ ارفعه أولًا لتسمع الاختبار.";
        return;
      }
      const runId = ++audioTestRun;
      if (audioTestStopTimer) window.clearTimeout(audioTestStopTimer);
      stopOtherAudioPreviews(button);
      stopAllAudioExcept(audio);
      if (audioId === "adhanAudio") {
        syncSelectedMuezzinAudio("adhanAudio", "normalMuezzin", "anyas_normalMuezzin", "normalMuezzinOptions");
      }
      audio.currentTime = 0;
      if (audioTestStatus) audioTestStatus.textContent = `جارٍ اختبار ${label}…`;
      let playPromise;
      try {
        playPromise = audio.play();
      } catch (error) {
        showAudioTestError(label, audio, error);
        return;
      }
      Promise.resolve(playPromise).then(() => {
        if (runId !== audioTestRun) return;
        if (audioTestStatus) audioTestStatus.textContent = `بدأ تشغيل عينة ${label}.`;
        audioTestStopTimer = window.setTimeout(() => {
          audio.pause();
          audio.currentTime = 0;
          if (audioTestStatus) audioTestStatus.textContent = `انتهى اختبار ${label}. إذا لم تسمعها، ارفع صوت الوسائط في الهاتف.`;
        }, 3000);
      }).catch(error => { if (runId === audioTestRun) showAudioTestError(label, audio, error); });
    });
  };

  playAudioTest(testButton, adhan, "الأذان", "adhanAudio");
  playAudioTest(testAdhkarButton, document.getElementById("morningWardAudio"), "أذكار الصباح", "morningWardAudio");

  if (testNotificationButton) {
    testNotificationButton.addEventListener("click", () => {
      audioTestRun++;
      if (audioTestStopTimer) window.clearTimeout(audioTestStopTimer);
      stopOtherAudioPreviews(testNotificationButton);
      stopAllAudioExcept(null);
      const masterVolume = window.anyasAudioMuted ? 0 : anyasReminderVolume();
      if (masterVolume <= 0) {
        if (audioTestStatus) audioTestStatus.textContent = "الصوت مكتوم؛ ألغِ الكتم أولًا.";
        return;
      }
      const morningVoice = localStorage.getItem("anyas_morningWardVoice") === "ahmed" ? "adhkar-morning-ahmed-al-nafis.mp3" : "adhkar-morning-mishary-alafasy.mp3";
      if (window.AnyasAndroid && typeof window.AnyasAndroid.testNotificationAndSound === "function") {
        const result = window.AnyasAndroid.testNotificationAndSound(morningVoice, masterVolume / 100);
        const messages = {
          started: "أُرسل إشعار الاختبار وشُغّل صوت الأذكار لبضع ثوانٍ.",
          permission_required: "لم يصل الإشعار: فعّل إذن الإشعارات من إعدادات الهاتف.",
          channel_disabled: "قناة إشعارات أنياس متوقفة في إعدادات الهاتف.",
          volume_muted: "مستوى الصوت الموحد صفر؛ ارفعه أولًا.",
          invalid_audio: "تعذر اختيار ملف صوت الاختبار. أعد اختيار صوت الأذكار الافتراضي.",
          notification_only: "وصل إشعار الاختبار، لكن تعذر بدء صوت الخلفية.",
          failed: "تعذر إرسال اختبار الإشعار والصوت. تحقق من أذونات التطبيق."
        };
        if (audioTestStatus) audioTestStatus.textContent = messages[result] || messages.failed;
        return;
      }
      if (!("Notification" in window)) {
        if (audioTestStatus) audioTestStatus.textContent = "اختبار إشعار النظام متاح في نسخة Android من التطبيق.";
        return;
      }
      const showBrowserTest = permission => {
        if (permission === "granted") {
          new Notification("اختبار إشعار أنياس", { body: "إذا ظهر هذا التنبيه فإذن الإشعارات يعمل." });
          if (audioTestStatus) audioTestStatus.textContent = "تم إرسال إشعار الاختبار. اختبر صوت الأذان والأذكار من الزرين المجاورين.";
        } else if (audioTestStatus) {
          audioTestStatus.textContent = "لم يُسمح بإشعارات المتصفح؛ فعّل الإذن ثم أعد الاختبار.";
        }
      };
      if (Notification.permission === "granted") showBrowserTest("granted");
      else if (Notification.permission === "denied") showBrowserTest("denied");
      else Notification.requestPermission().then(showBrowserTest).catch(() => showBrowserTest("denied"));
    });
  }

  testReminderButton?.addEventListener("click", async () => {
    audioTestRun++;
    stopOtherAudioPreviews(testReminderButton);
    stopAllAudioExcept(null);
    const testVolume = window.anyasAudioMuted ? 0 : (volume ? Number(volume.value) : initialVolume);
    if (testVolume <= 0) {
      if (audioTestStatus) audioTestStatus.textContent = "الصوت مكتوم أو مستواه صفر؛ ألغِ الكتم وارفع الصوت أولًا.";
      return;
    }
    const audio = document.getElementById("morningWardAudio");
    if (audio) { audio.currentTime = 0; audio.play().catch(() => {}); }
    const voice = localStorage.getItem("anyas_morningWardVoice") === "ahmed" ? "adhkar-morning-ahmed-al-nafis.mp3" : "adhkar-morning-mishary-alafasy.mp3";
    if (window.AnyasAndroid && typeof window.AnyasAndroid.testNotificationAndSound === "function") {
      const result = window.AnyasAndroid.testNotificationAndSound(voice, testVolume / 100);
      if (audioTestStatus) audioTestStatus.textContent = result === "started" ? "تم اختبار التذكير كاملًا: الإشعار والصوت." : "تعذر اختبار التذكير؛ تحقق من الأذونات وإعدادات البطارية.";
      return;
    }
    if (!("Notification" in window)) {
      if (audioTestStatus) audioTestStatus.textContent = "تم اختبار الصوت؛ إشعار النظام متاح في نسخة Android.";
      return;
    }
    const showTest = permission => {
      if (permission === "granted") {
        const title = "اختبار تذكير أنياس";
        const body = "إذا ظهر هذا التنبيه وعمل الصوت، فالتذكيرات جاهزة.";
        new Notification(title, { body, tag: "anyas-reminder-test", icon: "assets/anyas-app-icon.png" });
        recordAnyasNotification(title, body, "anyas-reminder-test");
        if (audioTestStatus) audioTestStatus.textContent = "تم اختبار التذكير كاملًا: الإشعار والصوت.";
      } else if (audioTestStatus) audioTestStatus.textContent = "تم اختبار الصوت، لكن إذن الإشعارات غير مفعّل.";
    };
    if (Notification.permission === "granted") showTest("granted");
    else if (Notification.permission === "denied") showTest("denied");
    else Notification.requestPermission().then(showTest).catch(() => showTest("denied"));
  });

  setupAudioLibrary();

  function applyAudioVolume(value) {

    const normalized =
      value / 100;
    const effectiveVolume = window.anyasAudioMuted ? 0 : normalized;

    document.querySelectorAll("audio").forEach(audioElement => {
      audioElement.volume = effectiveVolume;
    });
    [window.anyasMuezzinPreview, window.anyasAyatPreview, window.anyasAdhkarPreview]
      .forEach(preview => { if (preview) preview.volume = effectiveVolume; });

  }

}


function setupBeforeFajrReminder() {
  const toggle = document.getElementById("beforeFajrReminder");
  const button = document.getElementById("beforeFajrPreviewButton");
  const audio = document.getElementById("beforeFajrAudio");
  if (!toggle || !button || !audio) return;

  toggle.checked = localStorage.getItem("anyas_beforeFajrReminder") === "true";
  toggle.addEventListener("change", () => {
    localStorage.setItem("anyas_beforeFajrReminder", String(toggle.checked));
    if (typeof syncAndroidNotificationSettings === "function") syncAndroidNotificationSettings();
  });

  button.addEventListener("click", () => {
    if (audio.paused) {
      audio.currentTime = 0;
      audio.play().then(() => { button.textContent = "إيقاف"; }).catch(error => {
        console.error("تعذر تشغيل تنبيه الفجر:", error);
        button.textContent = "تشغيل";
      });
    } else {
      audio.pause();
      audio.currentTime = 0;
      button.textContent = "تشغيل";
    }
    audio.onended = () => { button.textContent = "تشغيل"; };
  });
}

function checkBeforeFajrReminder() {
  const toggle = document.getElementById("beforeFajrReminder");
  const audio = document.getElementById("beforeFajrAudio");
  const fajrTime = window.todayTimings?.Fajr;
  if (!toggle?.checked || !audio || !fajrTime) return;

  const [hour, minute] = String(fajrTime).split(":").map(Number);
  const fajrMinutes = hour * 60 + minute;
  const targetMinutes = fajrMinutes - 30;
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const todayKey = now.toDateString();
  const reminderKey = `${todayKey}-before-fajr-30`;
  const isDue = Number.isFinite(targetMinutes)
    && currentMinutes >= targetMinutes
    && currentMinutes <= targetMinutes + 1;
  if (!isDue || window.lastBeforeFajrReminder === reminderKey) return;

  window.lastBeforeFajrReminder = reminderKey;
  audio.currentTime = 0;
  audio.play().catch(error => console.error("تعذر تشغيل تنبيه الفجر تلقائيًا:", error));
}

function setupAyatKursiVoices() {
  const options = document.getElementById("ayatKursiOptions");
  const audio = document.getElementById("ayatKursiAudio");
  if (!options || !audio) return;

  const radios = options.querySelectorAll('input[name="ayatKursiVoice"]');
  const saved = localStorage.getItem("anyas_ayatKursiVoice") || "mishary";
  const selected = Array.from(radios).find(radio => radio.value === saved) || radios[0];
  if (!selected) return;
  selected.checked = true;

  const applySource = radio => {
    if (!radio?.dataset.audioSource) return;
    audio.src = radio.dataset.audioSource;
    audio.load();
  };
  applySource(selected);

  radios.forEach(radio => radio.addEventListener("change", () => {
    if (!radio.checked) return;
    localStorage.setItem("anyas_ayatKursiVoice", radio.value);
    applySource(radio);
    if (typeof syncAndroidNotificationSettings === "function") syncAndroidNotificationSettings();
  }));

  options.querySelectorAll("[data-ayat-preview]").forEach(button => {
    button.addEventListener("click", () => {
      if (button._ayatPreview) {
        button._ayatPreview.pause();
        button._ayatPreview.currentTime = 0;
        button._ayatPreview = null;
        button.textContent = "تشغيل";
        return;
      }
      stopOtherAudioPreviews(button);
      stopAllAudioExcept(null);
      const preview = new Audio(button.dataset.ayatPreview);
      preview.volume = audio.volume;
      button._ayatPreview = preview;
      window.anyasAyatPreview = preview;
      window.anyasAyatPreviewButton = button;
      button.textContent = "إيقاف";
      preview.play().catch(() => { button.textContent = "تشغيل"; button._ayatPreview = null; });
      preview.onended = () => { button.textContent = "تشغيل"; button._ayatPreview = null; };
    });
  });
}


// =====================================================
// رفع الأصوات المخصصة — حفظ ومعاينة محلية
// =====================================================

const DEFAULT_MUEZZIN_SOURCES = {
  adhanAudio: "audio/adhan.mp3?v=20261002-1",
  fajrAudio: "audio/fajr.mp3"
};

const MAX_MUEZZIN_FILE_SIZE = 15 * 1024 * 1024;
const MAX_WEB_MUEZZIN_FILE_SIZE = 4 * 1024 * 1024;

// مواضع الصوت المخصص في أندرويد: منتظم وفجر.
const CUSTOM_ADHAN_SLOTS = { adhanAudio: "normal", fajrAudio: "fajr" };

function nativeAdhanBridge() {
  const bridge = window.AnyasAndroid;
  return bridge && typeof bridge.saveCustomAdhan === "function" && typeof bridge.customAdhanInfo === "function" ? bridge : null;
}

function nativeAdhanJson(call) {
  try {
    const raw = call();
    return typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch (error) {
    return null;
  }
}

// الصوت المخصص يُقدَّم للصفحة من مساحة التطبيق نفسها، فيعمل بعد إعادة التشغيل.
function customAdhanUrl(fileName) {
  return `${location.origin}/local/${encodeURIComponent(fileName)}`;
}

function restoreDefaultMuezzinAudio(audioId) {
  const audio = document.getElementById(audioId);
  const source = DEFAULT_MUEZZIN_SOURCES[audioId];
  if (!audio || !source) return;
  audio.src = source;
  audio.load();
}

function syncSelectedMuezzinAudio(audioId, radioName, storageKey, optionsId) {
  const audio = document.getElementById(audioId);
  const options = document.getElementById(optionsId);
  if (!audio || !options) return;

  const savedChoice = localStorage.getItem(storageKey) || "default";
  const selected = options.querySelector(`input[name="${radioName}"][value="${savedChoice}"]`)
    || options.querySelector(`input[name="${radioName}"][value="default"]`);
  if (!selected) return;

  if (selected.dataset.audioSource) {
    audio.src = selected.dataset.audioSource;
    audio.load();
  } else if (selected.value === "custom") {
    const customSource = localStorage.getItem(`anyas_audio_${audioId}`);
    if (customSource) {
      audio.src = customSource;
      audio.load();
    }
  } else {
    restoreDefaultMuezzinAudio(audioId);
  }
}

function setupAudioLibrary() {
  const audioGroups = Array.from(document.querySelectorAll(".audio-library-group"));
  audioGroups.forEach(group => group.addEventListener("toggle", () => {
    if (!group.open) return;
    if (group.hasAttribute("data-independent")) return; // أقسام صفحة الأصوات الثلاثة تُفتح مستقلة
    audioGroups.forEach(other => { if (other !== group && !other.hasAttribute("data-independent")) other.open = false; });
  }));

  document.querySelectorAll("[data-audio-upload]").forEach(input => {
    const audioId = input.dataset.audioUpload;
    const nameId = input.dataset.audioName;
    const customRadioId = input.dataset.muezzinRadio || "";
    const selectedId = audioId === "adhanAudio"
      ? "normalMuezzinSelected"
      : audioId === "fajrAudio"
        ? "fajrMuezzinSelected"
        : "";
    const audio = document.getElementById(audioId);
    const name = document.getElementById(nameId);
    const selected = selectedId ? document.getElementById(selectedId) : null;
    const status = document.getElementById(`${audioId}Status`);
    const deleteButton = document.querySelector(`[data-audio-delete="${audioId}"]`);
    const applyButton = document.querySelector(`[data-audio-apply="${audioId}"]`);
    const customRadio = customRadioId ? document.getElementById(customRadioId) : null;
    if (!audio) return;

    const slot = CUSTOM_ADHAN_SLOTS[audioId] || "";
    const native = nativeAdhanBridge();
    const savedName = localStorage.getItem(`anyas_audio_name_${audioId}`);
    const savedSource = localStorage.getItem(`anyas_audio_${audioId}`);

    // اسم يختاره المستخدم للصوت المخصص، يُحفظ معه ويظهر مكان اسم الملف.
    const labelKey = `anyas_audio_label_${audioId}`;
    let label = localStorage.getItem(labelKey) || "";
    const labelInput = document.querySelector(`[data-audio-label="${audioId}"]`);
    const labelRow = labelInput ? labelInput.closest(".audio-label-row") : null;
    // اسم الملف الخام لا يظهر للمستخدم: إما الاسم الذي اختاره، أو «صوت مخصص».
    const shownName = fileName => label || "صوت مخصص";

    const markSaved = (fileName, source) => {
      audio.src = source;
      audio.load();
      if (name) {
        name.textContent = shownName(fileName);
        name.title = fileName;
      }
      if (selected) selected.textContent = shownName(fileName);
      if (deleteButton) deleteButton.hidden = false;
      if (labelRow) labelRow.hidden = false;
      if (labelInput && labelInput.value !== label) labelInput.value = label;
    };

    const markEmpty = () => {
      if (name) name.textContent = "لم يتم اختيار ملف";
      if (deleteButton) deleteButton.hidden = true;
      if (applyButton) applyButton.hidden = true;
      if (labelRow) labelRow.hidden = true;
      if (labelInput) labelInput.value = "";
    };

    labelInput?.addEventListener("input", () => {
      label = labelInput.value.trim();
      if (label) localStorage.setItem(labelKey, label);
      else localStorage.removeItem(labelKey);
      const fileName = localStorage.getItem(`anyas_audio_name_${audioId}`) || "صوت مخصص";
      if (name) name.textContent = shownName(fileName);
      if (selected && customRadio?.checked) selected.textContent = shownName(fileName);
    });

    if (native && slot) {
      // أندرويد: الملف محفوظ في مساحة التطبيق، والحالة تُقرأ من هناك لا من تخزين الصفحة.
      const info = nativeAdhanJson(() => native.customAdhanInfo(slot));
      if (info && info.exists && info.file) {
        markSaved(savedName || "صوت مخصص", customAdhanUrl(info.file));
        if (customRadio) {
          customRadio.checked = true;
          if (input.dataset.muezzinName) localStorage.setItem(`anyas_${input.dataset.muezzinName}`, "custom");
        }
        if (applyButton) applyButton.hidden = true;
      } else {
        localStorage.removeItem(`anyas_audio_${audioId}`);
        localStorage.removeItem(`anyas_audio_name_${audioId}`);
        localStorage.removeItem(`anyas_audio_file_${audioId}`);
        markEmpty();
      }
    } else if (savedSource) {
      markSaved(savedName || "صوت مخصص", savedSource);
      if (customRadio) {
        customRadio.checked = true;
        if (input.dataset.muezzinName) localStorage.setItem(`anyas_${input.dataset.muezzinName}`, "custom");
      }
      if (applyButton) applyButton.hidden = true;
    }

    input.addEventListener("change", () => {
      const file = input.files?.[0];
      if (!file) return;
      if (!file.type.startsWith("audio/")) {
        if (status) status.textContent = "الملف غير صالح — اختر ملفًا صوتيًا فقط";
        input.value = "";
        return;
      }
      if (file.size > MAX_MUEZZIN_FILE_SIZE) {
        if (status) status.textContent = "الملف كبير جدًا — الحد الأقصى 15 ميجابايت";
        input.value = "";
        return;
      }
      const fail = message => {
        if (status) status.textContent = message;
        input.value = "";
      };
      if (native && slot) {
        // يُنسخ الملف إلى مساحة التطبيق (content:// يموت بعد إعادة التشغيل) ثم يُقرأ من هناك.
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || "");
          const comma = dataUrl.indexOf(",");
          const base64 = comma >= 0 ? dataUrl.slice(comma + 1) : "";
          if (!base64) { fail("تعذر قراءة الملف — جرّب ملفًا آخر"); return; }
          const saved = nativeAdhanJson(() => native.saveCustomAdhan(slot, base64, file.name));
          if (!saved || !saved.ok || !saved.file) { fail("تعذر حفظ الملف داخل التطبيق — جرّب ملفًا آخر"); return; }
          localStorage.removeItem(`anyas_audio_${audioId}`);
          localStorage.setItem(`anyas_audio_name_${audioId}`, file.name);
          localStorage.setItem(`anyas_audio_file_${audioId}`, saved.file);
          markSaved(file.name, customAdhanUrl(saved.file));
          if (status) status.textContent = "تم حفظ الصوت — يمكنك تغييره أو حذفه";
          if (applyButton) applyButton.hidden = false;
          if (typeof window.syncAndroidNotificationSettings === "function") window.syncAndroidNotificationSettings();
        };
        reader.onerror = () => fail("تعذر قراءة الملف — جرّب ملفًا آخر");
        reader.readAsDataURL(file);
        return;
      }
      if (file.size > MAX_WEB_MUEZZIN_FILE_SIZE) {
        fail("الملف كبير على التخزين في المتصفح — الحد ٤ ميجابايت");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const source = String(reader.result || "");
        try {
          localStorage.setItem(`anyas_audio_${audioId}`, source);
          localStorage.setItem(`anyas_audio_name_${audioId}`, file.name);
        } catch (error) {
          fail("تعذر حفظ الصوت في المتصفح — جرّب ملفًا أصغر");
          return;
        }
        markSaved(file.name, source);
        if (status) status.textContent = "تم حفظ الصوت — يمكنك تغييره أو حذفه";
        if (applyButton) applyButton.hidden = false;
      };
      reader.onerror = () => fail("تعذر قراءة الملف — جرّب ملفًا آخر");
      reader.readAsDataURL(file);
    });

    deleteButton?.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      localStorage.removeItem(`anyas_audio_${audioId}`);
      localStorage.removeItem(`anyas_audio_name_${audioId}`);
      localStorage.removeItem(`anyas_audio_file_${audioId}`);
      localStorage.removeItem(labelKey);
      label = "";
      if (labelInput) labelInput.value = "";
      if (labelRow) labelRow.hidden = true;
      const bridge = nativeAdhanBridge();
      const slot = CUSTOM_ADHAN_SLOTS[audioId] || "";
      if (bridge && slot) {
        try { bridge.clearCustomAdhan(slot); } catch (error) { /* يُحذف عند المحاولة التالية */ }
      }
      restoreDefaultMuezzinAudio(audioId);
      if (name) name.textContent = "لم يتم اختيار ملف";
      if (selected) selected.textContent = audioId === "fajrAudio" ? "مشاري العفاسي" : "مشاري العفاسي";
      if (status) status.textContent = "تم حذف الصوت والعودة إلى مشاري العفاسي";
      if (deleteButton) deleteButton.hidden = true;
      if (applyButton) applyButton.hidden = true;
      if (customRadio) customRadio.checked = false;
      const defaultRadio = document.querySelector(`input[name="${input.dataset.muezzinName}"][value="default"]`);
      if (defaultRadio) {
        defaultRadio.checked = true;
        defaultRadio.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });

    applyButton?.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      if (!customRadio) return;
      customRadio.checked = true;
      customRadio.dispatchEvent(new Event("change", { bubbles: true }));
      if (applyButton) applyButton.hidden = true;
      if (status) status.textContent = "تم اعتماد الصوت المخصص";
    });
  });

}


// =====================================================
function setupAdhkarAudioControls() {
  document.querySelectorAll("[data-adhkar-preview]").forEach(button => {
    button.addEventListener("click", () => {
      const audio = document.getElementById(button.dataset.adhkarPreview);
      if (!audio) return;
      if (button._adhkarPreview) {
        button._adhkarPreview.pause();
        button._adhkarPreview.currentTime = 0;
        button._adhkarPreview = null;
        button.textContent = "تشغيل";
        return;
      }
      stopOtherAudioPreviews(button);
      stopAllAudioExcept(audio);
      audio.currentTime = 0;
      button._adhkarPreview = audio;
      window.anyasAdhkarPreview = audio;
      window.anyasAdhkarPreviewButton = button;
      button.textContent = "إيقاف";
      audio.play().catch(() => { button.textContent = "تشغيل"; button._adhkarPreview = null; });
      audio.onended = () => { button.textContent = "تشغيل"; button._adhkarPreview = null; };
    });
  });
}

function setupAdhkarVoiceChoices() {
  const choices = [
    { id: "morningWardVoice", storage: "anyas_morningWardVoice", audioId: "morningWardAudio", mishary: "audio/adhkar-morning-mishary-alafasy.mp3?v=20261003-1", ahmed: "audio/adhkar-morning-ahmed-al-nafis.mp3" },
    { id: "eveningWardVoice", storage: "anyas_eveningWardVoice", audioId: "eveningWardAudio", mishary: "audio/adhkar-evening-mishary-alafasy.mp3?v=20261003-1", ahmed: "audio/adhkar-evening-ahmed-al-nafis.mp3" }
  ];
  choices.forEach(choice => {
    const select = document.getElementById(choice.id);
    const audio = document.getElementById(choice.audioId);
    if (!select || !audio) return;
    const saved = localStorage.getItem(choice.storage) === "ahmed" ? "ahmed" : "mishary";
    select.value = saved;
    const apply = value => {
      const source = audio.querySelector("source");
      if (!source) return;
      const selectedSource = value === "ahmed" ? choice.ahmed : choice.mishary;
      source.src = window.AnyasAudio?.source(selectedSource) || selectedSource;
      audio.dataset.audioSource = selectedSource.split("?")[0];
      audio.load();
    };
    apply(saved);
    select.addEventListener("change", () => {
      const value = select.value === "ahmed" ? "ahmed" : "mishary";
      localStorage.setItem(choice.storage, value);
      apply(value);
      if (typeof syncAndroidNotificationSettings === "function") syncAndroidNotificationSettings();
    });
  });
}

function recordAnyasNotification(title, body, tag) {
  const safeTag = String(tag || `anyas-${Date.now()}`);
  if (window.AnyasAndroid && typeof window.AnyasAndroid.recordNotification === "function") {
    window.AnyasAndroid.recordNotification(safeTag, title, body);
    window.dispatchEvent(new Event("anyas-notification-recorded"));
    return;
  }
  try {
    const storageKey = "anyas_notification_history";
    const now = Date.now();
    const history = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (history.some(item => item?.tag === safeTag && Math.abs(now - Number(item.timestamp)) < 90_000)) return;
    const entry = { id: `${safeTag}-${now}-${Math.random().toString(36).slice(2, 7)}`, tag: safeTag, title: String(title || "أنياس"), body: String(body || ""), timestamp: now, read: false };
    localStorage.setItem(storageKey, JSON.stringify([entry, ...history].slice(0, 100)));
    window.dispatchEvent(new Event("anyas-notification-recorded"));
  } catch (error) {
    console.warn("تعذر حفظ سجل الإشعارات محليًا:", error);
  }
}

const ANYAS_REMINDER_SCHEDULE_CONFIG = Object.freeze({
  notifyAyatKursi: { defaultMode: "beforeMaghrib", defaultTime: "18:00", minTime: "00:00", maxTime: "23:59", suggestedSummary: "قبل المغرب بنصف ساعة" },
  notifyWardAwakening: { defaultMode: "suggested", defaultTime: "04:30", minTime: "03:00", maxTime: "11:59", suggestedSummary: "المقترح · ٤:٣٠ ص" },
  notifyWardMorning: { defaultMode: "suggested", defaultTime: "05:30", minTime: "04:00", maxTime: "11:59", suggestedSummary: "المقترح · ٥:٣٠ ص" },
  notifyWardEvening: { defaultMode: "suggested", defaultTime: "15:30", minTime: "12:00", maxTime: "23:59", suggestedSummary: "المقترح · ٣:٣٠ م" },
  notifyWardSleep: { defaultMode: "suggested", defaultTime: "20:00", minTime: "18:00", maxTime: "23:59", suggestedSummary: "المقترح · ٨:٠٠ م" }
});

function anyasParseClockMinutes(value) {
  const match = String(value || "").match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59 ? hours * 60 + minutes : null;
}

function anyasNormalizeClock(value) {
  const minutes = anyasParseClockMinutes(value);
  return minutes === null ? null : `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

function anyasIsReminderTimeValid(id, value) {
  const config = ANYAS_REMINDER_SCHEDULE_CONFIG[id];
  const minutes = anyasParseClockMinutes(value);
  const minimum = config && anyasParseClockMinutes(config.minTime);
  const maximum = config && anyasParseClockMinutes(config.maxTime);
  return minutes !== null && minimum !== null && maximum !== null && minutes >= minimum && minutes <= maximum;
}

function anyasReminderScheduleKey(id, part) {
  return `anyas_reminder_schedule_${id}_${part}`;
}

function anyasGetReminderSchedule(id) {
  const config = ANYAS_REMINDER_SCHEDULE_CONFIG[id];
  if (!config) return null;
  const savedMode = localStorage.getItem(anyasReminderScheduleKey(id, "mode"));
  const validModes = id === "notifyAyatKursi" ? ["beforeMaghrib", "custom"] : ["suggested", "custom"];
  const mode = validModes.includes(savedMode) ? savedMode : config.defaultMode;
  const savedTime = localStorage.getItem(anyasReminderScheduleKey(id, "time"));
  const time = anyasIsReminderTimeValid(id, savedTime) ? anyasNormalizeClock(savedTime) : config.defaultTime;
  return { mode, time };
}

function anyasReminderTargetMinute(id, maghribMinute = null) {
  const config = ANYAS_REMINDER_SCHEDULE_CONFIG[id];
  const selection = anyasGetReminderSchedule(id);
  if (!config || !selection) return null;
  if (id === "notifyAyatKursi" && selection.mode === "beforeMaghrib") {
    return maghribMinute === null ? null : (maghribMinute - 30 + 1440) % 1440;
  }
  return anyasParseClockMinutes(selection.mode === "custom" ? selection.time : config.defaultTime);
}

function anyasFormatReminderTime(value) {
  const minutes = anyasParseClockMinutes(value);
  if (minutes === null) return value || "";
  const hours = Math.floor(minutes / 60);
  const format = new Intl.NumberFormat("ar-EG", { useGrouping: false });
  const formatMinute = new Intl.NumberFormat("ar-EG", { useGrouping: false, minimumIntegerDigits: 2 });
  return `${format.format(hours % 12 || 12)}:${formatMinute.format(minutes % 60)} ${hours < 12 ? "ص" : "م"}`;
}

function checkDailyAdhkarNotifications() {
  if (window.anyasIsQuietHours?.()) return;
  const schedule = [
    { id: "notifyWardSahar", key: "sahar", title: "أذكار السحر", body: "ٱلصَّٰبِرِينَ وَٱلصَّٰدِقِينَ وَٱلْقَٰنِتِينَ وَٱلْمُنفِقِينَ وَٱلْمُسْتَغْفِرِينَ بِٱلْأَسْحَارِ\n﴿ سورة آل عمران · آية 17 ﴾", minute: 120, audioId: "saharAudio" },
    { id: "notifyWardAwakening", key: "awakening", title: "أذكار الاستيقاظ", body: "ابدأ يومك بذكر الله.", minute: 270, audioId: "wakeupWardAudio" },
    { id: "notifyWardMorning", key: "morning", title: "أذكار الصباح", body: "حان وقت أذكار الصباح.", minute: 330, audioId: "morningWardAudio" },
    { id: "notifyWardGeneral", key: "general", title: "أذكار اليوم", body: "ٱلْمَالُ وَٱلْبَنُونَ زِينَةُ ٱلْحَيَوٰةِ ٱلدُّنْيَا وَٱلْبَٰقِيَٰتُ ٱلصَّٰلِحَٰتُ خَيْرٌ عِندَ رَبِّكَ ثَوَابًا وَخَيْرٌ أَمَلًا\n﴿ سورة الكهف · آية 46 ﴾", minute: 720, audioId: "generalWardAudio" },
    { id: "notifyWardEvening", key: "evening", title: "أذكار المساء", body: "حان وقت أذكار المساء.", minute: 930, audioId: "eveningWardAudio" },
    { id: "notifyWardSleep", key: "sleep", title: "أذكار النوم", body: "اختم يومك بأذكار النوم.", minute: 1200, audioId: "sleepWardAudio" }
  ];
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const dayKey = now.toDateString();
  window.anyasDailyNotificationFired ||= {};

  schedule.forEach(item => {
    const enabled = localStorage.getItem(`anyas_${item.id}`) === "true";
    const targetMinute = ANYAS_REMINDER_SCHEDULE_CONFIG[item.id] ? anyasReminderTargetMinute(item.id) : item.minute;
    if (!enabled || targetMinute === null || currentMinutes < targetMinute || currentMinutes > targetMinute + 1) return;
    const firedKey = `${dayKey}-${item.key}`;
    if (window.anyasDailyNotificationFired[firedKey]) return;
    window.anyasDailyNotificationFired[firedKey] = true;

    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(item.title, { body: item.body, tag: `anyas-${item.key}`, icon: "assets/anyas-app-icon.png", badge: "assets/anyas-app-icon.png", dir: "rtl", lang: "ar" });
      recordAnyasNotification(item.title, item.body, `anyas-${item.key}`);
    }
    if (localStorage.getItem("anyas_notificationSound") !== "false" && item.audioId) {
      const audio = document.getElementById(item.audioId);
      if (audio) { audio.currentTime = 0; audio.play().catch(() => {}); }
    }
  });
}


function checkPrayerReminderNotifications() {
  if (window.anyasIsQuietHours?.()) return;
  if (localStorage.getItem("anyas_notifyPrayerSoon") !== "true") return;
  const timings = window.todayTimings;
  if (!timings) return;
  const sounds = {
    Fajr: "beforePrayerFajrAudio",
    Dhuhr: "beforePrayerDhuhrAudio",
    Asr: "beforePrayerAsrAudio",
    Maghrib: "beforePrayerMaghribAudio",
    Isha: "beforePrayerIshaAudio"
  };
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const dayKey = now.toDateString();
  window.anyasPrayerReminderFired ||= {};
  Object.entries(sounds).forEach(([prayer, audioId]) => {
    const match = String(timings[prayer] || "").match(/(\d{1,2}):(\d{2})/);
    if (!match) return;
    const prayerMinutes = Number(match[1]) * 60 + Number(match[2]);
    const target = (prayerMinutes - 15 + 1440) % 1440;
    if (currentMinutes < target || currentMinutes > target + 1) return;
    const key = `${dayKey}-${prayer}`;
    if (window.anyasPrayerReminderFired[key]) return;
    window.anyasPrayerReminderFired[key] = true;
    if ("Notification" in window && Notification.permission === "granted") {
      const names = { Fajr: "الفجر", Dhuhr: "الظهر", Asr: "العصر", Maghrib: "المغرب", Isha: "العشاء" };
      const title = `اقتربت صلاة ${prayer === "Dhuhr" && new Date().getDay() === 5 ? "الجمعة" : names[prayer]}`;
      const body = "تبقّى ربع ساعة على موعد الصلاة.";
      new Notification(title, { body, tag: `anyas-prayer-${prayer}`, icon: "assets/anyas-app-icon.png", badge: "assets/anyas-app-icon.png", dir: "rtl", lang: "ar" });
      recordAnyasNotification(title, body, `anyas-prayer-${prayer}`);
    }
    if (localStorage.getItem("anyas_notificationSound") !== "false") {
      const audio = document.getElementById(audioId);
      if (audio) { audio.currentTime = 0; audio.play().catch(() => {}); }
    }
  });
}

function fireOptionalReminder(id, key, title, body, audioId, dayKey = new Date().toDateString()) {
  if (window.anyasIsQuietHours?.()) return;
  if (localStorage.getItem(`anyas_${id}`) !== "true") return;
  const firedKey = `anyas_optional_${key}_${dayKey}`;
  if (localStorage.getItem(firedKey) === "true") return;
  localStorage.setItem(firedKey, "true");
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(title, { body, tag: `anyas-${key}`, icon: "assets/anyas-app-icon.png", badge: "assets/anyas-app-icon.png", dir: "rtl", lang: "ar" });
    recordAnyasNotification(title, body, `anyas-${key}`);
  }
  if (localStorage.getItem("anyas_notificationSound") !== "false" && audioId) {
    const audio = document.getElementById(audioId);
    if (audio) { audio.currentTime = 0; audio.play().catch(() => {}); }
  }
}

function checkLastThirdNotification() {
  const timings = window.todayTimings;
  if (localStorage.getItem("anyas_notifyLastThird") !== "true" || !timings) return;
  const parseToday = value => {
    const match = String(value || "").match(/(\d{1,2}):(\d{2})/);
    if (!match) return null;
    const date = new Date();
    date.setHours(Number(match[1]), Number(match[2]), 0, 0);
    return date;
  };
  const now = new Date();
  const fajr = parseToday(timings.Fajr);
  const maghrib = parseToday(timings.Maghrib);
  if (!fajr || !maghrib) return;
  let nightStart;
  let nightEnd;
  if (now < fajr) {
    nightStart = new Date(maghrib.getTime() - 24 * 60 * 60 * 1000);
    nightEnd = fajr;
  } else if (now >= maghrib) {
    nightStart = maghrib;
    nightEnd = new Date(fajr.getTime() + 24 * 60 * 60 * 1000);
  } else return;
  const target = new Date(nightStart.getTime() + (nightEnd.getTime() - nightStart.getTime()) * (2 / 3));
  if (now < target || now > new Date(target.getTime() + 2 * 60 * 1000)) return;
  fireOptionalReminder("notifyLastThird", "last-third", "الثلث الأخير من الليل", "حان وقت قيام الليل والدعاء.", "qiyamReminderAudio", nightStart.toDateString());
}

function checkAdditionalReminders() {
  if (window.anyasIsQuietHours?.()) return;
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const withinMinute = target => currentMinutes >= target && currentMinutes <= target + 1;
  const timings = window.todayTimings || {};
  const timeMinutes = value => {
    const match = String(value || "").match(/(\d{1,2}):(\d{2})/);
    return match ? Number(match[1]) * 60 + Number(match[2]) : null;
  };

  if (withinMinute(750)) fireOptionalReminder("notifyHadith", "hadith", "حديث اليوم", "تذكير بحديث اليوم.", "hadithReminderAudio");
  if (withinMinute(600)) fireOptionalReminder("notifySalawat", "salawat-1", "الصلاة على النبي ﷺ", "أكثر من الصلاة والسلام على النبي ﷺ.", "salawatReminderOneAudio");
  if (withinMinute(1020)) fireOptionalReminder("notifySalawat", "salawat-2", "الصلاة على النبي ﷺ", "أكثر من الصلاة والسلام على النبي ﷺ.", "salawatReminderTwoAudio");
  if (withinMinute(840)) fireOptionalReminder("notifyBaqiyat", "baqiyat", "الباقيات الصالحات", "سبحان الله والحمد لله ولا إله إلا الله والله أكبر.", "baqiyatReminderAudio");
  const sunrise = timeMinutes(timings.Sunrise);
  if (sunrise !== null && withinMinute(sunrise)) fireOptionalReminder("notifySunrise", "sunrise", "الشروق", "ابدأ صباحك بذكر الله.", "sunriseReminderAudio");
  const maghrib = timeMinutes(timings.Maghrib);
  const ayatKursiMinute = anyasReminderTargetMinute("notifyAyatKursi", maghrib);
  const ayatKursiMode = anyasGetReminderSchedule("notifyAyatKursi")?.mode;
  const ayatKursiBody = ayatKursiMode === "custom" ? "حان موعد تذكيرك بقراءة آية الكرسي." : "تذكير بقراءة آية الكرسي قبل أذان المغرب بنصف ساعة.";
  if (ayatKursiMinute !== null && withinMinute(ayatKursiMinute)) fireOptionalReminder("notifyAyatKursi", "ayat-kursi", "آية الكرسي", ayatKursiBody, "ayatKursiAudio");
  if (sunrise !== null && withinMinute((sunrise + 30) % 1440)) fireOptionalReminder("notifyDuha", "duha", "صلاة الضحى", "حان وقت صلاة الضحى.", "duhaReminderAudio");

  const weekday = now.getDay();
  if (weekday === 3 && withinMinute(1200)) {
    fireOptionalReminder("notifyFastingThursday1", "fasting-thursday-1", "صيام الخميس", "تذكير بصيام يوم الخميس.", "fastingThursdayOneAudio");
  }
  if (weekday === 3 && withinMinute(maghrib !== null ? (maghrib + 30) % 1440 : 1200)) {
    fireOptionalReminder("notifyFastingThursday2", "fasting-thursday-2", "صيام الخميس", "تذكير بصيام يوم الخميس.", "fastingThursdayTwoAudio");
  }
  if (weekday === 0 && withinMinute(1200)) fireOptionalReminder("notifyFastingMonday", "fasting-monday", "صيام الاثنين", "تذكير بصيام يوم الاثنين.", "fastingMondayAudio");
  if (weekday === 6 && withinMinute(1200)) fireOptionalReminder("notifyFastingFisabilillah", "fasting-fisabilillah", "صيام في سبيل الله", "تذكير بالصيام في سبيل الله.", "fastingFisabilillahAudio");

  // رجب: التذكير مساءً كبقية التذكيرات — ليلة أول رجب لصيامه، وليلة ٢٧ ليلة الإسراء والمعراج.
  const hijriToday = typeof getDisplayedHijriParts === "function" ? getDisplayedHijriParts(now) : null;
  const hijriTomorrow = typeof getDisplayedHijriParts === "function" ? getDisplayedHijriParts(new Date(now.getTime() + 86400000)) : null;
  if (hijriTomorrow && Number(hijriTomorrow.month) === 7 && Number(hijriTomorrow.day) === 1 && withinMinute(1200)) {
    fireOptionalReminder("notifyRajabFasting", "rajab-fasting", "صيام رجب", "غدًا أول رجب، وهو من الأشهر الحرم.");
  }
  if (hijriToday && Number(hijriToday.month) === 7 && Number(hijriToday.day) === 26 && withinMinute(1200)) {
    fireOptionalReminder("notifyRajabNight", "rajab-night", "ليلة ٢٧ رجب", "الليلة ليلة الإسراء والمعراج، وغدًا ٢٧ رجب.");
  }

  if (localStorage.getItem("anyas_notifyRainSunnah") !== "true" || !window.currentLatitude || !window.currentLongitude) return;
  if (window.anyasRainCheckAt && Date.now() < window.anyasRainCheckAt) return;
  window.anyasRainCheckAt = Date.now() + 30 * 60 * 1000;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(window.currentLatitude)}&longitude=${encodeURIComponent(window.currentLongitude)}&current=rain,precipitation&timezone=auto`;
  (window.anyasFetch ? window.anyasFetch(url, {}, { timeoutMs: 8000, retries: 1 }) : fetch(url)).then(response => response.ok ? response.json() : null).then(data => {
    const current = data?.current;
    if (!current || !(Number(current.rain) > 0 || Number(current.precipitation) > 0)) return;
    fireOptionalReminder("notifyRainSunnah", "rain-sunnah", "سنة نزول المطر", "اللهم صيبًا نافعًا.", "rainSunnahAudio", `${now.toDateString()}-${now.getHours()}`);
  }).catch(() => {});
}


// اختيار المؤذن
// =====================================================

function setupMuezzinSettings() {

  setupMuezzinPicker(
    "normalMuezzinRow",
    "normalMuezzinOptions",
    "normalMuezzinSelected",
    "normalMuezzin",
    "anyas_normalMuezzin"
  );

  setupMuezzinPicker(
    "fajrMuezzinRow",
    "fajrMuezzinOptions",
    "fajrMuezzinSelected",
    "fajrMuezzin",
    "anyas_fajrMuezzin"
  );

}


function setupMuezzinPicker(
  rowId,
  optionsId,
  selectedId,
  radioName,
  storageKey
) {

  const row =
    document.getElementById(rowId);

  const options =
    document.getElementById(optionsId);

  const selected =
    document.getElementById(selectedId);

  if (!row || !options) return;

  const saved =
    localStorage.getItem(storageKey);

  const radios =
    options.querySelectorAll(
      `input[name="${radioName}"]`
    );

  const hasSavedChoice = Array.from(radios).some(radio => radio.value === saved);
  if (saved && hasSavedChoice) {
    radios.forEach(radio => {
      radio.checked = radio.value === saved;
    });
  } else {
    const defaultRadio = options.querySelector(`input[name="${radioName}"][value="default"]`);
    if (defaultRadio) defaultRadio.checked = true;
  }

  updateSelectedName();

  const togglePicker = () => {
    const isOpen = options.classList.toggle("open");
    row.classList.toggle("open", isOpen);
    row.setAttribute("aria-expanded", String(isOpen));
  };

  row.addEventListener("click", event => {

    if (
      event.target.closest(".preview-button")
    ) {
      return;
    }

    togglePicker();

  });

  row.addEventListener("keydown", event => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    togglePicker();
  });

  radios.forEach(radio => {

    radio.addEventListener("change", () => {

      if (!radio.checked) return;

      localStorage.setItem(
        storageKey,
        radio.value
      );

      const audioId = radio.dataset.audioId;
      if (audioId && radio.dataset.audioSource) {
        const audio = document.getElementById(audioId);
        if (audio) {
          audio.src = radio.dataset.audioSource;
          audio.load();
        }
      } else if (audioId && radio.value === "default") {
        restoreDefaultMuezzinAudio(audioId);
      } else if (audioId && radio.value === "custom") {
        const savedSource = localStorage.getItem(`anyas_audio_${audioId}`);
        const audio = document.getElementById(audioId);
        if (savedSource && audio) {
          audio.src = savedSource;
          audio.load();
          document.querySelector(`[data-audio-apply="${audioId}"]`)?.setAttribute("hidden", "hidden");
        } else {
          const status = document.getElementById(`${audioId}Status`);
          const defaultRadio = options.querySelector(`input[name="${radioName}"][value="default"]`);
          if (status) status.textContent = "ارفع صوتًا مخصصًا أولًا لاستخدام هذا الخيار";
          if (defaultRadio) {
            defaultRadio.checked = true;
            localStorage.setItem(storageKey, "default");
            restoreDefaultMuezzinAudio(audioId);
          }
        }
      }

      updateSelectedName();

    });

  });

  const initialChecked = options.querySelector(`input[name="${radioName}"]:checked`);
  initialChecked?.dispatchEvent(new Event("change", { bubbles: true }));

  const previewButtons =
    options.querySelectorAll(
      ".preview-button"
    );

  previewButtons.forEach(button => {

    button.addEventListener("click", event => {

      event.stopPropagation();

      const audioId =
        button.dataset.audio;

      const audio =
        document.getElementById(button.dataset.audio);

      if (!audio) return;

      if (button._previewAudio) {
        const previousPreview = button._previewAudio;
        previousPreview.pause();
        previousPreview.currentTime = 0;
        button._previewAudio = null;
        if (window.anyasMuezzinPreview === previousPreview) window.anyasMuezzinPreview = null;
        button.textContent = "تشغيل";
        return;
      }

      stopOtherAudioPreviews(button);

      const cardRadio = button.closest(".muezzin-card")?.querySelector('input[type="radio"]');
      const source = cardRadio?.dataset.audioSource
        || (cardRadio?.value === "default" ? DEFAULT_MUEZZIN_SOURCES[button.dataset.audio] : "")
        || (cardRadio?.value === "custom" ? localStorage.getItem(`anyas_audio_${button.dataset.audio}`) : "")
        || audio.currentSrc
        || audio.src;
      if (!source) return;

      stopAllAudioExcept(audio);
      const previewAudio = new Audio(source);
      previewAudio.volume = audio.volume;
      button._previewAudio = previewAudio;
      window.anyasMuezzinPreview = previewAudio;
      window.anyasMuezzinPreviewButton = button;
      button.textContent = "إيقاف";

      previewAudio.play().catch(error => {
        console.error("تعذر تشغيل معاينة الأذان:", error);
        button.textContent = "تشغيل";
        button._previewAudio = null;
        if (window.anyasMuezzinPreview === previewAudio) window.anyasMuezzinPreview = null;
      });

      previewAudio.onended = () => {
        button.textContent = "تشغيل";
        button._previewAudio = null;
        if (window.anyasMuezzinPreview === previewAudio) window.anyasMuezzinPreview = null;
      };

    });

  });


  function updateSelectedName() {

    const checked =
      options.querySelector(
        `input[name="${radioName}"]:checked`
      );

    if (!checked || !selected) return;

    const label =
      checked.closest(".muezzin-select");

    const name = label?.querySelector(".muezzin-name");
    const customAudioId = checked.dataset.audioId;
    const savedCustomName = customAudioId
      ? localStorage.getItem(`anyas_audio_name_${customAudioId}`)
      : "";
    // اسم اختاره المستخدم للصوت المخصص يسبق اسم الملف.
    const savedCustomLabel = customAudioId
      ? localStorage.getItem(`anyas_audio_label_${customAudioId}`)
      : "";

    if (checked.value === "custom" && (savedCustomLabel || savedCustomName)) {
      selected.textContent = savedCustomLabel || savedCustomName;
    } else if (name) {
      selected.textContent = name.textContent;
    }

  }

}


// =====================================================
// إيقاف الأصوات الأخرى
// =====================================================

function stopAllAudioExcept(currentAudio) {

  document
    .querySelectorAll("audio")
    .forEach(audio => {

      if (audio !== currentAudio) {

        audio.pause();
        audio.currentTime = 0;

      }

    });

}


function stopOtherAudioPreviews(activeButton) {
  const previews = [
    ["anyasMuezzinPreview", "anyasMuezzinPreviewButton", "_previewAudio"],
    ["anyasAyatPreview", "anyasAyatPreviewButton", "_ayatPreview"],
    ["anyasAdhkarPreview", "anyasAdhkarPreviewButton", "_adhkarPreview"]
  ];
  previews.forEach(([audioKey, buttonKey, buttonAudioKey]) => {
    const button = window[buttonKey];
    const audio = window[audioKey];
    if (!audio || button === activeButton) return;
    audio.pause();
    try { audio.currentTime = 0; } catch (error) { }
    if (button) { button.textContent = "تشغيل"; button[buttonAudioKey] = null; }
    window[audioKey] = null;
    window[buttonKey] = null;
  });
}


// =====================================================
// الأذان التلقائي
// =====================================================

function checkAutoAdhan() {

  const auto =
    document.getElementById("autoAdhan");

  if (!auto || !auto.checked) return;

  if (!window.todayTimings) return;

  const prayers = [

    {
      key: "Fajr",
      time: window.todayTimings.Fajr
    },

    {
      key: "Dhuhr",
      time: window.todayTimings.Dhuhr
    },

    {
      key: "Asr",
      time: window.todayTimings.Asr
    },

    {
      key: "Maghrib",
      time: window.todayTimings.Maghrib
    },

    {
      key: "Isha",
      time: window.todayTimings.Isha
    }

  ];

  const now =
    new Date();

  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const todayKey =
    now.toDateString();

  for (const prayer of prayers) {

    const [hour, minute] = String(prayer.time || "").split(":").map(Number);
    const prayerMinutes = hour * 60 + minute;
    const isDue = Number.isFinite(prayerMinutes)
      && currentMinutes >= prayerMinutes
      && currentMinutes <= prayerMinutes + 1;

    if (isDue && window.lastAdhanFired !== `${todayKey}-${prayer.key}`) {

      window.lastAdhanFired =
        `${todayKey}-${prayer.key}`;

      playAdhanFor(prayer.key);

      break;

    }

  }

}


function playAdhanFor(prayerKey) {

  const fajr =
    document.getElementById("fajrAudio");

  const adhan =
    document.getElementById("adhanAudio");

  const audio =
    prayerKey === "Fajr" && fajr
      ? fajr
      : adhan;

  if (!audio) return;

  if (prayerKey === "Fajr") {
    syncSelectedMuezzinAudio("fajrAudio", "fajrMuezzin", "anyas_fajrMuezzin", "fajrMuezzinOptions");
  } else {
    syncSelectedMuezzinAudio("adhanAudio", "normalMuezzin", "anyas_normalMuezzin", "normalMuezzinOptions");
  }

  stopAllAudioExcept(audio);

  audio.currentTime = 0;

  audio.play()
    .catch(error => {

      console.error(
        "تعذر تشغيل الأذان التلقائي:",
        error
      );

    });

}


// =====================================================
// الوضع الليلي واللغة
// =====================================================

function setupThemeAndLanguage() {

  const root = document.documentElement;
  const themeChoices = document.querySelectorAll('input[name="themeMode"]');
  const themeDescription = document.getElementById("themeModeDescription");
  const themeColorMeta = document.getElementById("themeColorMeta");
  const timeBackgroundToggle = document.getElementById("timeBackgroundToggle");
  const timeBackgroundDescription = document.getElementById("timeBackgroundDescription");

  const languageControls =
    document.querySelectorAll("#languageSelect");

  let initialMode = "light";
  try {
    const savedMode = localStorage.getItem("anyas_themeMode");
    const legacyMode = localStorage.getItem("anyas_darkMode");
    initialMode = ["system", "light", "dark"].includes(savedMode)
      ? savedMode
      : legacyMode === "false"
        ? "light"
        : legacyMode === "true"
          ? "dark"
          : "light";
  } catch (error) {
    initialMode = "light";
  }

  function applyTheme(mode, persist = true) {
    const safeMode = ["system", "light", "dark"].includes(mode) ? mode : "dark";
    const systemDark = Boolean(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
    const isDark = safeMode === "dark" || (safeMode === "system" && systemDark);

    root.dataset.themeMode = safeMode;
    root.dataset.theme = isDark ? "dark" : "light";
    root.style.colorScheme = isDark ? "dark" : "light";
    document.body.classList.toggle("dark-mode", isDark);

    const themeToggleIcon = document.getElementById("themeToggleIcon");
    if (themeToggleIcon) themeToggleIcon.textContent = isDark ? "☀" : "☾";

    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", isDark ? "#111216" : "#fbfaf7");
    }

    themeChoices.forEach(choice => {
      choice.checked = choice.value === safeMode;
    });

    if (themeDescription) {
      themeDescription.textContent = safeMode === "system"
        ? "يتبع إعداد المظهر في جهازك"
        : safeMode === "light"
          ? "المظهر الفاتح مفعّل"
          : "المظهر الداكن مفعّل";
    }

    if (persist) {
      try {
        localStorage.setItem("anyas_themeMode", safeMode);
        localStorage.removeItem("anyas_darkMode");
      } catch (error) {
        console.warn("تعذر حفظ اختيار المظهر:", error);
      }
    }
  }

  applyTheme(initialMode, false);

  themeChoices.forEach(choice => {
    choice.addEventListener("change", () => {
      if (choice.checked) applyTheme(choice.value);
    });
  });

  if (window.matchMedia) {
    const systemPreference = window.matchMedia("(prefers-color-scheme: dark)");
    const updateSystemTheme = () => {
      if (root.dataset.themeMode === "system") applyTheme("system", false);
    };
    if (systemPreference.addEventListener) {
      systemPreference.addEventListener("change", updateSystemTheme);
    } else if (systemPreference.addListener) {
      systemPreference.addListener(updateSystemTheme);
    }
  }

  let timeBackgroundEnabled = false;
  try {
    const savedTimeBackground = localStorage.getItem("anyas_autoBackground");
    if (savedTimeBackground === "false") timeBackgroundEnabled = false;
  } catch (error) { /* time-based backgrounds default to on */ }

  const updateTimeBackground = () => {
    const hour = new Date().getHours();
    const scene = "morning"; // المظهر يحدده المستخدم فقط، لا الساعة
    root.dataset.timeScene = scene;
    root.dataset.autoBackground = timeBackgroundEnabled ? "true" : "false";
    const sceneNames = { morning: "الصباح", night: "الليل" };
    if (timeBackgroundDescription) {
      timeBackgroundDescription.textContent = timeBackgroundEnabled
        ? `الخلفية ${sceneNames[scene]} مفعّلة — تتبدّل تلقائيًا حسب ساعة جهازك`
        : "خلفيات العدادات متوقفة";
    }
    if (timeBackgroundToggle) timeBackgroundToggle.checked = timeBackgroundEnabled;
  };

  timeBackgroundToggle?.addEventListener("change", () => {
    timeBackgroundEnabled = timeBackgroundToggle.checked;
    try { localStorage.setItem("anyas_autoBackground", String(timeBackgroundEnabled)); } catch (error) { /* preference is optional */ }
    updateTimeBackground();
  });
  updateTimeBackground();
  window.setInterval(updateTimeBackground, 60 * 1000);

  let savedLanguage = "ar";
  try {
    savedLanguage = localStorage.getItem("anyas_language") === "en" ? "en" : "ar";
  } catch (error) { /* use Arabic if storage is unavailable */ }
  languageControls.forEach(control => {
    control.value = savedLanguage;
    control.addEventListener("change", () => {
      const nextLanguage = control.value === "en" ? "en" : "ar";
      if (typeof window.setAppLanguage === "function") {
        window.setAppLanguage(nextLanguage);
      }
      languageControls.forEach(peer => { peer.value = nextLanguage; });
    });
  });

}


// =====================================================
// الإشعارات
// =====================================================

function setupNotifications() {

  const ids = [

    "notifyPrayerSoon",
    "notifySunrise",
    "notifyLastThird",
    "notifyAyatKursi",
    "notificationSound",
    "notifyHadith",
    "notifyDailyAyah",
    "notifyKhatmaWird",
    "notifyPrayerLog",
    "notifyDuha",
    "notifySalawat",
    "notifyBaqiyat",
    "notifyFastingThursday1",
    "notifyFastingThursday2",
    "notifyFastingMonday",
    "notifyFastingFisabilillah",
    "notifyRainSunnah",
    "notifyRajabFasting",
    "notifyRajabNight",
    "beforeFajrReminder",
    "notifyWardAwakening",
    "notifyWardMorning",
    "notifyWardGeneral",
    "notifyWardEvening",
    "notifyWardSleep",
    "notifyWardSahar",
    "notifyFridayKahf",
    "notifyFridayPrayer",
    "notifyFridayHour",
    "notifyFridaySalawat"

  ];

  ids.forEach(id => {

    const element =
      document.getElementById(id);

    if (!element) return;

    const key =
      `anyas_${id}`;

    const saved =
      localStorage.getItem(key);

    if (saved !== null) {

      element.checked =
        saved === "true";

    }

    element.addEventListener(
      "change",
      async () => {

        localStorage.setItem(
          key,
          element.checked
        );
        syncAndroidNotificationSettings();

        if (
          element.checked &&
          !window.AnyasAndroid &&
          "Notification" in window
        ) {

          try {

            await Notification.requestPermission();

          } catch (error) {

            console.error(
              "تعذر طلب إذن الإشعارات:",
              error
            );

          }

        }

      }
    );

  });
  window.setupAnyasQuietHours?.();
  setupReminderScheduleSettings();
  setupNotificationGroupStatus();
  setupNotificationReadiness();
  syncAndroidNotificationSettings();
}

function setupNotificationReadiness() {
  const status = document.getElementById("notificationReadinessStatus");
  const openBatteryButton = document.getElementById("openBatterySettingsButton");
  if (!status) return;

  const text = message => window.anyasTranslate ? window.anyasTranslate(message) : message;
  const refresh = () => {
    openBatteryButton?.toggleAttribute("hidden", true);
    if (window.AnyasAndroid && typeof window.AnyasAndroid.getBatteryOptimizationStatus === "function") {
      const notificationReady = typeof window.AnyasAndroid.hasAboutPermission !== "function" || window.AnyasAndroid.hasAboutPermission("notifications");
      const batteryStatus = window.AnyasAndroid.getBatteryOptimizationStatus();
      if (!notificationReady) {
        status.textContent = text("فعّل إذن الإشعارات أولًا من إعدادات الهاتف.");
      } else if (batteryStatus === "optimized") {
        status.textContent = text("قد يؤخر توفير البطارية التذكيرات؛ اسمح لأنياس بالعمل دون تقييد.");
        openBatteryButton?.toggleAttribute("hidden", false);
      } else if (batteryStatus === "unrestricted") {
        status.textContent = text("الإشعارات مفعّلة وأنياس غير مقيّد من إعدادات البطارية.");
      } else {
        status.textContent = text("الإشعارات مفعّلة؛ اختبرها من زر الإشعار أدناه.");
      }
      return;
    }

    if (!("Notification" in window)) {
      status.textContent = text("اختبار الإشعارات متاح في نسخة Android من أنياس.");
    } else if (Notification.permission === "granted") {
      status.textContent = text("إذن إشعارات المتصفح مفعّل؛ اختبر التنبيه من زر الإشعار أدناه.");
    } else {
      status.textContent = text("فعّل إذن الإشعارات ثم اختبر التنبيه من الزر أدناه.");
    }
  };

  openBatteryButton?.addEventListener("click", () => {
    if (typeof window.AnyasAndroid?.openBatteryOptimizationSettings === "function") {
      window.AnyasAndroid.openBatteryOptimizationSettings();
    }
  });
  window.addEventListener("focus", refresh);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
  refresh();
}

function setupNotificationGroupStatus() {
  const groups = document.querySelectorAll("[data-notification-settings-group]");
  const formatNumber = new Intl.NumberFormat("ar-EG", { useGrouping: false });

  groups.forEach(group => {
    const status = group.querySelector("[data-notification-group-status]");
    const content = group.querySelector(".notification-settings-group-content");
    if (!status || !content) return;

    // يُحسب من الصفوف الموجودة في المجموعة الآن. الصفوف تنتقل إلى قسم آخر عند ترتيب
    // الإعدادات، فقائمة محفوظة مرة واحدة تعطي عددًا لا يطابق ما يراه المستخدم.
    const liveToggles = () => [...content.querySelectorAll(".setting-row")]
      .filter(row => !row.hidden)
      .flatMap(row => [...row.querySelectorAll("input[type='checkbox']")]);

    const refreshStatus = () => {
      const toggles = liveToggles();
      if (!toggles.length) { status.hidden = true; group.classList.remove("has-enabled-reminders"); return; }
      status.hidden = false;
      const enabledCount = toggles.filter(toggle => toggle.checked).length;
      const enabledText = formatNumber.format(enabledCount);
      const totalText = formatNumber.format(toggles.length);
      status.textContent = `${enabledText}‎ / ‎${totalText}`;
      status.setAttribute("aria-label", `${enabledText} من ${totalText} تذكيرات مفعّلة`);
      group.classList.toggle("has-enabled-reminders", enabledCount > 0);
    };

    content.addEventListener("change", refreshStatus);
    new MutationObserver(refreshStatus).observe(content, { childList: true, subtree: true });
    refreshStatus();
  });
}

function setupReminderScheduleSettings() {
  Object.entries(ANYAS_REMINDER_SCHEDULE_CONFIG).forEach(([id, config]) => {
    const toggle = document.getElementById(id);
    const panel = document.querySelector(`[data-reminder-schedule-panel="${id}"]`);
    const modeControl = document.querySelector(`[data-reminder-schedule-mode="${id}"]`);
    const timeControl = document.querySelector(`[data-reminder-schedule-time="${id}"]`);
    const timeLabel = document.querySelector(`[data-reminder-custom-label="${id}"]`);
    const summary = document.querySelector(`[data-reminder-schedule-summary="${id}"]`);
    if (!panel || !modeControl || !timeControl) return;

    const saved = anyasGetReminderSchedule(id);
    modeControl.value = saved.mode;
    timeControl.value = saved.time;

    const updatePanel = () => {
      const custom = modeControl.value === "custom";
      panel.hidden = toggle?.checked !== true;
      timeControl.hidden = !custom;
      timeControl.disabled = !custom || toggle?.checked !== true;
      if (timeLabel) timeLabel.hidden = !custom;
      if (summary) summary.textContent = custom
        ? `وقت مخصص · ${anyasFormatReminderTime(timeControl.value)}`
        : config.suggestedSummary;
    };

    modeControl.addEventListener("change", () => {
      const validModes = id === "notifyAyatKursi" ? ["beforeMaghrib", "custom"] : ["suggested", "custom"];
      if (!validModes.includes(modeControl.value)) modeControl.value = config.defaultMode;
      localStorage.setItem(anyasReminderScheduleKey(id, "mode"), modeControl.value);
      updatePanel();
      syncAndroidNotificationSettings();
    });

    timeControl.addEventListener("change", () => {
      if (!anyasIsReminderTimeValid(id, timeControl.value)) {
        timeControl.value = anyasGetReminderSchedule(id).time;
        return;
      }
      localStorage.setItem(anyasReminderScheduleKey(id, "time"), anyasNormalizeClock(timeControl.value));
      updatePanel();
      syncAndroidNotificationSettings();
    });

    toggle?.addEventListener("change", updatePanel);
    updatePanel();
  });
}

// قُرّاء آية اليوم: قائمة التحقق منها أن لكل قارئ تسجيلًا لكل آية على شبكة Al Quran Cloud
// (6236 ملفًا لكل قارئ، تحقّقنا من فهرس الشبكة نفسه). الستة الأولى هي الافتراضية في أعلى القائمة.
// لا يُضمَّن أي ملف صوتي في التطبيق؛ يُنزَّل على الجهاز عند الاختيار.
const ANYAS_DAILY_AYAH_RECITERS = [
  { id: "ar.alafasy", name: "مشاري العفاسي", bitrate: 128 },
  { id: "ar.minshawi", name: "محمد صديق المنشاوي", bitrate: 128 },
  { id: "ar.husary", name: "محمود خليل الحصري", bitrate: 64 },
  { id: "ar.shaatree", name: "أبو بكر الشاطري", bitrate: 128 },
  { id: "ar.abdulbasitmurattal", name: "عبد الباسط عبد الصمد", bitrate: 64 },
  { id: "ar.mahermuaiqly", name: "ماهر المعيقلي", bitrate: 128 },
  { id: "ar.muhammadayyoub", name: "محمد أيوب", bitrate: 128 },
  { id: "ar.muhammadjibreel", name: "محمد جبريل", bitrate: 128 },
  { id: "ar.ahmedajamy", name: "أحمد بن علي العجمي", bitrate: 128 },
  { id: "ar.hudhaify", name: "علي الحذيفي", bitrate: 128 },
  { id: "ar.saoodshuraym", name: "سعود الشريم", bitrate: 64 },
  { id: "ar.hanirifai", name: "هاني الرفاعي", bitrate: 64 },
  { id: "ar.abdullahbasfar", name: "عبد الله بصفر", bitrate: 64 },
  { id: "ar.aymanswoaid", name: "أيمن سويد", bitrate: 64 },
  { id: "ar.ibrahimakhbar", name: "إبراهيم الأخضر", bitrate: 32 }
];

// عدد آيات كل سورة، لتحويل (سورة، آية) إلى رقم الآية في المصحف كله، وهو ما تستخدمه الشبكة في أسماء الملفات.
const ANYAS_SURAH_AYAH_COUNTS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];

function anyasAyahGlobalNumber(surah, ayah) {
  if (!(surah >= 1 && surah <= 114) || !(ayah >= 1)) return 0;
  let total = 0;
  for (let i = 0; i < surah - 1; i += 1) total += ANYAS_SURAH_AYAH_COUNTS[i] || 0;
  const inSurah = ANYAS_SURAH_AYAH_COUNTS[surah - 1] || 0;
  return ayah <= inSurah ? total + ayah : 0;
}

function anyasDailyAyahReciter() {
  const saved = localStorage.getItem("anyas_dailyAyahReciter");
  if (saved === "") return null; // بلا تلاوة
  return ANYAS_DAILY_AYAH_RECITERS.find(r => r.id === saved) || ANYAS_DAILY_AYAH_RECITERS[0];
}

function anyasDailyAyahTime() {
  const saved = localStorage.getItem("anyas_dailyAyahTime") || "";
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(saved) ? saved : "08:00";
}

function anyasDailyAyahWifiOnly() {
  return localStorage.getItem("anyas_dailyAyahWifiOnly") !== "false";
}

function setupDailyAyahAudioOptions() {
  const select = document.getElementById("dailyAyahReciter");
  const timeInput = document.getElementById("dailyAyahTime");
  const wifiToggle = document.getElementById("dailyAyahWifiOnly");
  if (select) {
    const saved = localStorage.getItem("anyas_dailyAyahReciter");
    select.innerHTML = ANYAS_DAILY_AYAH_RECITERS.map(r => `<option value="${r.id}">${r.name}</option>`).join("") + '<option value="">بلا تلاوة (صوت الإشعار الافتراضي)</option>';
    select.value = ANYAS_DAILY_AYAH_RECITERS.some(r => r.id === saved) ? saved : (saved === "" ? "" : ANYAS_DAILY_AYAH_RECITERS[0].id);
    select.addEventListener("change", () => {
      localStorage.setItem("anyas_dailyAyahReciter", select.value);
      try { if (typeof syncAndroidNotificationSettings === "function") syncAndroidNotificationSettings(); } catch (_) { }
    });
  }
  if (timeInput) {
    timeInput.value = anyasDailyAyahTime();
    timeInput.addEventListener("change", () => {
      const value = /^([01]\d|2[0-3]):[0-5]\d$/.test(timeInput.value) ? timeInput.value : "08:00";
      localStorage.setItem("anyas_dailyAyahTime", value);
      try { if (typeof syncAndroidNotificationSettings === "function") syncAndroidNotificationSettings(); } catch (_) { }
    });
  }
  if (wifiToggle) {
    wifiToggle.checked = anyasDailyAyahWifiOnly();
    wifiToggle.addEventListener("change", () => {
      localStorage.setItem("anyas_dailyAyahWifiOnly", wifiToggle.checked ? "true" : "false");
      try { if (typeof syncAndroidNotificationSettings === "function") syncAndroidNotificationSettings(); } catch (_) { }
    });
  }
}

let anyasTafsirSyncTried = false;
// آية الإشعار = آية اليوم نفسها المعروضة في التطبيق: اختيار اليوم الهجري من dailyQuranSelection،
// لا قائمة صوتية منفصلة. تُبنى ٣٠ يومًا قادمة حتى لا تتوقف إن لم يُفتح التطبيق.
function anyasDailyAyahPayload() {
  const verses = window.dailyQuranSelection || [];
  if (verses.length < 354) return [];
  if (typeof getHijriDayOfYear !== "function") return [];
  const tf = window.ANIAS_TAFSIR && window.ANIAS_TAFSIR.items;
  const out = [];
  for (let i = 0; i < 30; i += 1) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const day = getHijriDayOfYear(d);
    const v = verses[Math.max(0, day - 1) % verses.length];
    if (!v) continue;
    const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const tafsir = tf && tf[v.surah - 1] ? String(tf[v.surah - 1][v.ayah - 1] || "") : "";
    out.push({ d: ymd, t: v.text, r: `﴿ سورة ${v.surahName} · آية ${v.ayah} ﴾`, f: tafsir, s: "", u: v.surah, a: v.ayah, g: anyasAyahGlobalNumber(v.surah, v.ayah) });
  }
  return out;
}

// 30 يومًا من مواقيت الصلوات: من تقويم Aladhan إن أمكن، وإلا حساب محلي بالمكتبة نفسها المستخدمة في العرض.
// عليها يُبنى جدول الأذان وجدول التذكيرات المرتبطة بالصلاة، فلا تتزحزح إن لم يُفتح التطبيق.
let anyasAdhanDaysBusy = false;

async function anyasPrayerDays(lat, lon, method, school, zone, today) {
  const startDay = Date.UTC(today.year, today.month - 1, today.day);
  const days = [];
  const addDay = (y, m, d, timings) => {
    const index = Math.round((Date.UTC(y, m - 1, d) - startDay) / 86400000);
    if (index < 0 || index > 29) return;
    const entry = { y, m, d, index, times: {} };
    ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"].forEach(name => {
      const match = String(timings[name] || "").match(/(\d{1,2}):(\d{2})/);
      if (match) entry.times[name] = [+match[1], +match[2]];
    });
    if (entry.times.Fajr && entry.times.Maghrib) days.push(entry);
  };
  try {
    const months = [[today.year, today.month]];
    const nextMonth = new Date(Date.UTC(today.year, today.month, 1));
    months.push([nextMonth.getUTCFullYear(), nextMonth.getUTCMonth() + 1]);
    for (const [y, m] of months) {
      const response = await window.anyasFetch(`https://api.aladhan.com/v1/calendar/${y}/${String(m).padStart(2, "0")}?latitude=${lat}&longitude=${lon}&method=${method}&school=${school}`, {}, { timeoutMs: 9000, retries: 1 });
      if (!response.ok) throw new Error("calendar failed");
      const body = await response.json();
      for (const entry of body.data || []) {
        const parts = entry?.date?.gregorian?.date?.split("-").map(Number);
        if (!parts || parts.length !== 3) continue;
        addDay(parts[2], parts[1], parts[0], entry.timings || {});
      }
    }
  } catch (e) { days.length = 0; }
  if (!days.length) {
    if (!window.adhan) return [];
    const factory = (typeof ADHAN_METHOD_FACTORIES !== "undefined" && ADHAN_METHOD_FACTORIES[method]) || "Egyptian";
    const clock = value => zone
      ? value.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: zone })
      : (typeof window.anyasClock24 === "function"
        ? window.anyasClock24(value)
        : value.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }));
    for (let i = 0; i < 30; i++) {
      const day = new Date(Date.UTC(today.year, today.month - 1, today.day + i));
      const params = (window.adhan.CalculationMethod[factory] || window.adhan.CalculationMethod.Egyptian)();
      params.madhab = school === 1 ? window.adhan.Madhab.Hanafi : window.adhan.Madhab.Shafi;
      const times = new window.adhan.PrayerTimes(new window.adhan.Coordinates(lat, lon), new Date(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), 12), params);
      addDay(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), {
        Fajr: clock(times.fajr), Sunrise: clock(times.sunrise), Dhuhr: clock(times.dhuhr), Asr: clock(times.asr), Maghrib: clock(times.maghrib), Isha: clock(times.isha)
      });
    }
  }
  days.sort((a, b) => a.index - b.index);
  return days;
}

// وقت صلاة معيّنة في يوم من الجدول، بمنطقة المدينة إن كانت معروفة.
function anyasDayMs(entry, name, zone) {
  const parts = entry && entry.times ? entry.times[name] : null;
  if (!parts) return null;
  const base = zone && typeof zonedTimeToDate === "function"
    ? zonedTimeToDate(entry.y, entry.m, entry.d, parts[0], parts[1], zone)
    : new Date(entry.y, entry.m - 1, entry.d, parts[0], parts[1]);
  const value = base.getTime();
  return Number.isFinite(value) ? value : null;
}

// جدول الأذان: أوقات الصلوات الخمس لـ30 يومًا قادمة مع تعديلات الدقائق اليدوية.
async function anyasRefreshAdhanTimes() {
  if (anyasAdhanDaysBusy) return;
  const lat = Number(window.currentLatitude), lon = Number(window.currentLongitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || typeof window.anyasFetch !== "function") return;
  const method = window.getCalculationMethod?.() || 5;
  const school = window.getAsrMadhab?.() === "hanafi" ? 1 : 0;
  let offsets = {};
  try { offsets = typeof getPrayerOffsets === "function" ? getPrayerOffsets() : {}; } catch (e) { offsets = {}; }
  const zone = typeof getActiveTimeZone === "function" ? getActiveTimeZone() : null;
  const today = typeof getPrayerDay === "function" ? getPrayerDay(0) : null;
  if (!today) return;
  const key = JSON.stringify([today.year, today.month, today.day, lat.toFixed(2), lon.toFixed(2), method, school, offsets, zone]);
  if (window.anyasAdhanTimes && window.anyasAdhanTimesKey === key && window.anyasPrayerDays) return;
  anyasAdhanDaysBusy = true;
  try {
    const days = await anyasPrayerDays(lat, lon, method, school, zone, today);
    if (days && days.length) {
      window.anyasPrayerDays = days;
      const now = Date.now();
      const out = { Fajr: [], Dhuhr: [], Asr: [], Maghrib: [], Isha: [] };
      days.forEach(day => Object.keys(out).forEach(name => {
        const base = anyasDayMs(day, name, zone);
        if (base == null) return;
        const t = base + (parseInt(offsets[name] || 0, 10) || 0) * 60000;
        if (t > now) out[name].push(t);
      }));
      Object.keys(out).forEach(k => { out[k] = [...new Set(out[k])].sort((a, b) => a - b); });
      anyasAlignAdhanToday(out, today, zone);
      window.anyasAdhanTimes = out;
      window.anyasAdhanTimesKey = key;
      anyasAdhanDaysBusy = false;
      syncAndroidNotificationSettings();
      return;
    }
  } catch (e) { /* يبقى آخر جدول محفوظ في التطبيق الأصلي */ }
  anyasAdhanDaysBusy = false;
}

// وقت اليوم في جدول المنبّهات يأخذ قيمة الشاشة نفسها بالضبط، فلا يختلف الأذان دقيقة عن المعروض.
function anyasAlignAdhanToday(out, today, zone) {
  const timings = window.todayTimings;
  if (!out || !timings || !today) return out;
  const dateKey = `${today.year}-${String(today.month).padStart(2, "0")}-${String(today.day).padStart(2, "0")}`;
  if (!String(window.anyasPrayerDateKey || "").startsWith(dateKey)) return out;
  const now = Date.now();
  ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"].forEach(name => {
    const match = String(timings[name] || "").match(/(\d{1,2}):(\d{2})/);
    if (!match || !Array.isArray(out[name])) return;
    const base = zone && typeof zonedTimeToDate === "function"
      ? zonedTimeToDate(today.year, today.month, today.day, +match[1], +match[2], zone)
      : new Date(today.year, today.month - 1, today.day, +match[1], +match[2]);
    const shown = base.getTime();
    if (!(shown > now)) return;
    out[name] = [...new Set([...out[name].filter(t => Math.abs(t - shown) > 90000), shown])].sort((a, b) => a - b);
  });
  return out;
}

// كل مفتاح في جدول التذكيرات يتبعه مفتاح تشغيل في الإعدادات (الصلاة الواحدة تشغّل خمسة تذكيرات).
function anyasReminderTableEnabled(key, enabled) {
  if (!enabled) return false;
  if (key.startsWith("prayerlog_")) return enabled.notifyPrayerLog === true;
  if (key.startsWith("prayer_")) return enabled.notifyPrayerSoon === true;
  return enabled[key] === true;
}

// جدول التذكيرات المرتبطة بالصلاة: لكل تذكير أوقاته الحقيقية لـ30 يومًا، بدل وقت ساعة ثابت يتكرر.
function anyasBuildReminderTimes(days, zone, offsets) {
  const out = {};
  if (!Array.isArray(days) || !days.length) return out;
  const now = Date.now();
  const off = name => (parseInt(offsets[name] || 0, 10) || 0) * 60000;
  const push = (key, value) => {
    if (!Number.isFinite(value) || value <= now) return;
    (out[key] = out[key] || []).push(Math.round(value));
  };
  days.forEach((day, i) => {
    const fajr = anyasDayMs(day, "Fajr", zone);
    const sunrise = anyasDayMs(day, "Sunrise", zone);
    const dhuhr = anyasDayMs(day, "Dhuhr", zone);
    const asr = anyasDayMs(day, "Asr", zone);
    const maghrib = anyasDayMs(day, "Maghrib", zone);
    const isha = anyasDayMs(day, "Isha", zone);
    const next = days[i + 1];
    const nextFajr = next ? anyasDayMs(next, "Fajr", zone) : null;
    if (fajr != null) push("beforeFajrReminder", fajr - 30 * 60000 + off("Fajr"));
    if (dhuhr != null) push("prayer_Dhuhr", dhuhr - 15 * 60000 + off("Dhuhr"));
    if (asr != null) push("prayer_Asr", asr - 15 * 60000 + off("Asr"));
    if (maghrib != null) push("prayer_Maghrib", maghrib - 15 * 60000 + off("Maghrib"));
    if (isha != null) push("prayer_Isha", isha - 15 * 60000 + off("Isha"));
    if (sunrise != null) {
      push("prayer_Fajr", fajr == null ? null : fajr - 15 * 60000 + off("Fajr"));
      push("notifySunrise", sunrise + off("Sunrise"));
      push("notifyDuha", sunrise + 30 * 60000 + off("Sunrise"));
      push("prayerlog_Fajr", sunrise - 10 * 60000 + off("Sunrise"));
    }
    if (asr != null) push("prayerlog_Dhuhr", asr - 10 * 60000 + off("Asr"));
    if (maghrib != null) {
      push("prayerlog_Asr", maghrib - 10 * 60000 + off("Maghrib"));
      push("notifyAyatKursi", maghrib - 30 * 60000 + off("Maghrib"));
    }
    if (isha != null) {
      push("prayerlog_Maghrib", isha - 10 * 60000 + off("Isha"));
      push("prayerlog_Isha", isha + 60 * 60000 + off("Isha"));
    }
    if (maghrib != null && nextFajr != null) push("notifyLastThird", maghrib + (nextFajr - maghrib) * 2 / 3);
    const weekday = new Date(Date.UTC(day.y, day.m - 1, day.d)).getUTCDay();
    if (weekday === 5) {
      if (fajr != null) push("notifyFridayKahf", fajr + off("Fajr"));
      if (dhuhr != null) push("notifyFridayPrayer", dhuhr - 45 * 60000 + off("Dhuhr"));
      if (asr != null) push("notifyFridayHour", asr + off("Asr"));
    }
    if (weekday === 4 && maghrib != null) push("notifyFridaySalawat", maghrib + off("Maghrib"));
    if (weekday === 3 && maghrib != null) push("notifyFastingThursday2", maghrib + 30 * 60000 + off("Maghrib"));
  });
  Object.keys(out).forEach(key => { out[key] = [...new Set(out[key])].sort((a, b) => a - b); });
  return out;
}

// محتوى ويدجتات الشاشة الرئيسية (آية، حديث، ذكر) لمدة ١٤ يومًا: النص كما هو في بيانات التطبيق دون تعديل.
function anyasWidgetContent() {
  const out = { ayah: [], hadith: [], dua: [] };
  if (typeof getHijriDayOfYear !== "function") return out;
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const verses = window.dailyQuranSelection || [];
  // Widget only: whole verses from the same daily selection that are short enough for the compact 4x2 widget (text never cut). The home card still uses the full selection.
  const shortVerses = verses.filter(v => v && v.text && v.text.length <= 110);
  const ids = window.dailyHadithSelection || [];
  // Dua widget: a small reviewed list of whole duas already in the app's Hisn al-Muslim data (topic title, item index). Nothing else is used.
  const duaPicks = [["دعاء الكرب", 1], ["دعاء الكرب", 2], ["دعاء الهم والحزن", 1], ["الدعاء قضاء الدين", 0], ["دعاء من استصعب عليه أمر", 0], ["الدعاء بعد التشهد الأخير وقبل السلام", 6], ["الدعاء بعد التشهد الأخير وقبل السلام", 2], ["الدعاء بعد التشهد الأخير وقبل السلام", 4], ["دعاء الجلسة بين السجدتين", 1], ["دعاء من أصيب بمصيبة", 0], ["الدعاء إذا نزل المطر", 0], ["الدعاء عند إفطار الصائم", 1], ["الدعاء عند إفطار الصائم", 0], ["دعاء الخوف من الشرك", 0]];
  // Display only: drop the quote marks and the final full stop that surround some items in the data. The words are not changed.
  const plain = t => String(t).trim().replace(/^[\s"“”]+/, "").replace(/[\s"“”.]+$/, "").trim();
  const entries = duaPicks.map(([title, index]) => {
    const topic = (window.azkarTopics || []).find(t => t.title === title);
    const item = topic && topic.items && topic.items[index];
    return item && item.text ? { topic, item } : null;
  }).filter(Boolean);
  const pool = [];
  ids.forEach(id => {
    try {
      const c = JSON.parse(localStorage.getItem(`anyas_hadith_${id}`) || "null");
      if (c && c.hadeeth && c.hadeeth.length <= 230) pool.push({ t: c.hadeeth, r: [c.attribution, c.grade].filter(Boolean).join(" · ") });
    } catch (_) { /* ignore */ }
  });
  for (let i = 0; i < 14; i += 1) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const day = getHijriDayOfYear(d);
    const key = ymd(d);
    const v = shortVerses.length ? shortVerses[(day - 1) % shortVerses.length] : verses[day - 1];
    if (v) out.ayah.push({ d: key, t: v.text, r: `سورة ${v.surahName} · آية ${v.ayah}` });
    if (pool.length) { const h = pool[(day - 1) % pool.length]; out.hadith.push({ d: key, t: h.t, r: h.r }); }
    if (entries.length) { const e = entries[(day - 1) % entries.length]; out.dua.push({ d: key, t: plain(e.item.text), r: e.topic.title }); }
  }
  return out;
}

// مفاتيح تذكيرات التنبيهات: قائمة واحدة يستخدمها الإرسال إلى أندرويد وتحذير إذن المنبهات الدقيقة.
const ANYAS_REMINDER_TOGGLE_IDS = ["notifyPrayerSoon", "notifySunrise", "notifyLastThird", "notifyAyatKursi", "notifyHadith", "notifyDailyAyah", "notifyKhatmaWird", "notifyPrayerLog", "notifyDuha", "notifyBaqiyat", "notifyFastingThursday1", "notifyFastingThursday2", "notifyFastingMonday", "notifyFastingFisabilillah", "notifyRainSunnah", "notifyRajabFasting", "notifyRajabNight", "beforeFajrReminder", "notifyWardAwakening", "notifyWardMorning", "notifyWardGeneral", "notifyWardEvening", "notifyWardSleep", "notifyWardSahar", "notifyFridayKahf", "notifyFridayPrayer", "notifyFridayHour", "notifyFridaySalawat"];

// هل هناك أي تنبيه أو أذان تلقائي مفعّل؟ التحذير من تأخر المنبهات يخصها كلها لا الأذان وحده.
function anyasAnyReminderEnabled() {
  if (document.getElementById("autoAdhan")?.checked === true) return true;
  if (document.getElementById("notifySalawat")?.checked === true || localStorage.getItem("anyas_notifySalawat") === "true") return true;
  return ANYAS_REMINDER_TOGGLE_IDS.some(id => {
    const element = document.getElementById(id);
    return element ? element.checked : localStorage.getItem(`anyas_${id}`) === "true";
  });
}

function syncAndroidNotificationSettings() {
  if (!window.AnyasAndroid || !window.AnyasAndroid.syncSettings) return;
  const ids = ANYAS_REMINDER_TOGGLE_IDS;
  const enabled = {};
  ids.forEach(id => {
    const element = document.getElementById(id);
    enabled[id] = element ? element.checked : localStorage.getItem(`anyas_${id}`) === "true";
  });
  const salawatEnabled = document.getElementById("notifySalawat")?.checked === true || localStorage.getItem("anyas_notifySalawat") === "true";
  enabled.notifySalawat_1 = salawatEnabled;
  enabled.notifySalawat_2 = salawatEnabled;
  const prayers = {};
  ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"].forEach(key => {
    const raw = window.todayTimings && window.todayTimings[key];
    const match = raw && String(raw).match(/(\d{1,2}:\d{2})/);
    if (match) prayers[key] = match[1].padStart(5, "0");
  });
  const masterVolume = anyasReminderVolume();
  const schedules = {};
  Object.entries(ANYAS_REMINDER_SCHEDULE_CONFIG).forEach(([id]) => {
    const modeControl = document.querySelector(`[data-reminder-schedule-mode="${id}"]`);
    const timeControl = document.querySelector(`[data-reminder-schedule-time="${id}"]`);
    const saved = anyasGetReminderSchedule(id);
    const mode = modeControl?.value || saved.mode;
    const time = timeControl && anyasIsReminderTimeValid(id, timeControl.value) ? anyasNormalizeClock(timeControl.value) : saved.time;
    schedules[id] = { mode, time };
  });
  if (enabled.notifyDailyAyah && !window.ANIAS_TAFSIR && !anyasTafsirSyncTried) {
    anyasTafsirSyncTried = true;
    const sc = document.createElement("script");
    sc.src = "data/quran-tafsir.js?v=20261124-1";
    sc.onload = () => syncAndroidNotificationSettings();
    document.head.appendChild(sc);
  }
  if (anyasAnyReminderEnabled()) anyasRefreshAdhanTimes();
  const reminderTimes = {};
  try {
    if (window.anyasPrayerDays && window.anyasPrayerDays.length) {
      const zone = typeof getActiveTimeZone === "function" ? getActiveTimeZone() : null;
      const offsets = typeof getPrayerOffsets === "function" ? getPrayerOffsets() : {};
      const table = anyasBuildReminderTimes(window.anyasPrayerDays, zone, offsets);
      Object.keys(table).forEach(key => { if (anyasReminderTableEnabled(key, enabled)) reminderTimes[key] = table[key]; });
      // آية الكرسي بوقت مخصص يبقى على ساعة ثابتة يختارها المستخدم.
      const ayatSchedule = typeof anyasGetReminderSchedule === "function" ? anyasGetReminderSchedule("notifyAyatKursi") : null;
      if (ayatSchedule && ayatSchedule.mode === "custom") delete reminderTimes.notifyAyatKursi;
    }
  } catch (e) { /* يبقى الجدول الزمني الأصلي في التطبيق */ }
  // نص التاريخ كما يعرضه التطبيق: يُستخدم في ودجت التاريخ الهجري على أندرويد 6 حيث لا يتوفر تقويم أم القرى في النظام.
  let widgetHijri = null;
  try { widgetHijri = typeof getDisplayedHijriParts === "function" ? getDisplayedHijriParts() : null; } catch (error) { widgetHijri = null; }
  const widgetDigits = value => String(value).replace(/[0-9]/g, digit => "٠١٢٣٤٥٦٧٨٩"[Number(digit)]);
  let widgetGregorian = "";
  try {
    widgetGregorian = new Intl.DateTimeFormat("ar-EG", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
      .format(new Date()).replace(/[،,]/g, "").replace(/\s+/g, " ").trim();
  } catch (error) { widgetGregorian = ""; }
  window.AnyasAndroid.syncSettings(JSON.stringify({
    dailyAyahs: enabled.notifyDailyAyah ? anyasDailyAyahPayload() : [],
    dailyAyahReciter: anyasDailyAyahReciter() || { id: "", bitrate: 128 },
    dailyAyahTime: anyasDailyAyahTime(),
    dailyAyahWifiOnly: anyasDailyAyahWifiOnly(),
    khatmaWird: enabled.notifyKhatmaWird && window.AnyasKhatma && window.AnyasKhatma.reminderPayload ? window.AnyasKhatma.reminderPayload() : [],
    widgetContent: anyasWidgetContent(),
    hijriAdjustment: Number(localStorage.getItem("anyas_hijri_adjustment") || 0) || 0,
    hijriDayText: widgetHijri ? `${widgetDigits(widgetHijri.day)} ${widgetHijri.monthName}` : "",
    hijriYearText: widgetHijri ? `${widgetDigits(widgetHijri.year)} هـ` : "",
    gregorianText: widgetGregorian,
    theme: (document.documentElement.getAttribute("data-theme") === "dark" || document.documentElement.classList.contains("dark")) ? "dark" : "light",
    enabled,
    prayers,
    city: document.getElementById("prayerHeroCity")?.textContent || localStorage.getItem("anyas_cityName") || "مدينتك",
    schedules,
    latitude: Number(window.currentLatitude),
    longitude: Number(window.currentLongitude),
    morningVoice: localStorage.getItem("anyas_morningWardVoice") || "mishary",
    eveningVoice: localStorage.getItem("anyas_eveningWardVoice") || "mishary",
    ayatVoice: localStorage.getItem("anyas_ayatKursiVoice") || "mishary",
    sound: document.getElementById("notificationSound")?.checked === true && !window.anyasAudioMuted,
    volume: masterVolume,
    prayersSyncedAt: Date.now(),
    adhanTimes: window.anyasAdhanTimes || null,
    reminderTimes,
    autoAdhan: document.getElementById("autoAdhan")?.checked === true,
    showAdhanScreen: localStorage.getItem("anyas_adhanScreen") === "true",
    adhanSound: !window.anyasAudioMuted,
    normalMuezzin: localStorage.getItem("anyas_normalMuezzin") || "default",
    fajrMuezzin: localStorage.getItem("anyas_fajrMuezzin") || "default",
    quietHours: window.anyasGetQuietHoursSettings?.() || { enabled: false, start: "22:00", end: "06:00" }
  }));
}


// =====================================================
// الاهتزاز
// =====================================================

function setupVibration() {

  const toggle =
    document.getElementById(
      "vibrationToggle"
    );

  if (!toggle) return;

  const saved =
    localStorage.getItem(
      "anyas_vibration"
    );

  toggle.checked = saved !== "false";

  toggle.addEventListener(
    "change",
    () => {

      localStorage.setItem(
        "anyas_vibration",
        toggle.checked
      );

      if (
        toggle.checked &&
        navigator.vibrate
      ) {

        navigator.vibrate(40);

      }

    }
  );

}


// =====================================================
// العبادات والمواسم
// =====================================================

function setupWorshipSettings() {

  const ids = [

    "reminderMondayThursday",
    "reminderWhiteDays",
    "reminderAshura",
    "reminderArafah",
    "reminderDhulHijjah",
    "reminderEidTakbeer"

  ];

  ids.forEach(id => {

    const element =
      document.getElementById(id);

    if (!element) return;

    const key =
      `anyas_${id}`;

    const saved =
      localStorage.getItem(key);

    if (saved !== null) {

      element.checked =
        saved === "true";

    }

    element.addEventListener(
      "change",
      async () => {

        localStorage.setItem(
          key,
          element.checked
        );

        if (
          element.checked &&
          "Notification" in window
        ) {

          try {

            if (
              Notification.permission ===
              "default"
            ) {

              await Notification.requestPermission();

            }

          } catch (error) {

            console.error(
              "تعذر طلب إذن الإشعارات:",
              error
            );

          }

        }

      }
    );

  });

  updateHijriDate();

  updateWorshipCountdowns();

}


// =====================================================
// التاريخ الهجري
// =====================================================

const hijriFormatterCache = new Map();

// الأشهر الحرم أربعة: محرم، رجب، ذو القعدة، ذو الحجة.
const SACRED_HIJRI_MONTHS = [1, 7, 11, 12];
window.anyasHijriSacredMark = function (monthNumber) {
  return SACRED_HIJRI_MONTHS.indexOf(Number(monthNumber)) >= 0 ? "من الأشهر الحرم" : "";
};


function getHijriParts(date = new Date()) {

  const months = [
    "",
    "المحرّم",
    "صفر",
    "ربيع الأول",
    "ربيع الآخر",
    "جمادى الأولى",
    "جمادى الآخرة",
    "رجب",
    "شعبان",
    "رمضان",
    "شوّال",
    "ذو القعدة",
    "ذو الحجة"
  ];

  const locales = [
    "ar-SA-u-ca-islamic-umalqura-nu-latn",
    "en-u-ca-islamic-umalqura-nu-latn",
    "en-u-ca-islamic-civil-nu-latn",
    "en-u-ca-islamic-nu-latn"
  ];

  const parseLocalizedNumber = value => {
    const normalized = String(value)
      .replace(/[٠-٩]/g, digit => String.fromCharCode(digit.charCodeAt(0) - 0x0660 + 48))
      .replace(/[۰-۹]/g, digit => String.fromCharCode(digit.charCodeAt(0) - 0x06f0 + 48));
    const number = Number(normalized);
    return Number.isFinite(number) ? number : null;
  };

  for (const locale of locales) {
    try {
      let formatter = hijriFormatterCache.get(locale);
      if (!formatter) {
        formatter = new Intl.DateTimeFormat(locale, {
          day: "numeric",
          month: "numeric",
          year: "numeric",
          numberingSystem: "latn"
        });
        hijriFormatterCache.set(locale, formatter);
      }

      // Some browsers silently fall back to Gregorian when a calendar is unsupported.
      if (!formatter.resolvedOptions().calendar.startsWith("islamic")) {
        continue;
      }

      const result = {};

      formatter.formatToParts(date).forEach(part => {
        if (["day", "month", "year"].includes(part.type)) {
          result[part.type] = parseLocalizedNumber(part.value);
        }
      });

      if (
        Number.isInteger(result.day) && result.day >= 1 && result.day <= 30 &&
        Number.isInteger(result.month) && result.month >= 1 && result.month <= 12 &&
        Number.isInteger(result.year) && result.year > 1000
      ) {
        return {
          day: result.day,
          month: result.month,
          monthName: months[result.month],
          year: result.year
        };
      }
    } catch (error) {
      // Try the next supported Islamic calendar/locale.
    }
  }

  console.error("تعذر حساب التاريخ الهجري: لا يتوفر تقويم إسلامي مدعوم في هذا المتصفح.");
  return null;
}


function getDisplayedHijriParts(date = new Date()) {
  const adjustment = Number.parseInt(
    localStorage.getItem("anyas_hijri_adjustment") || "0",
    10
  );
  const adjustedDate = new Date(date);
  if (Number.isInteger(adjustment)) adjustedDate.setDate(adjustedDate.getDate() + adjustment);
  return getHijriParts(adjustedDate);
}


function updateHijriDate() {

  const element =
    document.getElementById(
      "hijriDate"
    );

  if (!element) return;

  const hijri =
    getDisplayedHijriParts();

  if (!hijri) {

    element.textContent =
      "تعذر حساب التاريخ الهجري";

    return;

  }

  const months = [

    "",
    "المحرّم",
    "صفر",
    "ربيع الأول",
    "ربيع الآخر",
    "جمادى الأولى",
    "جمادى الآخرة",
    "رجب",
    "شعبان",
    "رمضان",
    "شوّال",
    "ذو القعدة",
    "ذو الحجة"

  ];

  const sacredMark = window.anyasHijriSacredMark ? window.anyasHijriSacredMark(hijri.month) : "";

  element.textContent =
    `${hijri.day} ` +
    `${months[hijri.month] || ""} ` +
    `${hijri.year} ` + (window.anyasHijriEra ? window.anyasHijriEra() : "هـ") +
    (sacredMark ? ` · ${sacredMark}` : "");

}


// =====================================================
// حساب الأيام حتى تاريخ هجري
// =====================================================

function daysUntilHijri(
  targetMonth,
  targetDay
) {

  const today =
    new Date();

  today.setHours(
    0,
    0,
    0,
    0
  );

  for (
    let i = 0;
    i <= 400;
    i++
  ) {

    const date =
      new Date(today);

    date.setDate(
      today.getDate() + i
    );

    const hijri =
      getHijriParts(date);

    if (!hijri) continue;

    if (
      hijri.month === targetMonth &&
      hijri.day === targetDay
    ) {

      return i;

    }

  }

  return null;

}


// =====================================================
// عرض العد التنازلي
// =====================================================

function setWorshipCountdown(
  elementId,
  days
) {

  const element =
    document.getElementById(
      elementId
    );

  if (!element) return;

  if (days === null) {

    element.textContent =
      "غير متاح";

    return;

  }

  if (days === 0) {

    element.textContent =
      "اليوم";

    return;

  }

  element.textContent =
    `باقي ${days} يوم`;

}


// =====================================================
// تحديث عدادات المواسم
// =====================================================

function updateWorshipCountdowns() {

  // أول رجب
  setWorshipCountdown(
    "rajabCountdown",
    daysUntilHijri(7, 1)
  );

  // ليلة ٢٧ رجب (الإسراء والمعراج)
  setWorshipCountdown(
    "rajabNightCountdown",
    daysUntilHijri(7, 27)
  );

  // رمضان
  setWorshipCountdown(
    "ramadanCountdown",
    daysUntilHijri(9, 1)
  );

  // عيد الفطر
  setWorshipCountdown(
    "fitrCountdown",
    daysUntilHijri(10, 1)
  );

  // بداية الحج
  setWorshipCountdown(
    "hajjCountdown",
    daysUntilHijri(12, 8)
  );

  // عيد الأضحى
  setWorshipCountdown(
    "adhaCountdown",
    daysUntilHijri(12, 10)
  );

        }


function showAudioTestError(label, audio, error) {
  const mediaError = audio && audio.error;
  const detail = mediaError ? `رمز الوسائط ${mediaError.code}` : (error && error.name ? error.name : "خطأ غير معروف");
  console.error(`تعذر تشغيل اختبار ${label}:`, error || mediaError);
  const status = document.getElementById("audioTestStatus");
  if (status) status.textContent = `تعذر تشغيل ${label} (${detail}). تحقق من ملف الصوت ومستوى صوت الوسائط.`;
}


// شاشة الأذان الاختيارية: مغلقة افتراضيًا، وتُحفظ على الجهاز فقط.
document.addEventListener("DOMContentLoaded", () => {
  const box = document.getElementById("adhanScreen");
  if (!box) return;
  box.checked = localStorage.getItem("anyas_adhanScreen") === "true";
  box.addEventListener("change", () => {
    try { localStorage.setItem("anyas_adhanScreen", box.checked ? "true" : "false"); } catch (_) {}
    try { if (typeof syncAndroidNotificationSettings === "function") syncAndroidNotificationSettings(); } catch (_) {}
  });
});
