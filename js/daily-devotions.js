(() => {
  "use strict";

  const catalog = window.dailyDevotionCatalog || { adhkar: [], sunnah: [], virtues: {} };
  const number = value => Number(value || 0).toLocaleString("ar-EG");

  function currentHijriKey(date = new Date()) {
    try {
      const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
        day: "numeric", month: "numeric", year: "numeric"
      }).formatToParts(date);
      const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
      return `${values.year}-${String(values.month).padStart(2, "0")}-${String(values.day).padStart(2, "0")}`;
    } catch (error) {
      const parts = new Intl.DateTimeFormat("en-u-ca-islamic-nu-latn", {
        day: "numeric", month: "numeric", year: "numeric"
      }).formatToParts(date);
      const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
      return `${values.year}-${String(values.month).padStart(2, "0")}-${String(values.day).padStart(2, "0")}`;
    }
  }

  window.getCurrentHijriDateKey = currentHijriKey;

  function hijriLabel() {
    try {
      return new Intl.DateTimeFormat("ar-EG-u-ca-islamic-umalqura", {
        day: "numeric", month: "long"
      }).format(new Date());
    } catch (error) {
      return new Intl.DateTimeFormat("ar-EG-u-ca-islamic", {
        day: "numeric", month: "long"
      }).format(new Date());
    }
  }

  const storageKey = `anyas_devotions_hijri_${currentHijriKey()}`;
  let state = { counts: {}, sunnah: {} };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (saved && typeof saved === "object") {
      state = { counts: saved.counts || {}, sunnah: saved.sunnah || {} };
    }
  } catch (error) {
    // يظل العداد قابلًا للاستخدام في المتصفح الذي لا يتيح التخزين المحلي.
  }

  function persist() {
    try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch (error) { /* التخزين اختياري */ }
  }

  function renderGoalList() {
    const list = document.getElementById("dhikrGoalList");
    if (!list) return;
    list.innerHTML = catalog.adhkar.map(item => {
      const count = Math.max(0, Number(state.counts[item.id]) || 0);
      const percent = Math.min(100, Math.round(count / item.goal * 100));
      return `<article class="dhikr-goal-card" data-goal-id="${item.id}">
        <div class="dhikr-goal-top"><div><h3>${item.label}</h3><span class="dhikr-goal-count">${number(count)} من ${number(item.goal)}</span></div>
          <button class="dhikr-goal-add" type="button" data-increment-dhikr="${item.id}" aria-label="زيادة عداد ${item.label}">+١</button></div>
        <div class="dhikr-goal-track" aria-hidden="true"><span style="width:${percent}%"></span></div>
      </article>`;
    }).join("");

    list.querySelectorAll("[data-increment-dhikr]").forEach(button => {
      button.addEventListener("click", () => {
        increment(button.dataset.incrementDhikr);
        if (navigator.vibrate && localStorage.getItem("anyas_vibration") === "true") navigator.vibrate(25);
      });
    });
  }

  function renderSunnah() {
    const list = document.getElementById("sunnahChecklist");
    if (!list) return;
    const RAK = { fajr: 2, dhuhrBefore: 4, dhuhrAfter: 2, maghribAfter: 2, ishaAfter: 2 };
    const rawatib = catalog.sunnah.filter(item => RAK[item.id]);
    const others = catalog.sunnah.filter(item => !RAK[item.id]);
    const rakDone = rawatib.reduce((n, item) => n + (state.sunnah[item.id] ? RAK[item.id] : 0), 0);
    const rakTotal = Object.values(RAK).reduce((a, b) => a + b, 0);
    const card = item => {
      const done = Boolean(state.sunnah[item.id]);
      return `<button class="sunnah-task${done ? " is-done" : ""}" type="button" data-sunnah-id="${item.id}" aria-pressed="${done}">
        <span class="sunnah-task-check" aria-hidden="true">${done ? "✓" : ""}</span>
        <span class="sunnah-task-copy"><strong>${item.label}</strong><small>${item.detail}</small></span>
      </button>`;
    };
    list.innerHTML = `<div class="sunnah-group-head"><strong>السنن الرواتب</strong><span>${number(rakDone)} من ${number(rakTotal)} ركعة</span></div>
      <div class="sunnah-group-bar" aria-hidden="true"><span style="width:${Math.round(rakDone / rakTotal * 100)}%"></span></div>
      ${rawatib.map(card).join("")}
      <div class="sunnah-group-head"><strong>نوافل أخرى</strong><span>الضحى والوتر والقيام</span></div>
      ${others.map(card).join("")}`;
    list.querySelectorAll("[data-sunnah-id]").forEach(button => {
      button.addEventListener("click", () => {
        const id = button.dataset.sunnahId;
        state.sunnah[id] = !state.sunnah[id];
        persist();
        renderSunnah();
        updateDailyOverview();
      });
    });
    const done = catalog.sunnah.filter(item => state.sunnah[item.id]).length;
    const progress = document.getElementById("sunnahProgressText");
    if (progress) progress.textContent = `${number(done)} / ${number(catalog.sunnah.length)}`;
  }

  const WIDGET_APPLIED_KEY = "anyas_tasbeeh_widget_applied";
  function localDateKey(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }
  function nativeBridge() {
    const b = window.AnyasAndroid;
    return b && typeof b.syncTasbeeh === "function" && typeof b.pendingTasbeehTaps === "function" ? b : null;
  }
  function widgetApplied() {
    try { return Number(localStorage.getItem(WIDGET_APPLIED_KEY)) || 0; } catch (error) { return 0; }
  }
  function dayStorageKey(hijriKey) { return `anyas_devotions_hijri_${hijriKey}`; }
  function readDay(key) {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "null");
      if (saved && typeof saved === "object") return { counts: saved.counts || {}, sunnah: saved.sunnah || {} };
    } catch (error) { /* ignore */ }
    return { counts: {}, sunnah: {} };
  }
  // Today's real count for a dhikr, even if this page was opened before midnight and still holds yesterday's state.
  function countToday(id) {
    const key = dayStorageKey(currentHijriKey());
    const day = key === storageKey ? state : readDay(key);
    return Math.max(0, Number(day.counts[id]) || 0);
  }
  // Android home-screen tasbeeh widget: send today's real count and which widget taps are already counted.
  function syncTasbeehWidget() {
    const b = nativeBridge();
    const sel = getSelectedDhikr();
    if (!b || !sel) return;
    try { b.syncTasbeeh(JSON.stringify({ d: localDateKey(), id: sel.id, label: sel.label, goal: sel.goal, count: countToday(sel.id), applied: widgetApplied() })); } catch (error) { /* widget is optional */ }
  }
  // Add widget taps (made while the app was closed) to the day and dhikr they belong to, once each.
  function pullTasbeehWidget() {
    const b = nativeBridge();
    if (!b || !window.anyasTasbeehQueue) return;
    try {
      const res = JSON.parse(b.pendingTasbeehTaps() || "{}");
      const out = window.anyasTasbeehQueue.applyQueue(res.items, widgetApplied(), {
        hijriKeyOf: d => { const p = d.split("-").map(Number); return currentHijriKey(new Date(p[0], p[1] - 1, p[2], 12)); },
        knownId: id => catalog.adhkar.some(item => item.id === id),
        add: (day, id, n) => {
          const key = dayStorageKey(day);
          if (key === storageKey) {
            state.counts[id] = Math.max(0, Number(state.counts[id]) || 0) + n;
            persist();
          } else {
            const other = readDay(key);
            other.counts[id] = Math.max(0, Number(other.counts[id]) || 0) + n;
            try { localStorage.setItem(key, JSON.stringify(other)); } catch (error) { /* storage optional */ }
          }
        }
      });
      if (out.applied > widgetApplied()) {
        try { localStorage.setItem(WIDGET_APPLIED_KEY, String(out.applied)); } catch (error) { /* storage optional */ }
      }
      if (out.counted > 0) {
        renderGoalList();
        renderTasksTasbeeh();
        updateDailyOverview();
        if (document.getElementById("page-tasbeeh")?.classList.contains("active")) renderTasbeeh();
      }
    } catch (error) { /* widget is optional */ }
    syncTasbeehWidget();
  }
  window.anyasTasbeehPull = pullTasbeehWidget;
  document.addEventListener("visibilitychange", () => { if (!document.hidden) pullTasbeehWidget(); });

  function increment(id) {
    state.counts[id] = Math.max(0, Number(state.counts[id]) || 0) + 1;
    persist();
    syncTasbeehWidget();
    renderGoalList();
    renderTasksTasbeeh();
    updateDailyOverview();
    if (document.getElementById("page-tasbeeh")?.classList.contains("active")) renderTasbeeh();
  }

  let selectedDhikr = "subhanallah";
  function getSelectedDhikr() {
    return catalog.adhkar.find(item => item.id === selectedDhikr) || catalog.adhkar[0];
  }

  function renderTasbeeh() {
    const selected = getSelectedDhikr();
    if (!selected) return;
    const count = Math.max(0, Number(state.counts[selected.id]) || 0);
    const label = document.getElementById("tasbeehSelectedDhikr");
    const counter = document.getElementById("tasbeehCounter");
    const goal = document.getElementById("tasbeehGoalLabel");
    const bar = document.getElementById("tasbeehProgressBar");
    if (label) label.textContent = selected.label;
    if (counter) counter.textContent = number(count);
    if (goal) goal.textContent = `من ${number(selected.goal)}`;
    if (bar) bar.style.width = `${Math.min(100, Math.round(count / selected.goal * 100))}%`;
    document.querySelectorAll(".tasbeeh-preset").forEach(button => {
      const active = button.dataset.dhikr === selected.id;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  function renderTasksTasbeeh() {
    const selected = getSelectedDhikr();
    if (!selected) return;
    const count = Math.max(0, Number(state.counts[selected.id]) || 0);
    const countElement = document.getElementById("tasksTasbeehCount");
    const goalElement = document.getElementById("tasksTasbeehGoal");
    const labelElement = document.getElementById("tasksTasbeehDhikr");
    const progressElement = document.getElementById("tasksTasbeehProgress");
    if (labelElement) labelElement.textContent = selected.label;
    if (countElement) countElement.textContent = number(count);
    if (goalElement) goalElement.textContent = `من ${number(selected.goal)}`;
    if (progressElement) progressElement.style.width = `${Math.min(100, Math.round(count / selected.goal * 100))}%`;
    if (typeof Event === "function") document.dispatchEvent(new Event("anyas:tasbeeh"));
  }

  window.anyasTasbeeh = {
    current() {
      const selected = getSelectedDhikr();
      if (!selected) return null;
      return { id: selected.id, label: selected.label, goal: selected.goal, count: Math.max(0, Number(state.counts[selected.id]) || 0) };
    },
    increment() { const selected = getSelectedDhikr(); if (selected) increment(selected.id); },
    cycle() {
      const list = catalog.adhkar;
      if (!list.length) return;
      const i = list.findIndex(item => item.id === getSelectedDhikr().id);
      selectedDhikr = list[(i + 1) % list.length].id;
      renderTasbeeh();
      renderTasksTasbeeh();
    }
  };

  function updateDailyOverview() {
    const prayerCount = document.querySelectorAll(".prayer-track-item.completed").length;
    const prayerTotal = document.querySelectorAll(".prayer-track-item").length || 5;
    const dhikrDone = catalog.adhkar.filter(item => (Number(state.counts[item.id]) || 0) >= item.goal).length;
    const sunnahDone = catalog.sunnah.filter(item => state.sunnah[item.id]).length;
    const total = prayerTotal + catalog.adhkar.length + catalog.sunnah.length;
    const done = prayerCount + dhikrDone + sunnahDone;
    const percent = total ? Math.round(done / total * 100) : 0;
    const score = document.getElementById("dailyOverviewScore");
    const progress = document.getElementById("dailyOverviewProgress");
    const message = document.getElementById("dailyOverviewMessage");
    const focus = document.getElementById("dailyOverviewFocus");
    if (score) score.textContent = `${number(percent)}٪`;
    if (progress) progress.style.width = `${percent}%`;
    const ring = document.getElementById("dailyOverviewRing");
    if (ring) ring.style.setProperty("--p", percent);
    if (message) message.textContent = percent === 100 ? "أحسنت، أتممت مهام يومك." : percent >= 60 ? "أحسنت، تبقّى القليل وأنت قريب." : "ابدأ بما تيسّر لك، والقليل الدائم خير.";
    if (focus) {
      const current = window.anyasDailyAdhkar?.getCurrentPeriod?.();
      focus.textContent = current ? `الآن: ${current.title}` : "وردك المناسب لوقتك سيظهر هنا";
    }
    const prayer = document.getElementById("dailyOverviewPrayerCount");
    const dhikr = document.getElementById("dailyOverviewDhikrCount");
    const sunnah = document.getElementById("dailyOverviewSunnahCount");
    if (prayer) prayer.textContent = `${number(prayerCount)}/${number(prayerTotal)}`;
    if (dhikr) dhikr.textContent = `${number(dhikrDone)}/${number(catalog.adhkar.length)}`;
    if (sunnah) sunnah.textContent = `${number(sunnahDone)}/${number(catalog.sunnah.length)}`;
    renderWeekReport();
    const nowPeriod = window.anyasDailyAdhkar?.getCurrentPeriod?.();
    const nowTitle = document.getElementById("tasksNowTitle");
    if (nowPeriod && nowTitle) {
      nowTitle.textContent = nowPeriod.title;
      const nowSub = document.getElementById("tasksNowSub"); if (nowSub) nowSub.textContent = nowPeriod.hint;
      const nowIcon = document.getElementById("tasksNowIcon"); if (nowIcon) nowIcon.textContent = nowPeriod.icon;
    }
  }

  document.getElementById("tasksNowRow")?.addEventListener("click", () => {
    document.getElementById("openDailyAdhkarButton")?.click();
  });

  const toAr = text => String(text).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  const DAY_NOUN = ["يوم", "يومان", "يومين", "أيام", "يومًا", "يوم"];

  function dayScore(date, isToday) {
    const key = currentHijriKey(date);
    let dev = { counts: {}, sunnah: {} };
    if (isToday) dev = state;
    else {
      try { dev = JSON.parse(localStorage.getItem(`anyas_devotions_hijri_${key}`) || "null") || dev; } catch (error) { /* لا بيانات */ }
    }
    let prayers = 0;
    try {
      const all = typeof getPrayerTrackingData === "function" ? getPrayerTrackingData() : {};
      const day = all[key] || {};
      prayers = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"].filter(p => day[p]).length;
    } catch (error) { /* لا بيانات */ }
    const dhikr = catalog.adhkar.filter(item => (Number((dev.counts || {})[item.id]) || 0) >= item.goal).length;
    const sunnah = catalog.sunnah.filter(item => (dev.sunnah || {})[item.id]).length;
    const total = 5 + catalog.adhkar.length + catalog.sunnah.length;
    return { prayers, pct: total ? Math.round((prayers + dhikr + sunnah) / total * 100) : 0, key };
  }

  function renderWeekReport() {
    const bars = document.getElementById("weekReportBars");
    if (!bars) return;
    const names = new Intl.DateTimeFormat("ar-EG", { weekday: "long" });
    const short = new Intl.DateTimeFormat("ar-EG", { weekday: "short" });
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(); date.setDate(date.getDate() - i);
      days.push({ date, ...dayScore(date, i === 0) });
    }
    bars.innerHTML = days.map((d, i) => `<div class="week-bar${i === 6 ? " is-today" : ""}"><span class="week-bar-pct">${toAr(d.pct)}٪</span><span class="week-bar-fill"><i style="height:${Math.max(d.pct, 3)}%"></i></span><span class="week-bar-day">${short.format(d.date)}</span></div>`).join("");
    const avg = Math.round(days.reduce((s, d) => s + d.pct, 0) / days.length);
    const full = days.filter(d => d.prayers === 5).length;
    const best = days.reduce((b, d) => (d.pct > b.pct ? d : b), days[0]);
    const streak = typeof computePrayerStreaks === "function" ? computePrayerStreaks().current : 0;
    const chip = document.getElementById("weekReportStreak");
    if (chip) chip.textContent = streak > 0 ? `سلسلة: ${toAr(window.arCount ? window.arCount(streak, DAY_NOUN) : streak)}` : "ابدأ سلسلتك اليوم";
    const summary = document.getElementById("weekReportSummary");
    if (summary) summary.textContent = best.pct > 0
      ? `متوسط الأسبوع ${toAr(avg)}٪. أفضل يوم: ${names.format(best.date)} (${toAr(best.pct)}٪). أكملت الصلوات الخمس في ${toAr(window.arCount ? window.arCount(full, DAY_NOUN, true) : full)} من ٧.`
      : "لا يوجد تسجيل بعد هذا الأسبوع. ابدأ بتسجيل صلاة اليوم.";
  }

  window.updateDailyOverview = updateDailyOverview;

  function setupFridayTasks() {
    const buttons = [...document.querySelectorAll("[data-friday-task]")];
    if (!buttons.length) return;
    const today = new Date();
    const fridayState = window.anyasFriday?.getFridayState(today);
    const fridayDate = fridayState?.fridayDate || new Date(today.getFullYear(), today.getMonth(), today.getDate() + ((5 - today.getDay() + 7) % 7));
    const key = `anyas_friday_tasks_${fridayDate.getFullYear()}-${fridayDate.getMonth() + 1}-${fridayDate.getDate()}`;
    const legacyThursdayKey = `anyas_friday_tasks_${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
    let completed = {};
    try {
      const stored = localStorage.getItem(key) || (today.getDay() === 4 ? localStorage.getItem(legacyThursdayKey) : null) || "{}";
      completed = JSON.parse(stored) || {};
      if (today.getDay() === 4 && !localStorage.getItem(key) && stored !== "{}") localStorage.setItem(key, stored);
    } catch (error) { completed = {}; }

    const render = () => {
      const done = buttons.filter(button => completed[button.dataset.fridayTask] === true).length;
      buttons.forEach(button => {
        const active = completed[button.dataset.fridayTask] === true;
        button.classList.toggle("is-complete", active);
        button.setAttribute("aria-pressed", String(active));
        const check = button.querySelector(".friday-task-check");
        if (check) check.textContent = active ? "✓" : "○";
      });
      const progress = document.getElementById("fridayTasksProgress");
      const status = document.getElementById("fridayTasksStatus");
      if (progress) progress.textContent = `${number(done)} / ${number(buttons.length)}`;
      const currentFridayState = window.anyasFriday?.getFridayState(new Date());
      if (status) status.textContent = currentFridayState?.isThursdayEvening ? "بدأ وقت الجمعة · تقبل الله طاعتكم" : currentFridayState?.isFriday ? "مهام الجمعة اليوم · تقبل الله" : "تظهر مهام الجمعة من مغرب الخميس إلى نهاية يوم الجمعة";
    };

    buttons.forEach(button => {
      button.addEventListener("click", () => {
        const id = button.dataset.fridayTask;
        completed[id] = completed[id] !== true;
        try { localStorage.setItem(key, JSON.stringify(completed)); } catch (error) { /* التخزين اختياري */ }
        render();
      });
    });
    render();
  }

  document.addEventListener("DOMContentLoaded", () => {
    const date = document.getElementById("devotionHijriDate");
    if (date) date.textContent = hijriLabel();
    renderGoalList();
    renderSunnah();
    renderTasbeeh();
    renderTasksTasbeeh();
    updateDailyOverview();
    setupFridayTasks();
    pullTasbeehWidget();

    const incrementButton = document.getElementById("tasbeehIncrement");
    incrementButton?.addEventListener("click", () => {
      const selected = getSelectedDhikr();
      if (selected) increment(selected.id);
    });

    document.querySelectorAll(".tasbeeh-preset").forEach(button => {
      button.addEventListener("click", () => {
        selectedDhikr = button.dataset.dhikr;
        syncTasbeehWidget();
        renderTasbeeh();
        renderTasksTasbeeh();
      });
    });

    document.getElementById("tasksTasbeehIncrement")?.addEventListener("click", () => {
      const selected = getSelectedDhikr();
      if (selected) increment(selected.id);
    });

    document.getElementById("tasbeehReset")?.addEventListener("click", () => {
      const selected = getSelectedDhikr();
      if (!selected) return;
      state.counts[selected.id] = 0;
      persist();
      renderGoalList();
      renderTasbeeh();
      renderTasksTasbeeh();
      updateDailyOverview();
    });

    document.querySelectorAll("[data-back-more]").forEach(button => {
      button.addEventListener("click", () => {
        if (typeof window.goToPage === "function") window.goToPage("more");
      });
    });

    document.getElementById("openTasbeehFromTasks")?.addEventListener("click", () => {
      if (typeof window.goToPage === "function") window.goToPage("tasbeeh");
    });

    document.querySelectorAll("[data-back-tasks]").forEach(button => {
      button.addEventListener("click", () => {
        if (typeof window.goToPage === "function") window.goToPage("tasks");
      });
    });
  });
})();
