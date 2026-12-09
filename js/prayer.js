// =====================================================
// مَآبُ الأوَّاب
// مواقيت الصلاة والموقع والعد التنازلي
// =====================================================

const FALLBACK_LATITUDE = 30.0444;
const FALLBACK_LONGITUDE = 31.2357;


function emitLocationUpdated(latitude, longitude, fallback = false) {
  window.dispatchEvent(new CustomEvent("anyas:location-updated", { detail: { latitude, longitude, fallback } }));
}

const PRAYER_DEFINITIONS = [
  {
    key: "Fajr",
    name: "الفجر"
  },
  {
    key: "Dhuhr",
    name: "الظهر"
  },
  {
    key: "Asr",
    name: "العصر"
  },
  {
    key: "Maghrib",
    name: "المغرب"
  },
  {
    key: "Isha",
    name: "العشاء"
  }
];



// =====================================================
// المنطقة الزمنية للمدينة المختارة يدويًا
// =====================================================

function getActiveTimeZone() {
  try {
    const saved = JSON.parse(localStorage.getItem("anyas_manual_location") || "null");
    const zone = saved && saved.timezone;
    if (zone) {
      new Intl.DateTimeFormat("en", { timeZone: zone });
      return zone;
    }
  } catch (error) { /* invalid or missing zone: fall back to the device zone */ }
  return null;
}

function zonedParts(date, zone) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
  }).formatToParts(date);
  const out = {};
  parts.forEach(part => { out[part.type] = part.value; });
  return { year: +out.year, month: +out.month, day: +out.day, hour: +out.hour, minute: +out.minute, second: +out.second };
}

// Converts a wall-clock time in an IANA zone to an absolute Date.
function zonedTimeToDate(year, month, day, hour, minute, zone) {
  const target = Date.UTC(year, month - 1, day, hour, minute);
  let guess = target;
  for (let i = 0; i < 3; i++) {
    const p = zonedParts(new Date(guess), zone);
    guess += target - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  }
  return new Date(guess);
}

// Calendar day (in the active zone, or the device zone) as { year, month, day }.
function getPrayerDay(dayOffset = 0) {
  const zone = getActiveTimeZone();
  const base = zone ? zonedParts(new Date(), zone) : (() => { const n = new Date(); return { year: n.getFullYear(), month: n.getMonth() + 1, day: n.getDate() }; })();
  const shifted = new Date(Date.UTC(base.year, base.month - 1, base.day + dayOffset));
  return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth() + 1, day: shifted.getUTCDate() };
}

// Adhan methods supported locally. Keys are the Aladhan method ids used for the online request.
const ADHAN_METHOD_FACTORIES = {
  1: "Karachi", 2: "NorthAmerica", 3: "MuslimWorldLeague", 4: "UmmAlQura", 5: "Egyptian",
  7: "Tehran", 9: "Kuwait", 10: "Qatar", 11: "Singapore", 13: "Turkey", 15: "MoonsightingCommittee", 16: "Dubai"
};

// =====================================================
// تحديد طريقة حساب مواقيت الصلاة
// =====================================================

function getCalculationMethod() {

  const saved =
    localStorage.getItem(
      "anyas_calculation_method"
    );

  /*
   * إذا لم يوجد إعداد محفوظ:
   * نستخدم طريقة الهيئة المصرية
   */

  if (
    saved === null ||
    saved === ""
  ) {

    return 5;

  }

  const method =
    parseInt(
      saved,
      10
    );

  return Number.isNaN(method)
    ? 5
    : method;

}


// =====================================================
function getAsrMadhab() {
  return localStorage.getItem("anyas_asr_madhab") === "hanafi" ? "hanafi" : "shafi";
}

// تحديد الموقع وتحميل المواقيت
// =====================================================

