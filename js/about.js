(() => {
  const $ = id => document.getElementById(id);
  const t = value => window.anyasTranslate ? window.anyasTranslate(value) : value;

  function setStatus(message) {
    const status = $("aboutActionStatus");
    if (status) {
      status.hidden = false;
      status.textContent = t(message);
    }
  }

  function shareStatus(m) { const e = $("moreShareStatus"); if (e) { e.hidden = false; e.textContent = m; } }

  async function copyText(value) {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
    return false;
  }

  const permissionCards = {
    location: {
      status: "locationPermissionStatus",
      enable: "enableLocationPermission",
      settings: "openLocationPermissionSettings",
      message: "locationPermissionMessage",
      enabledMessage: "تم تفعيل إذن الموقع."
    },
    notifications: {
      status: "notificationsPermissionStatus",
      enable: "enableNotificationsPermission",
      settings: "openNotificationsPermissionSettings",
      message: "notificationsPermissionMessage",
      enabledMessage: "تم تفعيل إذن الإشعارات."
    }
  };
  const permissionNeedsSettings = { location: false, notifications: false };

  function hasNativePermissionBridge() {
    const bridge = window.AnyasAndroid;
    return Boolean(bridge && typeof bridge.hasAboutPermission === "function"
      && typeof bridge.requestAboutPermission === "function");
  }

  async function isPermissionGranted(kind) {
    const bridge = window.AnyasAndroid;
    if (bridge && typeof bridge.hasAboutPermission === "function") {
      try { return Boolean(bridge.hasAboutPermission(kind)); } catch (error) { /* use browser permission state */ }
    }
    if (kind === "notifications") {
      return "Notification" in window && Notification.permission === "granted";
    }
    try {
      const permission = await navigator.permissions.query({ name: "geolocation" });
      return permission.state === "granted";
    } catch (error) {
      return false;
    }
  }

  function renderPermission(kind, granted, message = "") {
    const card = permissionCards[kind];
    if (!card) return;
    const status = $(card.status);
    const enableButton = $(card.enable);
    const settingsButton = $(card.settings);
    const messageElement = $(card.message);
    if (status) {
      status.textContent = t(granted ? "مفعّل" : "غير مفعّل");
      status.classList.toggle("is-enabled", Boolean(granted));
    }
    if (enableButton) {
      enableButton.disabled = Boolean(granted);
      enableButton.textContent = t(granted ? "مفعّل" : kind === "location" ? "تفعيل إذن الموقع" : "تفعيل إذن الإشعارات");
    }
    if (settingsButton) {
      settingsButton.hidden = Boolean(granted) || !permissionNeedsSettings[kind] || !hasNativePermissionBridge();
    }
    if (messageElement) messageElement.textContent = message;
  }

  function finishPermissionRequest(kind, granted, message) {
    permissionNeedsSettings[kind] = !granted;
    const fallbackMessage = granted
      ? t(permissionCards[kind].enabledMessage)
      : hasNativePermissionBridge()
        ? t("لم يتم منح الإذن. يمكنك فتح إعدادات التطبيق لتفعيله.")
        : t("أكمل تفعيل الإذن من إعدادات المتصفح أو الهاتف.");
    renderPermission(kind, granted, message || fallbackMessage);
  }

  async function enablePermission(kind) {
    const card = permissionCards[kind];
    const button = $(card?.enable);
    const message = $(card?.message);
    if (!card || !button) return;
    button.disabled = true;
    if (message) message.textContent = t("جارٍ طلب الإذن من الهاتف...");

    try {
      const bridge = window.AnyasAndroid;
      if (hasNativePermissionBridge()) {
        bridge.requestAboutPermission(kind);
        return;
      }

      if (kind === "notifications") {
        if (!("Notification" in window)) {
          finishPermissionRequest(kind, false, t("الإشعارات غير مدعومة على هذا الجهاز."));
          return;
        }
        const result = await Notification.requestPermission();
        finishPermissionRequest(kind, result === "granted");
        return;
      }

      if (!navigator.geolocation) {
        finishPermissionRequest(kind, false, t("الموقع غير متاح في هذا المتصفح."));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        () => finishPermissionRequest(kind, true),
        async error => {
          const granted = await isPermissionGranted(kind);
          const messageText = granted
            ? t(card.enabledMessage)
            : error?.code === 1
              ? t("أكمل تفعيل الإذن من إعدادات المتصفح أو الهاتف.")
              : t("تعذر طلب الإذن. افتح إعدادات التطبيق من الهاتف وحاول مرة أخرى.");
          finishPermissionRequest(kind, granted, messageText);
        },
        { maximumAge: 0, timeout: 12000 }
      );
    } catch (error) {
      finishPermissionRequest(kind, false, t("تعذر طلب الإذن. افتح إعدادات التطبيق من الهاتف وحاول مرة أخرى."));
    }
  }

  async function refreshPermissionStatuses() {
    for (const kind of Object.keys(permissionCards)) {
      renderPermission(kind, await isPermissionGranted(kind));
    }
  }

  function setupPermissionAccordions() {
    for (const kind of Object.keys(permissionCards)) {
      const card = permissionCards[kind];
      $(card.enable)?.closest("details")?.addEventListener("toggle", refreshPermissionStatuses);
      $(card.enable)?.addEventListener("click", () => enablePermission(kind));
      $(card.settings)?.addEventListener("click", () => {
        const bridge = window.AnyasAndroid;
        if (bridge && typeof bridge.openAboutPermissionSettings === "function") {
          bridge.openAboutPermissionSettings();
          const message = $(card.message);
          if (message) message.textContent = t("أكمل تفعيل الإذن من إعدادات المتصفح أو الهاتف.");
        }
      });
    }
    window.anyasAboutPermissionResult = (kind, granted) => {
      if (permissionCards[kind]) finishPermissionRequest(kind, Boolean(granted));
    };
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) refreshPermissionStatuses();
    });
    window.addEventListener("focus", refreshPermissionStatuses);
    refreshPermissionStatuses();
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("aboutDonateCopy")?.addEventListener("click", async () => {
      const number = $("aboutDonateNumber")?.dataset.number || "01003299254";
      const status = $("aboutDonateStatus");
      let ok = false;
      try { ok = await copyText(number); } catch (error) { ok = false; }
      if (!ok) {
        const box = document.createElement("textarea");
        box.value = number; box.setAttribute("readonly", ""); box.style.position = "fixed"; box.style.opacity = "0";
        document.body.appendChild(box); box.select();
        try { ok = document.execCommand("copy"); } catch (error) { ok = false; }
        box.remove();
      }
      if (status) { status.hidden = false; status.textContent = ok ? "تم نسخ الرقم" : "لم نتمكن من النسخ؛ يمكنك تحديد الرقم ونسخه يدويًا."; }
    });
    $("moreShareApp")?.addEventListener("click", async () => {
      const url = "https://anyasapp.github.io/";
      const message = t("أنياس: رفيقك اليومي للصلاة والأذكار والقرآن. حمّله من هنا:");
      const full = message + " " + url;
      const bridge = window.AnyasAndroid;
      try {
        if (bridge && typeof bridge.shareText === "function") { bridge.shareText(full, t("شارك أنياس")); return; }
        if (navigator.share) { await navigator.share({ title: t("أنياس"), text: message, url }); return; }
        const ok = await copyText(full);
        shareStatus(ok ? t("تم نسخ الرسالة. الصقها لمن تحب.") : full);
      } catch (error) {
        if (error?.name !== "AbortError") shareStatus(t("تعذرت المشاركة. حاول مرة أخرى."));
      }
    });
    setupPermissionAccordions();
  }, { once: true });
})();
