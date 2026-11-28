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
      if (window.getTimeFormat?.() === "24") return `${String(hour).padStart(2, "0")}:${match[2]}`;
      return `${String(hour % 12 || 12).padStart(2, "0")}:${match[2]} ${hour >= 12 ? "م" : "ص"}`;
    };
    button.addEventListener("click", async () => {
      const english = document.documentElement.lang === "en";
      const timings = window.todayTimings || {};
      const city = byId("prayerHeroCity")?.textContent || (english ? "My city" : "مدينتي");
      const names = english ? { Fajr: "Fajr", Sunrise: "Sunrise", Dhuhr: "Dhuhr", Asr: "Asr", Maghrib: "Maghrib", Isha: "Isha" } : { Fajr: "الفجر", Sunrise: "الشروق", Dhuhr: "الظهر", Asr: "العصر", Maghrib: "المغرب", Isha: "العشاء" };
      const lines = Object.keys(names).map(key => `${names[key]}: ${format(timings[key])}`);
      const text = english ? `Prayer times for ${city}\n${lines.join("\n")}\n\nShared from Anias` : `مواقيت الصلاة في ${city}\n${lines.join("\n")}\n\nمشاركة من تطبيق أنياس`;
      try {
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
        const detail = [location.admin1, location.country].filter(Boolean).join("، ");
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
    // الأسماء التي تبدأ بما كُتب أولًا، ثم التي تحتويه.
    const rankLocal = query => {
      const needle = normalize(query);
      const pool = [...readRecent(), ...commonCities];
      const starts = [], contains = [];
      pool.forEach(city => {
        const name = normalize(city.city);
        if (name.startsWith(needle) || normalize(city.country).startsWith(needle)) starts.push(city);
        else if (normalize(`${city.city} ${city.country}`).includes(needle)) contains.push(city);
      });
      return [...starts, ...contains].filter((c, i, arr) => arr.findIndex(o => sameSpot(o, c)) === i);
    };
    const renderLocalCities = (query = "") => {
      const needle = normalize(query);
      const recent = readRecent();
      const common = commonCities.filter(city => !recent.some(item => sameSpot(item, city)));
      if (recentSection) recentSection.hidden = !!needle || recent.length === 0;
      if (commonSection) commonSection.hidden = !!needle;
      renderButtons(recentResults, recent);
      renderButtons(commonResults, common.slice(0, 12));
      return recent.length + common.length;
    };
    // بحث فوري أثناء الكتابة: المدن المحلية فورًا، ثم نتائج Open-Meteo (من ٣ أحرف) بعد توقف قصير عن الكتابة.
    let searchTimer = null, searchController = null, searchToken = 0;
    const runSearch = async query => {
      const token = ++searchToken;
      if (searchController) searchController.abort();
      const local = rankLocal(query);
      renderButtons(results, local, query);
      renderLocalCities(query);
      const needle = normalize(query);
      if (needle.length < 3) { setStatus(local.length ? "" : "اكتب ٣ أحرف أو أكثر للبحث في كل المدن."); return; }
      if (!navigator.onLine) { setStatus(local.length ? "دون اتصال: نتائج المدن الشائعة فقط." : "لا توجد مدينة محفوظة بهذا الاسم دون اتصال."); return; }
      setStatus("جارٍ البحث…");
      searchController = new AbortController();
      const timer = setTimeout(() => searchController.abort(), 7000);
      try {
        const language = document.documentElement.lang === "en" ? "en" : "ar";
        const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=15&language=${language}&format=json`, { signal: searchController.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (token !== searchToken) return;
        const online = (data.results || []).map(item => ({ city: item.name, admin1: item.admin1 || "", country: item.country || "", latitude: item.latitude, longitude: item.longitude, timezone: item.timezone }));
        online.sort((x, y) => Number(normalize(y.city).startsWith(needle)) - Number(normalize(x.city).startsWith(needle)));
        const merged = [...local];
        online.forEach(place => { if (!merged.some(item => sameSpot(item, place))) merged.push(place); });
        renderButtons(results, merged, query);
        setStatus(merged.length ? "" : "لم نجد المدينة. جرّب كتابة اسمها بشكل مختلف.");
      } catch (error) {
        if (token !== searchToken) return;
        setStatus(local.length ? "تعذر البحث على الإنترنت الآن. هذه المدن الشائعة المطابقة." : "تعذر البحث الآن. جرّب مرة أخرى أو استخدم مدينة شائعة.");
      } finally { clearTimeout(timer); }
    };
    const onType = () => {
      const q = input.value.trim();
      if (clearButton) clearButton.hidden = !q;
      clearTimeout(searchTimer);
      if (!q) { searchToken++; if (searchController) searchController.abort(); results.replaceChildren(); setStatus(""); renderLocalCities(); return; }
      runSearch(q);
    };
    open.addEventListener("click", () => openPage("city-picker"));
    back?.addEventListener("click", () => openPage("home"));
    renderLocalCities();
    input.addEventListener("input", () => { clearTimeout(searchTimer); const q = input.value.trim(); if (clearButton) clearButton.hidden = !q; if (!q) { onType(); return; } searchTimer = setTimeout(onType, 280); });
    input.addEventListener("keydown", event => { if (event.key === "Enter") { event.preventDefault(); clearTimeout(searchTimer); onType(); } });
    clearButton?.addEventListener("click", () => { input.value = ""; onType(); input.focus(); });
    current?.addEventListener("click", () => {
      try { localStorage.setItem("anyas_location_start_choice", "current"); } catch (error) { /* optional */ }
      localStorage.removeItem("anyas_manual_location");
      results.textContent = "جارٍ تحديد موقعك…";
      window.detectLocationAndLoadTimes?.();
      openPage("home");
    });
    search.addEventListener("click", () => { clearTimeout(searchTimer); onType(); });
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
    let latestScheduleRequest = 0;
    async function loadSchedule(view) {
      const requestId = ++latestScheduleRequest;
      const location = currentCoordinates();
      const latitude = Number(location?.latitude);
      const longitude = Number(location?.longitude);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) { list.textContent = "حدّد مدينتك أولًا."; return; }
      list.innerHTML = '<div class="schedule-loading">جارٍ تحميل المواقيت…</div>';
      const date = new Date();
      if (view === "tomorrow") date.setDate(date.getDate() + 1);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const hijriMonth = view === "month" ? window.getDisplayedHijriParts?.(date) : null;
      const method = window.getCalculationMethod?.() || 5;
      const school = window.getAsrMadhab?.() === "hanafi" ? 1 : 0;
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
        const label = byId("scheduleLocationLabel");
        if (label) label.textContent = `${location.city || "مدينتك"} · مواقيت الصلاة`;
      } catch (error) {
        if (requestId === latestScheduleRequest) list.textContent = "تعذر تحميل الجدول. تأكد من الاتصال بالإنترنت.";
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
      if (window.getTimeFormat?.() === "24") return `${String(hour).padStart(2, "0")}:${match[2]}`;
      const hour12 = hour % 12 || 12;
      const period = hour >= 12 ? "م" : "ص";
      return `${String(hour12).padStart(2, "0")}:${match[2]} ${period}`;
    }
    function renderDay(data, date) {
      const timings = data.timings || {};
      const hijri = hijriDateFor(date, data.date?.hijri);
      const heading = document.createElement("div");
      heading.className = "schedule-day-title";
      const primaryDate = document.createElement("strong");
      primaryDate.textContent = `${toArabic(hijri.day)} ${hijri.monthName} ${toArabic(hijri.year)} هـ`;
      const secondaryDate = document.createElement("span");
      secondaryDate.textContent = date.toLocaleDateString("ar-EG", { weekday: "long", day: "numeric", month: "long" });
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
      title.textContent = `${monthName} ${toArabic(monthYear)} هـ`;
      const hint = document.createElement("span");
      hint.textContent = "التاريخ الميلادي للتوضيح";
      note.append(title, hint);
      list.appendChild(note);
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
        gregorianDate.textContent = `${weekday ? `${weekday} · ` : ""}${dayDate.toLocaleDateString("ar-EG", { day: "numeric", month: "short" })}`;
        dateCopy.append(monthLabel, gregorianDate);
        dateHeader.append(dateNumber, dateCopy);
        const times = document.createElement("div");
        times.className = "schedule-month-times";
        times.setAttribute("aria-label", "مواقيت الصلوات");
        prayerKeys.forEach(key => {
          const timeCell = document.createElement("div");
          timeCell.className = "schedule-month-time";
          const prayerName = document.createElement("span");
          prayerName.textContent = prayerLabel(key, dayDate);
          const time = document.createElement("strong");
          time.textContent = formatScheduleTime(day.timings?.[key]);
          timeCell.append(prayerName, time);
          times.appendChild(timeCell);
        });
        row.append(dateHeader, times);
        list.appendChild(row);
      });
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
      if (window.confirm(t("هل تريد مسح سجل الإشعارات بالكامل؟"))) { clearHistory(); render(); }
    });
    manage?.addEventListener("click", openSettingsFromEmpty);
  }

  async function openMosqueDirectory() {
    openPage("mosques");
    const list = byId("mosquesList");
    const location = currentCoordinates();
    const latitude = Number(location?.latitude);
    const longitude = Number(location?.longitude);
    const cityName = location?.city || "موقعك الحالي";
    if (!list || location?.latitude == null || location?.longitude == null || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      if (list) list.textContent = "حدّد مدينتك أولًا لعرض المساجد القريبة.";
      return;
    }
    const mapButton = byId("openMosquesMapButton");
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
    const fetchOverpass = async query => {
      let lastError;
      for (const endpoint of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]) {
        try {
          const response = await fetch(endpoint, { method: "POST", body: query });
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
      for (const radius of [5000, 15000, 30000]) {
        const query = `[out:json][timeout:25];(nwr[amenity=mosque](around:${radius},${latitude},${longitude});nwr[amenity=place_of_worship][religion=muslim](around:${radius},${latitude},${longitude});nwr[amenity=place_of_worship][religion=islam](around:${radius},${latitude},${longitude});nwr[building=mosque](around:${radius},${latitude},${longitude}););out center tags;`;
        const data = await fetchOverpass(query);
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
    } catch (error) {
      list.textContent = `تعذر تحميل مساجد قرب ${cityName} الآن. استخدم زر الخريطة للبحث المباشر.`;
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initGreeting(); initOfflineMode(); initCityPicker(); initPrayerSchedule(); initPrayerShare(); initNotificationsList();
    byId("mosquesBackButton")?.addEventListener("click", () => openPage("home"));
    updateFridayPrayerLabel(); updatePrayerMoment(); setInterval(updatePrayerMoment, 5000);
  });
  window.updatePrayerMoment = updatePrayerMoment;
  window.openMosqueDirectory = openMosqueDirectory;
})();