function detectLocationAndLoadTimes(options = {}) {

  const allowPrompt = options.allowPrompt !== false;

  try {
    const saved = JSON.parse(localStorage.getItem("anyas_manual_location") || "null");
    if (saved && Number.isFinite(Number(saved.latitude)) && Number.isFinite(Number(saved.longitude))) {
      window.lastKnownLocation = saved;
      window.currentLatitude = Number(saved.latitude);
      window.currentLongitude = Number(saved.longitude);
      const heroCity = document.getElementById("prayerHeroCity");
      if (heroCity && saved.city) heroCity.textContent = saved.city;
      loadPrayerTimes(window.currentLatitude, window.currentLongitude);
      emitLocationUpdated(window.currentLatitude, window.currentLongitude, false);
      return;
    }
  } catch (error) {
    console.warn("تعذر قراءة المدينة المحفوظة:", error);
  }

  if (!navigator.geolocation || !allowPrompt) {

    window.lastKnownLocation = {
      latitude: FALLBACK_LATITUDE,
      longitude: FALLBACK_LONGITUDE
    };

    window.currentLatitude =
      FALLBACK_LATITUDE;

    window.currentLongitude =
      FALLBACK_LONGITUDE;

    loadPrayerTimes(
      FALLBACK_LATITUDE,
      FALLBACK_LONGITUDE
    );

    fetchCityName(
      FALLBACK_LATITUDE,
      FALLBACK_LONGITUDE
    ).finally(() => emitLocationUpdated(FALLBACK_LATITUDE, FALLBACK_LONGITUDE, true));

    return;
  }


  navigator.geolocation.getCurrentPosition(

    position => {

      const latitude =
        position.coords.latitude;

      const longitude =
        position.coords.longitude;


      window.lastKnownLocation = {
        latitude,
        longitude
      };


      /*
       * متغيرات عامة حتى تستخدمها
       * خاصية أقرب مسجد
       */

      window.currentLatitude =
        latitude;

      window.currentLongitude =
        longitude;


      loadPrayerTimes(
        latitude,
        longitude
      );

      fetchCityName(
        latitude,
        longitude
      ).finally(() => emitLocationUpdated(latitude, longitude));

    },


    error => {

      console.warn(
        "تعذر تحديد الموقع:",
        error
      );


      window.lastKnownLocation = {
        latitude: FALLBACK_LATITUDE,
        longitude: FALLBACK_LONGITUDE
      };


      window.currentLatitude =
        FALLBACK_LATITUDE;

      window.currentLongitude =
        FALLBACK_LONGITUDE;


      loadPrayerTimes(
        FALLBACK_LATITUDE,
        FALLBACK_LONGITUDE
      );

      fetchCityName(
      FALLBACK_LATITUDE,
      FALLBACK_LONGITUDE
    ).finally(() => emitLocationUpdated(FALLBACK_LATITUDE, FALLBACK_LONGITUDE, true));

    },


    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 300000
    }

  );

}


// =====================================================
// اسم المدينة
// =====================================================

async function fetchCityName(
  latitude,
  longitude
) {

  const heroCity =
    document.getElementById(
      "prayerHeroCity"
    );

  if (!heroCity) {
    return;
  }
  const savedCity = localStorage.getItem("anyas_city_name");
  if (savedCity) heroCity.textContent = savedCity;

  try {

    const url =
      `https://nominatim.openstreetmap.org/reverse` +
      `?format=json` +
      `&lat=${latitude}` +
      `&lon=${longitude}` +
      `&accept-language=${document.documentElement.lang === "en" ? "en" : "ar"}`;


    const response =
      await (window.anyasFetch ? window.anyasFetch(url, {}, { timeoutMs: 8000, retries: 1 }) : fetch(url));


    if (!response.ok) {

      throw new Error(
        "فشل في جلب اسم المدينة"
      );

    }


    const data =
      await response.json();


    const address =
      data.address || {};


    const city =
      address.city ||
      address.town ||
      address.village ||
      address.county ||
      address.state ||
      "موقعك الحالي";


    heroCity.textContent = city;
    localStorage.setItem("anyas_city_name", city);


  } catch (error) {

    console.error(
      "خطأ في تحديد اسم المدينة:",
      error
    );


    // أبقِ اسم المدينة الافتراضي داخل بطاقة الصلاة إذا تعذر الترميز الجغرافي.

  }

}


