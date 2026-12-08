window.anyasFetch = async function anyasFetch(url, options = {}, config = {}) {
  const timeoutMs = Number(config.timeoutMs || 10000);
  const retries = Math.max(0, Number(config.retries ?? 1));
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? window.setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const response = await fetch(url, { ...options, ...(controller ? { signal: controller.signal } : {}) });
      if (timer) window.clearTimeout(timer);
      if (response.ok || response.status < 500 || attempt === retries) return response;
      lastError = new Error(`HTTP ${response.status}`);
    } catch (error) {
      if (timer) window.clearTimeout(timer);
      lastError = error;
      if (attempt === retries) break;
    }
    await new Promise(resolve => window.setTimeout(resolve, 250 * (attempt + 1)));
  }
  throw lastError || new Error("فشل طلب الشبكة");
};

(() => {
  "use strict";

  const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
  const toArabic = value => String(value).replace(/\d/g, d => ARABIC_DIGITS[d]);
  const byId = id => document.getElementById(id);
  const t = value => window.anyasTranslate ? window.anyasTranslate(value) : value;
  const prayerNames = { Fajr: "الفجر", Dhuhr: "الظهر", Asr: "العصر", Maghrib: "المغرب", Isha: "العشاء" };
  const prayerKeys = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
  const prayerLabel = (key, date = new Date()) => key === "Dhuhr" && date.getDay() === 5 ? "الجمعة" : prayerNames[key];

  function initOfflineMode() {
    const status = byId("offlineConnectionStatus");
    const retry = byId("retryOfflineDataButton");
    if (!status && !retry) return;
    const render = () => {
      const english = document.documentElement.lang === "en";
      if (status) status.textContent = navigator.onLine
        ? (english ? "Online — fresh data can be loaded." : "متصل — يمكن تحميل بيانات حديثة.")
        : (english ? "Offline — using local data." : "غير متصل — يتم استخدام البيانات المحلية.");
      if (retry) retry.textContent = english ? "Refresh prayer times" : "إعادة تحديث المواقيت";
    };
    retry?.addEventListener("click", async () => {
      retry.disabled = true;
      retry.textContent = document.documentElement.lang === "en" ? "Refreshing…" : "جارٍ التحديث…";
      try {
        const latitude = Number(window.currentLatitude);
        const longitude = Number(window.currentLongitude);
        if (Number.isFinite(latitude) && Number.isFinite(longitude) && typeof window.loadPrayerTimes === "function") await window.loadPrayerTimes(latitude, longitude);
        else window.detectLocationAndLoadTimes?.({ allowPrompt: false });
      } finally { retry.disabled = false; render(); }
    });
    window.addEventListener("online", render);
    window.addEventListener("offline", render);
    render();
  }

  function initGreeting() {
    const input = byId("userNameInput");
    const greeting = byId("homeGreeting");
    const saved = localStorage.getItem("anyas_user_name") || "أخي المسلم";
    const render = () => {
      const name = (input?.value || saved || "أخي المسلم").trim() || "أخي المسلم";
      if (greeting) greeting.textContent = `السلام عليكم يا ${name}`;
    };
    if (input) {
      input.value = saved === "أخي المسلم" ? "" : saved;
      input.addEventListener("input", () => {
        const value = input.value.trim();
        localStorage.setItem("anyas_user_name", value || "أخي المسلم");
        render();
      });
    }
    render();
  }

  function openPage(id) {
    if (typeof window.goToPage === "function") window.goToPage(id);
    else document.getElementById(`page-${id}`)?.classList.add("active");
  }

  function currentCoordinates() {
    const saved = JSON.parse(localStorage.getItem("anyas_manual_location") || "null");
    return saved?.latitude && saved?.longitude ? saved : {
      latitude: window.currentLatitude,
      longitude: window.currentLongitude,
      city: byId("prayerHeroCity")?.textContent || "موقعك الحالي"
    };
  }

  function initPrayerShare() {
    const button = byId("sharePrayerTimesButton");
    const status = byId("prayerShareStatus");
    if (!button) return;
    const format = value => {
      const match = String(value || "--").match(/^(\d{1,2}):(\d{2})/);
      if (!match) return String(value || "--");
      const hour = Number(match[1]);
      const shown = window.getTimeFormat?.() === "24"
        ? `${String(hour).padStart(2, "0")}:${match[2]}`
        : `${String(hour % 12 || 12).padStart(2, "0")}:${match[2]} ${hour >= 12 ? "م" : "ص"}`;
      return window.anyasIsEnglish && window.anyasIsEnglish() ? shown : (window.anyasArDigits ? window.anyasArDigits(shown) : shown);
    };
    button.addEventListener("click", async () => {
      const english = document.documentElement.lang === "en";
      const timings = window.todayTimings || {};
      const city = byId("prayerHeroCity")?.textContent || (english ? "My city" : "مدينتي");
      const names = english ? { Fajr: "Fajr", Sunrise: "Sunrise", Dhuhr: "Dhuhr", Asr: "Asr", Maghrib: "Maghrib", Isha: "Isha" } : { Fajr: "الفجر", Sunrise: "الشروق", Dhuhr: "الظهر", Asr: "العصر", Maghrib: "المغرب", Isha: "العشاء" };
      const lines = Object.keys(names).map(key => `${names[key]}: ${format(timings[key])}`);
      const text = english ? `Prayer times for ${city}\n${lines.join("\n")}\n\nShared from Anyas` : `مواقيت الصلاة في ${city}\n${lines.join("\n")}\n\nمشاركة من تطبيق أنياس`;
      try {
        if (!english && window.anyasShareImage?.sharePrayerCard && Object.keys(names).every(k => /\d/.test(String(timings[k] || "")))) {
          const zone = (() => { try { return JSON.parse(localStorage.getItem("anyas_manual_location") || "null")?.timezone || undefined; } catch (e) { return undefined; } })();
          let date = "";
          try { date = new Intl.DateTimeFormat("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: zone }).format(new Date()); } catch (e) { date = ""; }
          let imageOk = true;
          await window.anyasShareImage.sharePrayerCard({ city, date, rows: Object.keys(names).map(k => [names[k], format(timings[k])]) }, "night", msg => { if (msg && status) { status.hidden = false; status.textContent = msg; if (/تعذر/.test(msg)) imageOk = false; window.setTimeout(() => { status.hidden = true; }, 2800); } }).catch(() => { imageOk = false; });
          if (imageOk) return;
        }
        if (navigator.share) await navigator.share({ title: english ? "Prayer times" : "مواقيت الصلاة", text });
        else if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
        else throw new Error("clipboard unavailable");
        if (status) { status.hidden = false; status.textContent = navigator.share ? (english ? "Share sheet opened." : "تم فتح قائمة المشاركة.") : (english ? "Prayer times copied." : "تم نسخ المواقيت."); window.setTimeout(() => { status.hidden = true; }, 2800); }
      } catch (error) {
        if (error?.name !== "AbortError" && status) { status.hidden = false; status.textContent = english ? "Could not share. Try again." : "تعذر المشاركة. حاول مرة أخرى."; }
      }
    });
  }

  function initCityPicker() {
    const open = byId("openCityPickerButton");
    const back = byId("cityPickerBackButton");
    const search = byId("citySearchButton");
    const input = byId("citySearchInput");
    const results = byId("citySearchResults");
    const recentResults = byId("recentCityResults");
    const recentSection = byId("recentCitiesSection");
    const commonResults = byId("commonCityResults");
    const current = byId("useCurrentLocationButton");
    if (!open || !search || !input || !results) return;
    const recentKey = "anyas_recent_cities";
    const commonCities = Array.isArray(window.ANYAS_COMMON_CITIES) ? window.ANYAS_COMMON_CITIES : [];
    const normalize = value => String(value || "").trim().toLocaleLowerCase("ar");
    const readRecent = () => {
      try { return JSON.parse(localStorage.getItem(recentKey) || "[]").filter(item => Number.isFinite(Number(item.latitude)) && Number.isFinite(Number(item.longitude))); }
      catch (_) { return []; }
    };
    const saveRecent = location => {
      const key = `${Number(location.latitude).toFixed(3)},${Number(location.longitude).toFixed(3)}`;
      const next = [location, ...readRecent().filter(item => `${Number(item.latitude).toFixed(3)},${Number(item.longitude).toFixed(3)}` !== key)].slice(0, 5);
      try { localStorage.setItem(recentKey, JSON.stringify(next)); } catch (_) { /* optional */ }
    };
    const selectCity = location => {
      const safeLocation = { latitude: Number(location.latitude), longitude: Number(location.longitude), city: location.city || "موقعك الحالي", country: location.country || "" };
      if (location.timezone) safeLocation.timezone = location.timezone;
      localStorage.setItem("anyas_manual_location", JSON.stringify(safeLocation));
      localStorage.setItem("anyas_city_name", safeLocation.country ? `${safeLocation.city}، ${safeLocation.country}` : safeLocation.city);
      localStorage.setItem("anyas_location_start_choice", "manual");
      saveRecent(safeLocation);
      window.currentLatitude = safeLocation.latitude;
      window.currentLongitude = safeLocation.longitude;
      window.lastKnownLocation = safeLocation;
      const city = byId("prayerHeroCity");
      if (city) city.textContent = safeLocation.country ? `${safeLocation.city}، ${safeLocation.country}` : safeLocation.city;
      window.loadPrayerTimes?.(safeLocation.latitude, safeLocation.longitude);
      window.dispatchEvent(new CustomEvent("anyas:location-updated", { detail: safeLocation }));
      renderLocalCities();
      openPage("home");
    };
    const labelOf = location => (location.country ? `${location.city}، ${location.country}` : location.city);
    const renderButtons = (container, cities, query = "") => {
      if (!container) return;
      container.replaceChildren();
      const needle = normalize(query);
      cities.forEach(location => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "city-result";
        const name = document.createElement("span");
        name.className = "city-result-name";
        const cityName = String(location.city || "");
        if (needle && normalize(cityName).startsWith(needle)) {
          const mark = document.createElement("mark");
          mark.textContent = cityName.slice(0, needle.length);
          name.append(mark, cityName.slice(needle.length));
        } else {
          name.textContent = cityName;
        }
        button.appendChild(name);
        const detail = [location.admin1, location.country].filter(Boolean).join(document.documentElement.lang === "en" ? ", " : "، ");
        if (detail) {
          const sub = document.createElement("span");
          sub.className = "city-result-detail";
          sub.textContent = detail;
          button.appendChild(sub);
        }
        button.addEventListener("click", () => selectCity(location));
        container.appendChild(button);
      });
    };
    const commonSection = byId("commonCitiesSection");
    const statusLine = byId("citySearchStatus");
    const clearButton = byId("citySearchClear");
    const setStatus = text => { if (!statusLine) return; statusLine.textContent = text || ""; statusLine.hidden = !text; };
    const sameSpot = (a, b) => Math.abs(Number(a.latitude) - Number(b.latitude)) < 0.05 && Math.abs(Number(a.longitude) - Number(b.longitude)) < 0.05;
    const lang = () => (document.documentElement.lang === "en" ? "en" : "ar");
    // توحيد الحروف العربية واللاتينية للمطابقة: بلا تشكيل ولا تطويل، وهمزات الألف واحدة، والياء/الألف المقصورة، والتاء المربوطة.
    const fold = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, "")
      .replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627").replace(/\u0649/g, "\u064a").replace(/\u0629/g, "\u0647").toLocaleLowerCase().trim();
    const stripAl = value => value.replace(/^\u0627\u0644/, "");
    // فهرس الأماكن (GeoNames، ترخيص CC BY 4.0) محفوظ مع التطبيق، يُحمّل عند فتح الشاشة، فلا يُرسل ما تكتبه لأي خدمة.
    let placeIndex = null, placeIndexState = "idle";
    const loadPlaceIndex = () => {
      if (placeIndexState !== "idle") return;
      placeIndexState = "loading";
      fetch("data/places-index.json?v=20261128-1")
        .then(response => { if (!response.ok) throw new Error(`HTTP ${response.status}`); return response.json(); })
        .then(data => {
          data.p.forEach(row => { row.f = [stripAl(fold(row[0])), fold(row[1])]; });
          placeIndex = data; placeIndexState = "ready";
          if (input.value.trim()) onType();
        })
        .catch(() => { placeIndexState = "idle"; if (input.value.trim()) onType(); setStatus("تعذر تحميل قائمة المدن. جرّب البحث على الإنترنت."); });
    };
    const placeToLocation = row => {
      const data = placeIndex, country = data.c[row[2]] || [], admin = data.a[row[3]] || [];
      const en = lang() === "en";
      return {
        city: en ? row[1] : (row[0] || row[1]),
        admin1: en ? (admin[1] || "") : (admin[0] || admin[1] || ""),
        country: en ? (country[1] || "") : (country[0] || country[1] || ""),
        latitude: row[4], longitude: row[5], timezone: data.tz[row[6]]
      };
    };
    // الأسماء التي تبدأ بما كُتب أولًا (مرتبة بعدد السكان)، ثم المدن الشائعة المحلية المحتوية للنص.
    const searchLocal = query => {
      const needle = fold(query), needleAr = stripAl(needle);
      const out = [];
      const push = location => { if (!out.some(item => sameSpot(item, location))) out.push(location); };
      readRecent().forEach(city => { const n = fold(city.city); if (n.startsWith(needle) || stripAl(n).startsWith(needleAr)) push(city); });
      commonCities.forEach(city => { const n = fold(city.city); if (n.startsWith(needle) || stripAl(n).startsWith(needleAr)) push(city); });
      if (placeIndex) {
        // الدول العربية أولًا ثم باقي العالم، وكل مجموعة بترتيب عدد السكان.
        const arab = new Set(["DZ", "BH", "KM", "DJ", "EG", "IQ", "JO", "KW", "LB", "LY", "MR", "MA", "OM", "PS", "QA", "SA", "SO", "SD", "SY", "TN", "AE", "YE"]);
        for (const pass of [true, false]) {
          for (const row of placeIndex.p) {
            if (arab.has(row[2]) !== pass) continue;
            if (row.f[0].startsWith(needleAr) || row.f[1].startsWith(needle)) { push(placeToLocation(row)); if (out.length >= 25) break; }
          }
          if (out.length >= 25) break;
        }
      }
      if (out.length < 25) commonCities.forEach(city => { if (fold(`${city.city} ${city.country}`).includes(needle)) push(city); });
      return out.slice(0, 25);
    };
    const renderLocalCities = (query = "") => {
      const needle = fold(query);
      const recent = readRecent();
      const common = commonCities.filter(city => !recent.some(item => sameSpot(item, city)));
      if (recentSection) recentSection.hidden = !!needle || recent.length === 0;
      if (commonSection) commonSection.hidden = !!needle;
      renderButtons(recentResults, recent);
      renderButtons(commonResults, common.slice(0, 12));
      return recent.length + common.length;
    };
    const addOnlineRow = query => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "city-result city-online-row";
      const name = document.createElement("span");
      name.className = "city-result-name";
      name.textContent = "بحث على الإنترنت";
      row.appendChild(name);
      row.addEventListener("click", () => onlineSearch(query));
      results.appendChild(row);
    };
    // بحث الإنترنت بطلب صريح فقط (زر أو Enter)، بدون إرسال أثناء الكتابة. المصدر الأول Open-Meteo Geocoding، وإن لم يرجع شيئًا يُجرَّب Nominatim.
    const onlineSearch = async query => {
      if (!query) return;
      if (!navigator.onLine) { setStatus("دون اتصال: نتائج المدن الشائعة فقط."); return; }
      setStatus("جارٍ البحث…");
      const online = [];
      try {
        const response = await window.anyasFetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=15&language=${lang()}&format=json`, {}, { timeoutMs: 9000, retries: 1 });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        (data.results || []).forEach(item => online.push({ city: item.name, admin1: item.admin1 || "", country: item.country || "", latitude: item.latitude, longitude: item.longitude, timezone: item.timezone }));
      } catch (error) { /* يُجرَّب Nominatim */ }
      let failed = false;
      if (!online.length) {
        try {
          const response = await window.anyasFetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=${lang()}&q=${encodeURIComponent(query)}`, {}, { timeoutMs: 9000, retries: 1 });
          const places = await response.json();
          places.forEach(place => online.push({ city: place.name || query, admin1: "", country: place.address?.country || "", latitude: place.lat, longitude: place.lon }));
        } catch (error) { failed = true; }
      }
      const merged = [...searchLocal(query)];
      online.forEach(loc => { if (!merged.some(item => sameSpot(item, loc))) merged.push(loc); });
      renderButtons(results, merged, query);
      setStatus(merged.length ? "" : (failed ? "تعذر البحث الآن. جرّب مرة أخرى أو استخدم مدينة شائعة." : "لم نجد المدينة. جرّب كتابة المدينة والدولة."));
    };
    // بحث فوري أثناء الكتابة من حرف واحد، محليًا بالكامل.
    const onType = () => {
      const q = input.value.trim();
      if (clearButton) clearButton.hidden = !q;
      if (!q) { results.replaceChildren(); setStatus(""); renderLocalCities(); return; }
      loadPlaceIndex();
      renderLocalCities(q);
      const found = searchLocal(q);
      renderButtons(results, found, q);
      addOnlineRow(q);
      setStatus(placeIndexState === "loading" ? "جارٍ تجهيز قائمة المدن…" : (found.length ? "" : "لا نتائج في المدن المحفوظة. جرّب «بحث على الإنترنت»."));
    };
    open.addEventListener("click", () => { openPage("city-picker"); document.querySelectorAll(".nav-item").forEach(nav => nav.classList.toggle("active", nav.getAttribute("data-page") === "home")); loadPlaceIndex(); });
    back?.addEventListener("click", () => openPage("home"));
    renderLocalCities();
    input.addEventListener("input", onType);
    input.addEventListener("keydown", event => { if (event.key === "Enter") { event.preventDefault(); onlineSearch(input.value.trim()); } });
    clearButton?.addEventListener("click", () => { input.value = ""; onType(); input.focus(); });
    current?.addEventListener("click", () => {
      try { localStorage.setItem("anyas_location_start_choice", "current"); } catch (error) { /* optional */ }
      localStorage.removeItem("anyas_manual_location");
      results.textContent = "جارٍ تحديد موقعك…";
      window.detectLocationAndLoadTimes?.();
      openPage("home");
    });
    search.addEventListener("click", () => onlineSearch(input.value.trim()));
  }

  function initPrayerSchedule() {
    const open = byId("openPrayerScheduleButton");
    const back = byId("prayerScheduleBackButton");
    const list = byId("prayerScheduleList");
    const adjust = byId("scheduleManualAdjustButton");
    if (!open || !list) return;
    open.addEventListener("click", () => { openPage("prayer-schedule"); loadSchedule("tomorrow"); });
    back?.addEventListener("click", () => openPage("home"));
    adjust?.addEventListener("click", () => byId("openManualPrayerSettings")?.click());
    document.querySelectorAll("[data-schedule-view]").forEach(tab => tab.addEventListener("click", () => {
      document.querySelectorAll("[data-schedule-view]").forEach(item => item.classList.toggle("active", item === tab));
      loadSchedule(tab.dataset.scheduleView);
    }));

    // الصفحة تُفتح من أكثر من مدخل (عنوان «مواقيت الصلاة»، بطاقة الصلاة، شريط يوم المسلم)،
    // وبعضها لا يشغّل التحميل، فتظهر «جارٍ تحميل الجدول…» بلا نهاية. نحمّل عند ظهور الصفحة.
    const schedulePage = document.getElementById("page-prayer-schedule");
    if (schedulePage) {
      const ensureScheduleLoaded = () => {
        if (!schedulePage.classList.contains("active")) return;
        if (!list.querySelector(".schedule-loading")) return;
        loadSchedule("tomorrow");
      };
      new MutationObserver(ensureScheduleLoaded).observe(schedulePage, { attributes: true, attributeFilter: ["class"] });
      ensureScheduleLoaded();
    }
    let latestScheduleRequest = 0;
    let monthShare = null;
    const monthShareButton = byId("shareMonthScheduleButton"), monthShareStatus = byId("shareMonthScheduleStatus");
    function syncMonthShare() { if (monthShareButton) monthShareButton.hidden = !monthShare; if (monthShareStatus) { monthShareStatus.hidden = true; monthShareStatus.textContent = ""; } }
    monthShareButton?.addEventListener("click", async () => {
      if (!monthShare || !window.anyasShareImage?.shareMonthCard) return;
      monthShareButton.disabled = true;
      await window.anyasShareImage.shareMonthCard(monthShare, "night", msg => { if (msg && monthShareStatus) { monthShareStatus.hidden = false; monthShareStatus.textContent = msg; } });
      monthShareButton.disabled = false;
    });
    // حساب محلي بحساب التطبيق نفسه (adhan) ليعمل جدول المواقيت بلا إنترنت.
    function localDayData(date) {
      try {
        const loc = currentCoordinates();
        const lat = Number(loc?.latitude), lon = Number(loc?.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || !window.adhan) return null;
        const method = window.getCalculationMethod?.() || 5;
        const school = window.getAsrMadhab?.() === "hanafi" ? 1 : 0;
        const factory = (typeof ADHAN_METHOD_FACTORIES !== "undefined" && ADHAN_METHOD_FACTORIES[method]) || "Egyptian";
        const params = (window.adhan.CalculationMethod[factory] || window.adhan.CalculationMethod.Egyptian)();
        params.madhab = school === 1 ? window.adhan.Madhab.Hanafi : window.adhan.Madhab.Shafi;
        const at = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
        const times = new window.adhan.PrayerTimes(new window.adhan.Coordinates(lat, lon), at, params);
        const hhmm = value => String(value.getHours()).padStart(2, "0") + ":" + String(value.getMinutes()).padStart(2, "0");
        return {
          timings: {
            Fajr: hhmm(times.fajr), Sunrise: hhmm(times.sunrise), Dhuhr: hhmm(times.dhuhr),
            Asr: hhmm(times.asr), Maghrib: hhmm(times.maghrib), Isha: hhmm(times.isha)
          }
        };
      } catch (error) {
        return null;
      }
    }
    function localMonthData(hijriMonth) {
      const today = new Date();
      const out = [];
      for (let offset = -62; offset <= 62; offset += 1) {
        const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
        const parts = window.getDisplayedHijriParts?.(date);
        if (!parts) continue;
        if (hijriMonth && (Number(parts.year) !== Number(hijriMonth.year) || Number(parts.month) !== Number(hijriMonth.month))) continue;
        const day = localDayData(date);
        if (!day) return null;
        out.push({
          timings: day.timings,
          date: {
            gregorian: { year: String(date.getFullYear()), month: { number: date.getMonth() + 1 }, day: String(date.getDate()) },
            hijri: { day: parts.day, year: parts.year, month: { ar: parts.monthName, en: parts.monthName } }
          }
        });
      }
      return out.length ? out : null;
    }
    function markLocalSchedule() {
      if (!list || list.querySelector(".schedule-offline-note")) return;
      const note = document.createElement("div");
      note.className = "schedule-offline-note";
      note.textContent = "محسوبة على جهازك دون إنترنت";
      list.appendChild(note);
    }
    function renderLocalSchedule(view, date, hijriMonth) {
      if (view === "month") {
        const month = localMonthData(hijriMonth);
        if (!month) return false;
        renderMonth(month, hijriMonth);
      } else {
        const day = localDayData(date);
        if (!day) return false;
        renderDay(day, date);
      }
      markLocalSchedule();
      return true;
    }
    function setScheduleLocationLabel(location) {
      const label = byId("scheduleLocationLabel");
      if (label) label.textContent = `${location.city || "مدينتك"} · مواقيت الصلاة`;
    }

    async function loadSchedule(view) {
      const requestId = ++latestScheduleRequest;
      const location = currentCoordinates();
      const latitude = Number(location?.latitude);
      const longitude = Number(location?.longitude);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) { list.textContent = "حدّد مدينتك أولًا."; return; }
      list.innerHTML = '<div class="schedule-loading">جارٍ تحميل المواقيت…</div>';
      monthShare = null; syncMonthShare();
      const date = new Date();
      if (view === "tomorrow") date.setDate(date.getDate() + 1);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const hijriMonth = view === "month" ? window.getDisplayedHijriParts?.(date) : null;
      const method = window.getCalculationMethod?.() || 5;
      const school = window.getAsrMadhab?.() === "hanafi" ? 1 : 0;
      // بلا اتصال لا ننتظر الشبكة أصلًا: نحسب المواقيت على الجهاز مباشرة.
      if (typeof navigator !== "undefined" && navigator.onLine === false && renderLocalSchedule(view, date, hijriMonth)) {
        setScheduleLocationLabel(location);
        return;
      }
      try {
        let data;
        if (view === "tomorrow") {
          const day = String(date.getDate()).padStart(2, "0");
          const response = await window.anyasFetch(`https://api.aladhan.com/v1/timings/${day}-${month}-${year}?latitude=${latitude}&longitude=${longitude}&method=${method}&school=${school}`, {}, { timeoutMs: 9000, retries: 1 });
          if (!response.ok) throw new Error("Prayer time request failed");
          data = (await response.json()).data;
          if (!data) throw new Error("Prayer time data is missing");
          if (requestId !== latestScheduleRequest) return;
          renderDay(data, date);
        } else if (hijriMonth?.year && hijriMonth?.month) {
          const response = await window.anyasFetch(`https://api.aladhan.com/v1/hijriCalendar/${hijriMonth.year}/${hijriMonth.month}?latitude=${latitude}&longitude=${longitude}&method=${method}&school=${school}`, {}, { timeoutMs: 9000, retries: 1 });
          if (!response.ok) throw new Error("Hijri calendar request failed");
          data = (await response.json()).data || [];
          if (requestId !== latestScheduleRequest) return;
          renderMonth(data, hijriMonth);
        } else {
          const response = await window.anyasFetch(`https://api.aladhan.com/v1/calendar/${year}/${month}?latitude=${latitude}&longitude=${longitude}&method=${method}&school=${school}`, {}, { timeoutMs: 9000, retries: 1 });
          if (!response.ok) throw new Error("Calendar request failed");
          data = (await response.json()).data || [];
          if (requestId !== latestScheduleRequest) return;
          renderMonth(data, null);
        }
        setScheduleLocationLabel(location);
      } catch (error) {
        if (requestId !== latestScheduleRequest) return;
        if (renderLocalSchedule(view, date, hijriMonth)) { setScheduleLocationLabel(location); return; }
        list.textContent = "تعذر تحميل الجدول. تأكد من الاتصال بالإنترنت.";
      }
    }
    function hijriDateFor(date, source) {
      const displayed = window.getDisplayedHijriParts?.(date);
      if (displayed) return displayed;
      const monthNames = ["", "المحرّم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوّال", "ذو القعدة", "ذو الحجة"];
      const month = Number(source?.month?.number) || 0;
      return {
        day: Number(source?.day) || date.getDate(),
        month,
        monthName: source?.month?.ar || monthNames[month] || "التاريخ الهجري",
        year: Number(source?.year) || date.getFullYear()
      };
    }
    function formatScheduleTime(value) {
      const clean = String(value || "--").replace(/\s*\([^)]*\)/g, "").trim();
      const match = clean.match(/^(\d{1,2}):(\d{2})/);
      if (!match) return clean;
      const hour = Number(match[1]);
      const hour12 = hour % 12 || 12;
      const period = hour >= 12 ? "م" : "ص";
      const shown = window.getTimeFormat?.() === "24"
        ? `${String(hour).padStart(2, "0")}:${match[2]}`
        : `${String(hour12).padStart(2, "0")}:${match[2]} ${period}`;
      return window.anyasIsEnglish && window.anyasIsEnglish() ? shown : (window.anyasArDigits ? window.anyasArDigits(shown) : shown);
    }
    function renderDay(data, date) {
      const timings = data.timings || {};
      const hijri = hijriDateFor(date, data.date?.hijri);
      const heading = document.createElement("div");
      heading.className = "schedule-day-title";
      const primaryDate = document.createElement("strong");
      primaryDate.textContent = `${toArabic(hijri.day)} ${hijri.monthName} ${toArabic(hijri.year)} ` + (window.anyasHijriEra ? window.anyasHijriEra() : "هـ");
      const secondaryDate = document.createElement("span");
      secondaryDate.textContent = date.toLocaleDateString((window.anyasLocale ? window.anyasLocale() : "ar-EG"), { weekday: "long", day: "numeric", month: "long" });
      heading.append(primaryDate, secondaryDate);
      list.replaceChildren(heading);
      prayerKeys.forEach(key => addRow(prayerLabel(key, date), timings[key]));
    }
    function renderMonth(data, selectedHijriMonth) {
      const weekdays = { Sunday: "الأحد", Monday: "الاثنين", Tuesday: "الثلاثاء", Wednesday: "الأربعاء", Thursday: "الخميس", Friday: "الجمعة", Saturday: "السبت" };
      list.replaceChildren();
      if (!Array.isArray(data) || !data.length) { list.textContent = "لا توجد مواقيت متاحة لهذا الشهر."; return; }
      const firstHijri = data[0].date?.hijri || {};
      const monthName = selectedHijriMonth?.monthName || firstHijri.month?.ar || firstHijri.month?.en || "الشهر الهجري";
      const monthYear = selectedHijriMonth?.year || firstHijri.year || "";
      const note = document.createElement("div");
      note.className = "schedule-month-note";
      const title = document.createElement("strong");
      title.textContent = `${monthName} ${toArabic(monthYear)} ` + (window.anyasHijriEra ? window.anyasHijriEra() : "هـ");
      const hint = document.createElement("span");
      hint.textContent = "التاريخ الميلادي للتوضيح";
      note.append(title, hint);
      list.appendChild(note);
      const shareRows = [];
      data.slice(0, 31).forEach(day => {
        const gregorian = day.date?.gregorian || {};
        const gregYear = Number(gregorian.year) || new Date().getFullYear();
        const gregMonth = Math.max(1, Number(gregorian.month?.number) || 1) - 1;
        const gregDay = Math.max(1, Number(gregorian.day) || 1);
        const dayDate = new Date(gregYear, gregMonth, gregDay);
        const hijri = day.date?.hijri || {};
        const hijriDay = toArabic(hijri.day || "");
        const row = document.createElement("div");
        row.className = "schedule-month-row";
        const dateHeader = document.createElement("div");
        dateHeader.className = "schedule-month-date";
        const dateNumber = document.createElement("strong");
        dateNumber.className = "schedule-month-day";
        dateNumber.textContent = hijriDay;
        const dateCopy = document.createElement("div");
        dateCopy.className = "schedule-month-copy";
        const monthLabel = document.createElement("b");
        const apiMonthNumber = Number(hijri.month?.number);
        monthLabel.textContent = selectedHijriMonth && apiMonthNumber === Number(selectedHijriMonth.month)
          ? monthName
          : hijri.month?.ar || hijri.month?.en || monthName;
        const gregorianDate = document.createElement("small");
        const weekday = weekdays[gregorian.weekday?.en] || "";
        gregorianDate.textContent = `${weekday ? `${weekday} · ` : ""}${dayDate.toLocaleDateString((window.anyasLocale ? window.anyasLocale() : "ar-EG"), { day: "numeric", month: "short" })}`;
        dateCopy.append(monthLabel, gregorianDate);
        dateHeader.append(dateNumber, dateCopy);
        const dayTimings = typeof applyPrayerOffsetsToTimings === "function" ? applyPrayerOffsetsToTimings(day.timings) : day.timings;
        const times = document.createElement("div");
        times.className = "schedule-month-times";
        times.setAttribute("aria-label", "مواقيت الصلوات");
        prayerKeys.forEach(key => {
          const timeCell = document.createElement("div");
          timeCell.className = "schedule-month-time";
          const prayerName = document.createElement("span");
          prayerName.textContent = prayerLabel(key, dayDate);
          const time = document.createElement("strong");
          time.textContent = formatScheduleTime(dayTimings?.[key]);
          timeCell.append(prayerName, time);
          times.appendChild(timeCell);
        });
        row.append(dateHeader, times);
        list.appendChild(row);
        shareRows.push({ d: hijriDay, w: gregorianDate.textContent, fri: dayDate.getDay() === 5, t: prayerKeys.map(key => formatScheduleTime(dayTimings?.[key])) });
      });
      const city = currentCoordinates()?.city || "مدينتك";
      monthShare = { city, title: `${monthName} ${toArabic(monthYear)} ` + (window.anyasHijriEra ? window.anyasHijriEra() : "هـ"), heads: prayerKeys.map(k => prayerNames[k]), rows: shareRows, note: (() => { try { return Object.values(getPrayerOffsets()).some(v => parseInt(v, 10)) ? "حسب جدول التطبيق مع تعديلات الدقائق اليدوية" : "حسب جدول التطبيق"; } catch (e) { return "حسب جدول التطبيق"; } })() };
      syncMonthShare();
    }
    function addRow(name, time) {
      const row = document.createElement("div"); row.className = "schedule-row";
      const label = document.createElement("span"); label.textContent = name;
      const value = document.createElement("strong"); value.textContent = formatScheduleTime(time);
      row.append(label, value); list.appendChild(row);
    }
  }

  function getTime(key) {
    const value = window.todayTimings?.[key];
    if (!value) return null;
    const match = String(value).match(/(\d{1,2}):(\d{2})/); if (!match) return null;
    const date = new Date(); date.setHours(Number(match[1]), Number(match[2]), 0, 0); return date;
  }

  function updateFridayPrayerLabel() {
    const title = document.querySelector('[data-prayer="Dhuhr"] .prayer-title');
    if (title) title.textContent = prayerLabel("Dhuhr");
  }

  function updatePrayerMoment() {
    const now = new Date();
    let active = null;
    for (const key of prayerKeys) {
      const time = getTime(key); if (!time) continue;
      const diff = Math.floor((now - time) / 60000);
      if (diff >= 0 && diff < (key === "Maghrib" ? 0 : 15)) active = { key, diff };
    }
    const note = byId("prayerStateNote") || (() => { const el = document.createElement("div"); el.id = "prayerStateNote"; el.className = "prayer-state-note"; byId("countdown")?.after(el); return el; })();
    if (active) note.textContent = `الإقامة بعد ${toArabic(15 - active.diff)} دقيقة`;
    else note.textContent = "";
  }

  function initNotificationsList() {
    const list = byId("notificationList");
    if (!list) return;
    const bell = byId("notificationBellButton");
    const badge = byId("notificationBadge");
    const back = byId("notificationsBackButton");
    const unreadCount = byId("notificationUnreadCount");
    const unreadLabel = byId("notificationUnreadLabel");
    const filterAll = byId("filterAllNotificationsButton");
    const filterUnread = byId("filterUnreadNotificationsButton");
    const markAll = byId("markAllNotificationsReadButton");
    const clearAll = byId("clearNotificationsButton");
    const manage = byId("manageNotificationsButton");
    const openSettingsFromEmpty = () => {
      openPage("settings");
      window.setTimeout(() => {
        const heading = byId("notificationSettingsHeading");
        if (heading && heading.getAttribute("aria-expanded") === "false") heading.click();
        heading?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
    };
    let unreadOnly = false;
    const bellSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>';
    const readHistory = () => {
      try {
        const raw = window.AnyasAndroid && typeof window.AnyasAndroid.getNotificationHistory === "function"
          ? window.AnyasAndroid.getNotificationHistory()
          : localStorage.getItem("anyas_notification_history") || "[]";
        const items = JSON.parse(raw);
        return Array.isArray(items) ? items.filter(item => item && typeof item === "object").sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0)) : [];
      } catch (error) {
        console.warn("تعذر قراءة صندوق الإشعارات:", error);
        return [];
      }
    };
    const markAllRead = () => {
      if (window.AnyasAndroid && typeof window.AnyasAndroid.markNotificationHistoryRead === "function") {
        window.AnyasAndroid.markNotificationHistoryRead();
        return;
      }
      const items = readHistory().map(item => ({ ...item, read: true }));
      try { localStorage.setItem("anyas_notification_history", JSON.stringify(items)); } catch (error) { console.warn("تعذر تحديث حالة قراءة الإشعارات:", error); }
    };
    const deleteItem = id => {
      if (!id) return;
      if (window.AnyasAndroid && typeof window.AnyasAndroid.deleteNotificationHistoryItem === "function") {
        window.AnyasAndroid.deleteNotificationHistoryItem(String(id));
        return;
      }
      try { localStorage.setItem("anyas_notification_history", JSON.stringify(readHistory().filter(item => item.id !== id))); } catch (error) { console.warn("تعذر حذف الإشعار:", error); }
    };
    const clearHistory = () => {
      if (window.AnyasAndroid && typeof window.AnyasAndroid.clearNotificationHistory === "function") {
        window.AnyasAndroid.clearNotificationHistory();
        return;
      }
      try { localStorage.removeItem("anyas_notification_history"); } catch (error) { console.warn("تعذر مسح سجل الإشعارات:", error); }
    };
    const formatTime = timestamp => {
      const date = new Date(Number(timestamp));
      if (!Number.isFinite(date.getTime())) return "";
      let locale = "ar-EG";
      try { if (localStorage.getItem("anyas_language") === "en") locale = "en-US"; } catch (error) { }
      return new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(date);
    };
    const render = (markRead = false) => {
      let items = readHistory();
      if (markRead && items.some(item => !item.read)) {
        markAllRead();
        items = items.map(item => ({ ...item, read: true }));
      }
      const unread = items.filter(item => !item.read).length;
      if (badge) {
        badge.textContent = toArabic(unread);
        badge.hidden = unread === 0;
        badge.setAttribute("aria-label", `${toArabic(unread)} ${t(unread === 1 ? "إشعار غير مقروء" : "إشعارات غير مقروءة")}`);
      }
      if (unreadCount) unreadCount.textContent = toArabic(unread);
      if (unreadLabel) unreadLabel.textContent = t(unread === 1 ? "إشعار غير مقروء" : "إشعارات غير مقروءة");
      filterAll?.setAttribute("aria-pressed", String(!unreadOnly));
      filterUnread?.setAttribute("aria-pressed", String(unreadOnly));
      const visibleItems = unreadOnly ? items.filter(item => !item.read) : items;
      list.replaceChildren();
      if (!visibleItems.length) {
        const empty = document.createElement("div");
        empty.className = "notification-empty";
        const icon = document.createElement("span");
        icon.className = "notification-empty-icon";
        icon.innerHTML = bellSvg;
        const title = document.createElement("strong");
        title.textContent = unreadOnly ? "لا توجد إشعارات غير مقروءة" : t("لا توجد إشعارات بعد");
        const hint = document.createElement("small");
        hint.textContent = unreadOnly ? "انتقل إلى «الكل» لعرض سجل الإشعارات." : t("ستظهر هنا التنبيهات عند وصولها، لتراجعها متى شئت.");
        empty.append(icon, title, hint);
        if (!unreadOnly) {
          const settingsButton = document.createElement("button");
          settingsButton.type = "button";
          settingsButton.className = "notification-empty-action";
          settingsButton.textContent = "فتح إعدادات التذكيرات";
          settingsButton.addEventListener("click", openSettingsFromEmpty);
          empty.append(settingsButton);
        }
        list.append(empty);
      } else {
        visibleItems.forEach(item => {
          const card = document.createElement("article");
          card.className = `notification-history-item${item.read ? "" : " unread"}`;
          const icon = document.createElement("span");
          icon.className = "notification-history-icon";
          icon.innerHTML = bellSvg;
          const copy = document.createElement("div");
          copy.className = "notification-history-copy";
          const heading = document.createElement("div");
          heading.className = "notification-history-heading";
          const title = document.createElement("strong");
          title.textContent = item.title || t("إشعار من أنياس");
          const status = document.createElement("span");
          status.className = `notification-history-status${item.read ? " read" : " unread"}`;
          status.textContent = t(item.read ? "مقروء" : "جديد");
          heading.append(title, status);
          const body = document.createElement("p");
          body.textContent = item.body || "";
          const time = document.createElement("small");
          time.className = "notification-history-time";
          time.textContent = formatTime(item.timestamp);
          copy.append(heading);
          if (item.body) copy.append(body);
          copy.append(time);
          const remove = document.createElement("button");
          remove.type = "button";
          remove.className = "notification-item-delete";
          remove.textContent = t("حذف");
          remove.setAttribute("aria-label", `${t("حذف الإشعار")}: ${title.textContent}`);
          remove.addEventListener("click", () => { deleteItem(item.id); render(); });
          card.append(icon, copy, remove);
          list.append(card);
        });
      }
    };
    render();
    window.anyasNotificationInboxRefresh = () => render();
    window.addEventListener("anyas-notification-recorded", () => render());
    window.addEventListener("storage", event => { if (event.key === "anyas_notification_history") render(); });
    window.setInterval(() => { if (!document.hidden) render(); }, 30_000);
    bell?.addEventListener("click", () => { openPage("notifications"); render(); });
    back?.addEventListener("click", () => openPage("home"));
    filterAll?.addEventListener("click", () => { unreadOnly = false; render(); });
    filterUnread?.addEventListener("click", () => { unreadOnly = true; render(); });
    markAll?.addEventListener("click", () => render(true));
    clearAll?.addEventListener("click", () => {
      if (!readHistory().length) return;
      const okToClear = window.anyasConfirm
        ? window.anyasConfirm({ title: t("مسح سجل الإشعارات؟"), body: t("تُحذف كل الإشعارات المحفوظة على هذا الجهاز."), confirm: t("امسح السجل"), cancel: t("إلغاء"), danger: true })
        : Promise.resolve(false);
      okToClear.then(ok => { if (ok) { clearHistory(); render(); } });
    });
    manage?.addEventListener("click", openSettingsFromEmpty);
  }

  async function openMosqueDirectory(override) {
    const mosqueBack = byId("mosquesBackButton");
    if (mosqueBack && !byId("page-mosques")?.classList.contains("active")) {
      mosqueBack.dataset.returnTo = document.querySelector(".nav-item.active")?.dataset.page === "more" ? "more" : "home";
    }
    openPage("mosques");
    const list = byId("mosquesList");
    const en = document.documentElement.lang === "en";
    let savedCity = null;
    try { savedCity = JSON.parse(localStorage.getItem("anyas_manual_location") || "null"); } catch (error) { savedCity = null; }
    const hasSavedCity = savedCity?.latitude != null && savedCity?.longitude != null && Number.isFinite(Number(savedCity.latitude)) && Number.isFinite(Number(savedCity.longitude));
    const location = override || (hasSavedCity ? savedCity : currentCoordinates());
    const latitude = Number(location?.latitude);
    const longitude = Number(location?.longitude);
    const cityName = location?.city || "موقعك الحالي";
    // الإحداثيات الافتراضية للتطبيق (القاهرة) ليست موقع المستخدم: لا نعرض نتائج على أنها قريبة منه.
    const isDefaultCoords = !override && !hasSavedCity && Math.abs(latitude - 30.0444) < 1e-6 && Math.abs(longitude - 31.2357) < 1e-6;
    const label = byId("mosquesLocationLabel");
    const mapButton = byId("openMosquesMapButton");
    if (!list || location?.latitude == null || location?.longitude == null || !Number.isFinite(latitude) || !Number.isFinite(longitude) || isDefaultCoords) {
      if (list) list.textContent = en ? "Choose your city from Home, or tap \"Update my location\" to search near you." : "اختر مدينتك من الرئيسية، أو اضغط «تحديث موقعي» للبحث حول مكانك.";
      if (label) label.textContent = en ? "Location not set" : "لم يتحدد موقعك بعد";
      if (mapButton) mapButton.hidden = true;
      return;
    }
    if (mapButton) mapButton.hidden = false;
    if (label) label.textContent = override ? (en ? "Around your current location" : "حول موقعك الحالي") : (en ? `Near ${cityName}` : `قرب ${cityName}`);
    if (mapButton) mapButton.textContent = document.documentElement.lang === "en" ? "Open all mosques on the map" : "فتح كل المساجد على الخريطة";
    const mosqueMapUrl = `https://www.google.com/maps/search/${encodeURIComponent("مسجد")}/@${latitude},${longitude},15z`;
    if (mapButton) mapButton.onclick = () => window.open(mosqueMapUrl, "_blank");
    list.textContent = `جارٍ البحث عن مساجد قرب ${cityName}…`;

    const isMosque = place => {
      const tags = place.tags || {};
      const amenity = String(tags.amenity || "").toLowerCase();
      const building = String(tags.building || "").toLowerCase();
      const religion = String(tags.religion || "").toLowerCase().split(/[;,]/).map(value => value.trim()).filter(Boolean);
      const isMuslim = religion.length > 0 && religion.every(value => value === "muslim" || value === "islam");
      if (religion.length && !isMuslim) return false;
      return amenity === "mosque" || building === "mosque" || (amenity === "place_of_worship" && isMuslim);
    };
    const distanceMeters = (lat1, lon1, lat2, lon2) => {
      const radians = degrees => degrees * Math.PI / 180;
      const dLat = radians(lat2 - lat1), dLon = radians(lon2 - lon1);
      const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLon / 2) ** 2;
      const bounded = Math.min(1, Math.max(0, a));
      return 6371000 * 2 * Math.atan2(Math.sqrt(bounded), Math.sqrt(1 - bounded));
    };
    const fetchOverpass = async (query, timeoutMs = 12000) => {
      let lastError;
      for (const endpoint of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]) {
        try {
          const controller = new AbortController();
          const timer = window.setTimeout(() => controller.abort(), timeoutMs);
          let response;
          try { response = await fetch(endpoint, { method: "POST", body: query, signal: controller.signal }); }
          finally { window.clearTimeout(timer); }
          if (!response.ok) throw new Error(`Overpass HTTP ${response.status}`);
          return await response.json();
        } catch (error) {
          lastError = error;
        }
      }
      throw lastError || new Error("تعذر الاتصال بخدمة الخرائط");
    };
    try {
      let candidates = [];
      // مهلة كلية للبحث: لا تترك الشاشة تدور بلا نهاية حتى لو تعطّلت خدمة الخرائط.
      const searchDeadline = Date.now() + 12000;
      for (const radius of [5000, 15000, 30000]) {
        const remaining = searchDeadline - Date.now();
        if (remaining < 900) throw new Error("انتهت مهلة البحث عن المساجد");
        const query = `[out:json][timeout:25];(nwr[amenity=mosque](around:${radius},${latitude},${longitude});nwr[amenity=place_of_worship][religion=muslim](around:${radius},${latitude},${longitude});nwr[amenity=place_of_worship][religion=islam](around:${radius},${latitude},${longitude});nwr[building=mosque](around:${radius},${latitude},${longitude}););out center tags;`;
        const data = await fetchOverpass(query, remaining);
        candidates = (data.elements || []).filter(isMosque);
        if (candidates.length) break;
      }
      const seen = new Set();
      const places = candidates.map(place => {
        const lat = Number(place.lat ?? place.center?.lat);
        const lon = Number(place.lon ?? place.center?.lon);
        return { place, lat, lon, distance: distanceMeters(latitude, longitude, lat, lon) };
      }).filter(result => {
        if (!Number.isFinite(result.lat) || !Number.isFinite(result.lon)) return false;
        const key = result.place.id ? `${result.place.type || "place"}/${result.place.id}` : `${result.lat},${result.lon}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      }).sort((a, b) => a.distance - b.distance).slice(0, 12);
      list.replaceChildren();
      if (!places.length) { list.textContent = `لم نجد مسجدًا مسجّلًا قرب ${cityName}. جرّب الخريطة أو اختر المدينة مرة أخرى.`; return; }
      const favoriteKey = "anyas_favorite_mosque";
      const readFavorite = () => { try { return JSON.parse(localStorage.getItem(favoriteKey) || "null"); } catch (error) { return null; } };
      const writeFavorite = value => value ? localStorage.setItem(favoriteKey, JSON.stringify(value)) : localStorage.removeItem(favoriteKey);
      places.forEach(({ place, lat, lon, distance }) => {
        const tags = place.tags || {};
        const name = tags["name:ar"] || tags.name || "مسجد قريب";
        const phone = tags.phone || tags["contact:phone"] || "";
        const key = place.id ? `${place.type || "place"}/${place.id}` : `${lat},${lon}`;
        const item = document.createElement("div"); item.className = "mosque-result"; item.dataset.mosqueKey = key;
        const icon = document.createElement("span"); icon.className = "mosque-result-icon"; icon.textContent = "م";
        const info = document.createElement("span");
        const title = document.createElement("strong"); title.textContent = name;
        const details = document.createElement("small");
        const distanceText = distance < 1000 ? `${toArabic(Math.max(10, Math.round(distance / 10) * 10))} م` : `${toArabic((distance / 1000).toFixed(1))} كم`;
        const walkingMinutes = Math.max(1, Math.round(distance / 80));
        const walkingText = walkingMinutes < 60
          ? (document.documentElement.lang === "en" ? `${walkingMinutes} min walking` : `${toArabic(walkingMinutes)} دقيقة مشيًا`)
          : (document.documentElement.lang === "en" ? `${Math.floor(walkingMinutes / 60)}h ${walkingMinutes % 60}m walking` : `${toArabic(Math.floor(walkingMinutes / 60))} س و${toArabic(walkingMinutes % 60)} د مشيًا`);
        details.textContent = document.documentElement.lang === "en"
          ? `About ${distance < 1000 ? `${Math.max(10, Math.round(distance / 10) * 10)} m` : `${(distance / 1000).toFixed(1)} km`} · ${walkingText}`
          : `يبعد تقريبًا ${distanceText} · ${walkingText}`;
        item.dataset.distanceMeters = String(Math.round(distance));
        item.dataset.walkingMinutes = String(walkingMinutes);
        info.append(title, details);
        const actions = document.createElement("span"); actions.className = "mosque-result-actions";
        const directions = document.createElement("a"); directions.className = "mosque-result-link"; directions.target = "_blank"; directions.rel = "noopener"; directions.href = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=walking`; directions.textContent = document.documentElement.lang === "en" ? "Directions" : "الاتجاهات"; directions.setAttribute("aria-label", `${directions.textContent}: ${name}`);
        const favorite = document.createElement("button"); favorite.type = "button"; favorite.className = "mosque-favorite-button"; favorite.setAttribute("aria-label", name); favorite.setAttribute("aria-pressed", String(readFavorite()?.key === key));
        const renderFavorite = () => { const active = readFavorite()?.key === key; favorite.textContent = active ? "★" : "☆"; favorite.setAttribute("aria-pressed", String(active)); favorite.title = active ? (document.documentElement.lang === "en" ? "Remove favorite" : "إزالة من المفضلة") : (document.documentElement.lang === "en" ? "Save favorite" : "حفظ كمفضل"); };
        favorite.addEventListener("click", () => {
          const active = readFavorite()?.key === key;
          writeFavorite(active ? null : { key, name, lat, lon, phone });
          document.querySelectorAll(".mosque-favorite-button").forEach(button => { button.setAttribute("aria-pressed", "false"); if (button !== favorite) button.textContent = "☆"; });
          renderFavorite();
        });
        renderFavorite(); actions.append(directions, favorite);
        if (phone) { const call = document.createElement("a"); call.className = "mosque-result-link"; call.href = `tel:${phone}`; call.textContent = document.documentElement.lang === "en" ? "Call" : "اتصال"; call.setAttribute("aria-label", `${call.textContent}: ${name}`); actions.append(call); }
        item.append(icon, info, actions);
        list.appendChild(item);
      });
      const nearest = list.firstElementChild;
      if (nearest) {
        nearest.classList.add("is-nearest");
        const badge = document.createElement("em");
        badge.className = "mosque-nearest-badge";
        badge.textContent = document.documentElement.lang === "en" ? "Nearest" : "الأقرب";
        nearest.querySelector("strong")?.before(badge);
      }
    } catch (error) {
      list.replaceChildren();
      const failure = document.createElement("div");
      failure.className = "mosque-failure";
      const failureText = document.createElement("span");
      failureText.textContent = en ? "Could not reach the map service. This is not a \"no mosques\" result. Check your connection and try again, or use the map button." : "تعذر الاتصال بخدمة الخرائط الآن، فهذه ليست نتيجة «لا توجد مساجد». تأكد من الإنترنت ثم أعد المحاولة، أو استخدم زر الخريطة.";
      const retry = document.createElement("button");
      retry.type = "button"; retry.className = "mosque-retry-button"; retry.textContent = en ? "Try again" : "إعادة المحاولة";
      retry.addEventListener("click", () => openMosqueDirectory(override));
      failure.append(failureText, retry);
      list.appendChild(failure);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initGreeting(); initOfflineMode(); initCityPicker(); initPrayerSchedule(); initPrayerShare(); initNotificationsList();
    // صفحة المساجد تُفتح من أكثر من مكان؛ لا نترك نصّ «جارٍ البحث» ثابتًا إن لم يبدأ البحث.
    const mosquesPage = document.getElementById("page-mosques");
    if (mosquesPage && window.MutationObserver) {
      let mosqueSearchStarted = false;
      const startMosqueSearch = () => {
        if (mosqueSearchStarted || !mosquesPage.classList.contains("active")) return;
        mosqueSearchStarted = true;
        openMosqueDirectory();
      };
      new MutationObserver(startMosqueSearch).observe(mosquesPage, { attributes: true, attributeFilter: ["class"] });
      startMosqueSearch();
    }
    byId("refreshMosquesButton")?.addEventListener("click", () => {
      const list = byId("mosquesList");
      const en = document.documentElement.lang === "en";
      if (!navigator.geolocation) { if (list) list.textContent = en ? "This device cannot provide location. Choose your city from Home." : "هذا الجهاز لا يوفّر تحديد الموقع. اختر مدينتك من الرئيسية."; return; }
      if (list) list.textContent = en ? "Finding your location…" : "جارٍ تحديد موقعك…";
      navigator.geolocation.getCurrentPosition(
        position => openMosqueDirectory({ latitude: position.coords.latitude, longitude: position.coords.longitude, city: "موقعك الحالي" }),
        () => { if (list) list.textContent = en ? "Could not get your location. Allow location access or choose your city." : "تعذر تحديد موقعك. اسمح للتطبيق باستخدام الموقع أو اختر مدينتك."; },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 }
      );
    });
    byId("mosquesBackButton")?.addEventListener("click", () => openPage(byId("mosquesBackButton").dataset.returnTo || "home"));
    updateFridayPrayerLabel(); updatePrayerMoment(); setInterval(updatePrayerMoment, 5000);
  });
  window.updatePrayerMoment = updatePrayerMoment;
  window.openMosqueDirectory = openMosqueDirectory;
})();

/* ملء شريط مستوى الصوت بحسب القيمة */
(function () {
  function sync() { var r = document.getElementById("adhanVolume"); if (r) r.style.setProperty("--vol", ((Number(r.value) - Number(r.min || 0)) / (Number(r.max || 100) - Number(r.min || 0)) * 100) + "%"); }
  document.addEventListener("input", function (e) { if (e.target && e.target.id === "adhanVolume") sync(); });
  document.addEventListener("DOMContentLoaded", function () {
    sync();
    var o = document.getElementById("volumeValue");
    if (o && window.MutationObserver) new MutationObserver(sync).observe(o, { childList: true, characterData: true, subtree: true });
  });
})();

/* الأذان التلقائي على أندرويد: أعد مزامنة الجدولة عند تغيير التفعيل أو المؤذن */
document.addEventListener("change", function (e) {
  var t = e.target;
  if (!t || !(t.id === "autoAdhan" || t.name === "normalMuezzin" || t.name === "fajrMuezzin")) return;
  setTimeout(function () { if (typeof window.syncAndroidNotificationSettings === "function") window.syncAndroidNotificationSettings(); else if (typeof syncAndroidNotificationSettings === "function") syncAndroidNotificationSettings(); }, 50);
});