// =====================================================
// تحميل مواقيت الصلاة
// =====================================================

async function loadPrayerTimes(latitude, longitude) {
  const now = new Date();
  const zone = getActiveTimeZone();
  const today = getPrayerDay();
  const day = String(today.day).padStart(2, "0");
  const month = String(today.month).padStart(2, "0");
  const year = today.year;
  const dateKey = `${year}-${month}-${day}`;
  window.anyasPrayerDateKey = `${dateKey}|${zone || "device"}`;
  const method = getCalculationMethod();
  const madhab = getAsrMadhab();
  const school = madhab === "hanafi" ? 1 : 0;
  const cacheKey = `anyas_prayer_cache_${dateKey}_${Number(latitude).toFixed(3)}_${Number(longitude).toFixed(3)}_${method}_${madhab}_${zone || "device"}`;
  const cacheMetaKey = `${cacheKey}_meta`;
  const statusElement = document.getElementById("prayerDataStatus");
  const setDataStatus = (source, timestamp = Date.now()) => {
    if (!statusElement) return;
    const language = document.documentElement.lang === "en";
    const time = !language && typeof window.anyasStampArabic === "function"
      ? window.anyasStampArabic(new Date(timestamp))
      : new Intl.DateTimeFormat(language ? "en" : "ar-EG", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" }).format(new Date(timestamp));
    statusElement.textContent = source === "online"
      ? (language ? `Updated online at ${time}.` : `محدّثة من الإنترنت — آخر تحديث ${time}`)
      : source === "cache"
        ? (language ? `Showing saved times — last update ${time}.` : `مواقيت محفوظة على الجهاز — آخر تحديث ${time}`)
        : (language ? "Calculated locally; no internet connection needed." : "مواقيت محسوبة محليًا — لا تحتاج اتصالًا بالإنترنت");
  };

  const applyTimings = rawTimings => {
    window.originalPrayerTimings = { ...rawTimings };
    const timings = applyPrayerOffsetsToTimings(rawTimings);
    window.todayTimings = timings;
    setPrayerTime("fajrTime", timings.Fajr);
    setPrayerTime("sunriseTime", timings.Sunrise);
    setPrayerTime("dhuhrTime", timings.Dhuhr);
    setPrayerTime("asrTime", timings.Asr);
    setPrayerTime("maghribTime", timings.Maghrib);
    setPrayerTime("ishaTime", timings.Isha);
    updateNextPrayer(timings);
    updatePrayerStates(timings);
    updatePrayerProgress(timings);
    if (typeof syncAndroidNotificationSettings === "function") syncAndroidNotificationSettings();
  };

  const calculateLocally = () => {
    if (!window.adhan) throw new Error("مكتبة حساب الصلاة المحلية غير متاحة");
    const coordinates = new window.adhan.Coordinates(Number(latitude), Number(longitude));
    const factory = ADHAN_METHOD_FACTORIES[method] || "Egyptian";
    const parameters = (window.adhan.CalculationMethod[factory] || window.adhan.CalculationMethod.Egyptian)();
    parameters.madhab = madhab === "hanafi" ? window.adhan.Madhab.Hanafi : window.adhan.Madhab.Shafi;
    const prayerTimes = new window.adhan.PrayerTimes(coordinates, zone ? new Date(today.year, today.month - 1, today.day, 12) : now, parameters);
    const zoneOption = zone ? { timeZone: zone } : {};
    // منطقة المدينة إن اختيرت مدينة يدويًا، وإلا ساعة الهاتف صراحةً (لا Intl بتوقيت UTC).
    const format = value => zone
      ? value.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: zone })
      : (typeof window.anyasClock24 === "function"
        ? window.anyasClock24(value)
        : value.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }));
    return {
      Fajr: format(prayerTimes.fajr),
      Sunrise: format(prayerTimes.sunrise),
      Dhuhr: format(prayerTimes.dhuhr),
      Asr: format(prayerTimes.asr),
      Maghrib: format(prayerTimes.maghrib),
      Isha: format(prayerTimes.isha)
    };
  };

  let rawTimings = null;
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) rawTimings = JSON.parse(cached);
  } catch (_) { }
  if (rawTimings) {
    try { setDataStatus("cache", JSON.parse(localStorage.getItem(cacheMetaKey) || "{}").fetchedAt || Date.now()); } catch (_) { setDataStatus("cache"); }
  } else {
    rawTimings = calculateLocally();
    setDataStatus("local");
  }
  applyTimings(rawTimings);

  // Refresh the local cache when connected; fully optional for the core screen.
  try {
    const url = `https://api.aladhan.com/v1/timings/${day}-${month}-${year}?latitude=${latitude}&longitude=${longitude}&method=${method}&school=${school}`;
    const response = await (window.anyasFetch ? window.anyasFetch(url, {}, { timeoutMs: 9000, retries: 1 }) : fetch(url));
    if (!response.ok) throw new Error(`Aladhan HTTP ${response.status}`);
    const data = await response.json();
    if (!data?.data?.timings) throw new Error("بيانات المواقيت غير متاحة");
    rawTimings = data.data.timings;
    const learnedZone = data.data.meta && data.data.meta.timezone;
    if (learnedZone && rememberManualLocationZone(learnedZone)) {
      // The chosen city had no saved zone: store it and redraw in the city's own time.
      loadPrayerTimes(latitude, longitude);
      return;
    }
    try {
      localStorage.setItem(cacheKey, JSON.stringify(rawTimings));
      localStorage.setItem(cacheMetaKey, JSON.stringify({ fetchedAt: Date.now(), source: "online" }));
    } catch (_) { }
    setDataStatus("online");
    applyTimings(rawTimings);
  } catch (error) {
    console.info("استخدام حساب مواقيت الصلاة المحلي:", error.message);
  }
}

// Saves the IANA zone on a manually chosen city (only if it has none yet). Returns true if saved.
function rememberManualLocationZone(zone) {
  try {
    const saved = JSON.parse(localStorage.getItem("anyas_manual_location") || "null");
    if (!saved || saved.timezone) return false;
    new Intl.DateTimeFormat("en", { timeZone: zone });
    saved.timezone = zone;
    localStorage.setItem("anyas_manual_location", JSON.stringify(saved));
    return true;
  } catch (error) { return false; }
}

// =====================================================
// الحصول على تعديلات المواقيت
// =====================================================

function getPrayerOffsets() {

  try {

    const saved =
      localStorage.getItem(
        "anyas_prayer_offsets"
      );


    if (!saved) {
      return {};
    }


    const offsets =
      JSON.parse(saved);


    return offsets || {};


  } catch (error) {

    return {};

  }

}


// =====================================================
// تطبيق التعديلات على مواقيت API
// =====================================================

function applyPrayerOffsetsToTimings(
  timings
) {

  if (!timings) {
    return timings;
  }


  const offsets =
    getPrayerOffsets();


  const result = {
    ...timings
  };


  const prayerKeys = [
    "Fajr",
    "Dhuhr",
    "Asr",
    "Maghrib",
    "Isha"
  ];


  prayerKeys.forEach(
    prayer => {

      const offset =
        parseInt(
          offsets[prayer] || 0,
          10
        );


      if (
        Number.isNaN(offset) ||
        !offset
      ) {
        return;
      }


      result[prayer] =
        addMinutesToRawTime(
          timings[prayer],
          offset
        );

    }
  );


  /*
   * يمكن تعديل الشروق أيضًا
   * إذا أضيف له إعداد مستقبلًا.
   */

  if (
    offsets.Sunrise !== undefined
  ) {

    const offset =
      parseInt(
        offsets.Sunrise || 0,
        10
      );


    if (
      !Number.isNaN(offset) &&
      offset
    ) {

      result.Sunrise =
        addMinutesToRawTime(
          timings.Sunrise,
          offset
        );

    }

  }


  return result;

}


// =====================================================
// إضافة دقائق إلى وقت خام
// =====================================================

function addMinutesToRawTime(
  time,
  minutes
) {

  if (!time) {
    return time;
  }


  const match =
    String(time).match(
      /(\d{1,2}):(\d{2})/
    );


  if (!match) {
    return time;
  }


  let hours =
    parseInt(
      match[1],
      10
    );


  let mins =
    parseInt(
      match[2],
      10
    );


  mins += minutes;


  while (mins >= 60) {

    mins -= 60;
    hours++;

  }


  while (mins < 0) {

    mins += 60;
    hours--;

  }


  hours =
    (hours + 24) % 24;


  return (
    String(hours).padStart(2, "0") +
    ":" +
    String(mins).padStart(2, "0")
  );

}


// =====================================================
// عرض وقت الصلاة
// =====================================================

function getTimeFormat() {
  return localStorage.getItem("anyas_time_format") === "24" ? "24" : "12";
}

function setPrayerTime(
  id,
  time
) {

  const element =
    document.getElementById(id);


  if (
    !element ||
    !time
  ) {
    return;
  }


  element.textContent = getTimeFormat() === "24"
    ? format24Hour(time)
    : convertTo12Hour(time);

}

function format24Hour(time) {
  const parts = String(time || "").split(":");
  const hour = Number.parseInt(parts[0], 10);
  if (Number.isNaN(hour)) return time;
  return `${formatNumber(String(hour).padStart(2, "0"))}:${formatNumber(parts[1] || "00")}`;
}


// =====================================================
// تحويل الوقت إلى 12 ساعة
// =====================================================

function convertTo12Hour(
  time
) {

  if (!time) {
    return "--:--";
  }


  const parts =
    String(time).split(":");


  let hour =
    parseInt(
      parts[0],
      10
    );


  const minute =
    parts[1] || "00";


  if (
    Number.isNaN(hour)
  ) {

    return time;

  }


  const period = window.anyasIsEnglish && window.anyasIsEnglish()
    ? (hour >= 12 ? "PM" : "AM")
    : (hour >= 12 ? "م" : "ص");


  hour =
    hour % 12 || 12;


  const shown =
    `${formatNumber(hour)}:` +
    `${minute} ${period}`;

  return window.anyasIsEnglish && window.anyasIsEnglish()
    ? shown
    : (window.anyasArDigits ? window.anyasArDigits(shown) : shown);

}


// =====================================================
// تحويل وقت المواقيت إلى Date
// =====================================================

function createPrayerDate(
  time,
  dayOffset = 0
) {
  if (!time) {
    return null;
  }
  const parts = String(time).split(":");
  const hour = Number(parts[0]);
  const minute = Number(parts[1]);
  if (Number.isNaN(hour) || Number.isNaN(minute)) {
    return null;
  }
  const zone = getActiveTimeZone();
  if (zone) {
    const day = getPrayerDay(dayOffset);
    return zonedTimeToDate(day.year, day.month, day.day, hour, minute, zone);
  }
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hour, minute, 0, 0);
  return date;
}

// =====================================================
// تحديد الصلاة القادمة
// =====================================================

function updateNextPrayer(
  timings
) {

  if (!timings) {
    return;
  }


  const now =
    new Date();


  let nextPrayer =
    null;


  for (
    const prayer of PRAYER_DEFINITIONS
  ) {

    if (
      !timings[prayer.key]
    ) {
      continue;
    }


    const prayerTime =
      createPrayerDate(
        timings[prayer.key]
      );


    if (
      prayerTime &&
      prayerTime > now
    ) {

      nextPrayer = {
        ...prayer,
        time: prayerTime,
        raw: timings[prayer.key]
      };


      break;

    }

  }


  /*
   * إذا انتهت جميع صلوات اليوم
   * تكون الصلاة القادمة فجر الغد
   */

  if (
    !nextPrayer &&
    timings.Fajr
  ) {

    const tomorrowFajr =
      createPrayerDate(
        timings.Fajr,
        1
      );


    if (tomorrowFajr) {

      nextPrayer = {

        key: "Fajr",

        name: "الفجر",

        time: tomorrowFajr

      };

    }

  }


  if (!nextPrayer) {
    return;
  }


  window.nextPrayer =
    nextPrayer;


  const nameElement =
    document.getElementById(
      "nextPrayerName"
    );


  const timeElement =
    document.getElementById(
      "nextPrayerTime"
    );


  if (nameElement) {

    nameElement.textContent =
      (nextPrayer.key === "Dhuhr" && nextPrayer.time instanceof Date && nextPrayer.time.getDay() === 5)
        ? "الجمعة"
        : nextPrayer.name;

  }


  if (timeElement) {

    timeElement.textContent =
      convertTo12Hour(
        (String(nextPrayer.raw || "").match(/\d{1,2}:\d{2}/) || [""])[0] ||
        `${String(nextPrayer.time.getHours()).padStart(2, "0")}:${String(nextPrayer.time.getMinutes()).padStart(2, "0")}`
      );

  }

}


// =====================================================
// تحديد حالة الصلوات
// =====================================================

function updatePrayerStates(
  timings
) {

  if (!timings) {
    return;
  }


  const now =
    new Date();


  const rows =
    document.querySelectorAll(
      ".prayer-row[data-prayer]"
    );


  rows.forEach(row => {

    row.classList.remove(
      "current",
      "next",
      "past",
      "active"
    );


    const prayerKey =
      row.dataset.prayer;


    if (!prayerKey) {
      return;
    }


    const prayerTime =
      createPrayerDate(
        timings[prayerKey]
      );


    if (!prayerTime) {
      return;
    }


    const nextPrayer =
      window.nextPrayer;


    if (
      nextPrayer &&
      nextPrayer.key === prayerKey
    ) {

      row.classList.add(
        "next"
      );


      return;

    }


    if (
      prayerTime.getTime() <=
      now.getTime()
    ) {

      row.classList.add(
        "past"
      );

    }

  });


  /*
   * الصلاة الحالية:
   * آخر صلاة دخل وقتها
   */

  let currentPrayer =
    null;


  for (
    const prayer of PRAYER_DEFINITIONS
  ) {

    const prayerTime =
      createPrayerDate(
        timings[prayer.key]
      );


    if (
      prayerTime &&
      prayerTime <= now
    ) {

      currentPrayer =
        prayer;

    }

  }


  if (currentPrayer) {

    const currentRow =
      document.querySelector(
        `.prayer-row[data-prayer="${currentPrayer.key}"]`
      );


    if (currentRow) {

      currentRow.classList.remove(
        "past"
      );


      currentRow.classList.add(
        "current",
        "active"
      );

    }

  }

}


// =====================================================
// شريط التقدم للصلاة القادمة
// =====================================================

function updatePrayerProgress(
  timings
) {

  const progressBar =
    document.getElementById(
      "prayerProgressBar"
    );


  if (!progressBar) {
    return;
  }


  const nextPrayer =
    window.nextPrayer;


  if (!nextPrayer) {

    progressBar.style.width =
      "0%";

    return;

  }


  const now =
    new Date();


  const nextTime =
    nextPrayer.time;


  let previousTime =
    null;


  /*
   * ابحث عن الصلاة السابقة
   */

  for (
    let i =
      PRAYER_DEFINITIONS.length - 1;
    i >= 0;
    i--
  ) {

    const prayer =
      PRAYER_DEFINITIONS[i];


    const prayerTime =
      createPrayerDate(
        timings[prayer.key]
      );


    if (
      prayerTime &&
      prayerTime <= now
    ) {

      previousTime =
        prayerTime;

      break;

    }

  }


  /*
   * إذا كان الوقت قبل الفجر
   * نستخدم عشاء الأمس
   */

  if (!previousTime) {

    if (timings.Isha) {

      previousTime =
        createPrayerDate(
          timings.Isha,
          -1
        );

    }

  }


  if (
    !previousTime ||
    !nextTime ||
    nextTime <= previousTime
  ) {

    progressBar.style.width =
      "0%";

    return;

  }


  const total =
    nextTime.getTime() -
    previousTime.getTime();


  const remaining =
    nextTime.getTime() -
    now.getTime();


  let percentage =
    (remaining / total) * 100;


  percentage =
    Math.max(
      0,
      Math.min(
        100,
        percentage
      )
    );


  progressBar.style.width =
    `${percentage}%`;

}


// =====================================================
// الضغط على مواقيت الصلاة
// =====================================================

function setupPrayerRowActions() {

  const rows =
    document.querySelectorAll(
      ".prayer-row[data-prayer]"
    );


  rows.forEach(row => {

    if (
      row.dataset.adhanReady === "true"
    ) {

      return;

    }


    row.dataset.adhanReady =
      "true";


    row.addEventListener(
      "click",
      () => {

        const prayerKey =
          row.dataset.prayer;


        if (typeof goToPage === "function") {
          goToPage("prayer-schedule");
          document.querySelector('[data-schedule-view="tomorrow"]')?.click();
        }


        setTimeout(() => {

          let targetId =
            "normalMuezzinRow";


          if (
            prayerKey === "Fajr"
          ) {

            targetId =
              "fajrMuezzinRow";

          }


          const target =
            document.getElementById(
              targetId
            );


          if (target) {

            target.scrollIntoView({
              behavior: "smooth",
              block: "center"
            });

          }

        }, 150);

      }
    );

  });

}


// =====================================================
// العد التنازلي للصلاة القادمة
// =====================================================

function updateCountdown() {

  if (!window.todayTimings) {
    return;
  }


  updateNextPrayer(
    window.todayTimings
  );


  updatePrayerStates(
    window.todayTimings
  );


  updatePrayerProgress(
    window.todayTimings
  );


  const nextPrayer =
    window.nextPrayer;


  if (!nextPrayer) {
    return;
  }


  const now =
    new Date();


  const difference =
    nextPrayer.time.getTime() -
    now.getTime();


  /*
   * عند حلول وقت الصلاة
   */

  if (
    difference <= 0
  ) {

    const location =
      window.lastKnownLocation;


    if (location) {

      loadPrayerTimes(
        location.latitude,
        location.longitude
      );

    } else {

      detectLocationAndLoadTimes();

    }


    return;

  }


  const totalSeconds =
    Math.floor(
      difference / 1000
    );


  const hours =
    Math.floor(
      totalSeconds / 3600
    );


  const minutes =
    Math.floor(
      (totalSeconds % 3600) / 60
    );


  const seconds =
    totalSeconds % 60;


  const countdownElement =
    document.getElementById(
      "countdown"
    );


  if (!countdownElement) {
    return;
  }


  countdownElement.textContent =
    `${formatNumber(hours)}:` +
    `${formatNumber(minutes)}:` +
    `${formatNumber(seconds)}`;

}


// =====================================================
// تنسيق الأرقام
// =====================================================

function formatNumber(
  number
) {

  return String(
    number
  ).padStart(
    2,
    "0"
  );

}


// =====================================================
// تشغيل إعدادات الضغط بعد تحميل الصفحة
// =====================================================

document.addEventListener(
  "DOMContentLoaded",
  () => {

    setupPrayerRowActions();

  }
);
