const KAABA_LATITUDE = 21.422487;
const KAABA_LONGITUDE = 39.826206;

let qiblaBearing = null;
let currentHeading = null;
let compassCardRotation = null;
let arrowRotation = null;
let northProjectionAvailable = true;
let orientationStarted = false;
let orientationWarningShown = false;
let orientationDataReceived = false;
let qiblaPlace = "";
let qiblaOrigin = null;

// المسافة على سطح الكرة الأرضية (هافرساين) بالكيلومتر
function distanceToKaaba(latitude, longitude) {
  const r = Math.PI / 180;
  const dLat = (KAABA_LATITUDE - latitude) * r;
  const dLon = (KAABA_LONGITUDE - longitude) * r;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(latitude * r) * Math.cos(KAABA_LATITUDE * r) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// حساب اتجاه القبلة
function calculateQibla(latitude, longitude) {
  const lat1 = latitude * Math.PI / 180;
  const lat2 = KAABA_LATITUDE * Math.PI / 180;
  const deltaLongitude =
    (KAABA_LONGITUDE - longitude) * Math.PI / 180;

  const y = Math.sin(deltaLongitude);

  const x =
    Math.cos(lat1) * Math.tan(lat2) -
    Math.sin(lat1) * Math.cos(deltaLongitude);

  let bearing = Math.atan2(y, x) * 180 / Math.PI;

  bearing = (bearing + 360) % 360;

  return bearing;
}

// تحويل الدرجة إلى اتجاه
function getDirectionName(degree) {
  if (degree >= 337.5 || degree < 22.5) {
    return "شمال";
  }

  if (degree < 67.5) {
    return "شمال شرقي";
  }

  if (degree < 112.5) {
    return "شرق";
  }

  if (degree < 157.5) {
    return "جنوب شرقي";
  }

  if (degree < 202.5) {
    return "جنوب";
  }

  if (degree < 247.5) {
    return "جنوب غربي";
  }

  if (degree < 292.5) {
    return "غرب";
  }

  return "شمال غربي";
}

// تحديث معلومات القبلة
function updateQiblaInfo() {
  const degreeElement = document.getElementById("qiblaDegree");
  const directionElement = document.getElementById("qiblaDirection");

  if (qiblaBearing === null) return;

  const rounded = Math.round(qiblaBearing);

  if (degreeElement) {
    degreeElement.textContent = `${rounded}°`;
  }

  if (directionElement) {
    directionElement.textContent =
      `${qiblaPlace ? `من ${qiblaPlace}: ` : "اتجاه القبلة: "}${getDirectionName(qiblaBearing)}`;
  }
  const distanceElement = document.getElementById("qiblaDistance");
  if (distanceElement && qiblaOrigin) {
    const km = Math.round(distanceToKaaba(qiblaOrigin.latitude, qiblaOrigin.longitude));
    distanceElement.textContent = `المسافة إلى الكعبة: ${km.toLocaleString("ar-EG")} كم تقريبًا`;
  }
  const startButton = document.getElementById("startQiblaButton");
  if (startButton && !orientationStarted) startButton.textContent = "تشغيل البوصلة";
  const card = document.querySelector("#page-qibla .qibla-card");
  if (card) card.dataset.bearing = "ready";
}

// ضبط الدرجة بين 0 و 360
function normalizeDegree(degree) {
  return ((degree % 360) + 360) % 360;
}

// لا تعرض تقديرًا رقميًا إلا إذا أرسله الجهاز صراحةً عبر واجهة WebKit.
function updateCompassAccuracy(event) {
  const indicator = document.getElementById("qiblaAccuracy");
  if (!indicator) return;

  const accuracy = event?.webkitCompassAccuracy;
  if (typeof accuracy !== "number" || !Number.isFinite(accuracy) || accuracy < 0) {
    indicator.dataset.accuracy = "unknown";
    delete indicator.dataset.accuracyDegrees;
    if (event && (event.absolute === true || typeof event.webkitCompassHeading === "number")) {
      const sensorMessage = "الاتجاه من مستشعر الجهاز · لا يتوفر تقدير رقمي للدقة";
      if (indicator.textContent !== sensorMessage) indicator.textContent = sensorMessage;
      return;
    }
    const message = "لا يوفّر هذا المتصفح تقديرًا رقميًا لدقة البوصلة؛ راجع إرشادات المعايرة.";
    if (indicator.textContent !== message) indicator.textContent = message;
    return;
  }

  // التصنيفات وصفية تقريبية؛ تظل قيمة الانحراف التي يرسلها الحساس ظاهرة للمستخدم.
  const level = accuracy <= 15 ? "good" : accuracy <= 30 ? "medium" : "low";
  const previousDegrees = Number(indicator.dataset.accuracyDegrees);
  const shouldUpdate = indicator.dataset.accuracy !== level ||
    !Number.isFinite(previousDegrees) || Math.abs(accuracy - previousDegrees) >= 5;
  if (!shouldUpdate) return;

  const degrees = Math.round(accuracy);
  const quality = level === "good" ? "جيدة" : level === "medium" ? "متوسطة" : "منخفضة";
  indicator.dataset.accuracy = level;
  indicator.dataset.accuracyDegrees = String(accuracy);
  indicator.textContent = `دقة البوصلة ${quality} · انحراف تقريبي ±${degrees}°`;
}

// إسقاط اتجاه على مستوى الشاشة باستخدام مصفوفة Device Orientation القياسية.
function projectBearingToScreen(bearing, alpha, beta, gamma) {
  if (![bearing, alpha, beta, gamma].every(Number.isFinite)) return null;

  const radians = Math.PI / 180;
  const x = beta * radians;
  const y = gamma * radians;
  const z = alpha * radians;
  const cX = Math.cos(x), cY = Math.cos(y), cZ = Math.cos(z);
  const sX = Math.sin(x), sY = Math.sin(y), sZ = Math.sin(z);

  // مصفوفة W3C: تحول محاور الهاتف إلى محاور الأرض (شرق، شمال، أعلى).
  const m11 = cZ * cY - sZ * sX * sY;
  const m12 = -cX * sZ;
  const m21 = cY * sZ + cZ * sX * sY;
  const m22 = cZ * cX;
  const east = Math.sin(bearing * radians);
  const north = Math.cos(bearing * radians);
  const screenRight = m11 * east + m21 * north;
  const screenUp = m12 * east + m22 * north;

  if (Math.hypot(screenRight, screenUp) < 0.03) return null;
  return normalizeDegree(Math.atan2(screenRight, screenUp) / radians);
}

// مزامنة وردة البوصلة والسهم مع اتجاه الهاتف.
function updateArrow() {
  const arrow = document.getElementById("qiblaArrow");
  const ring = document.querySelector("#page-qibla .compass-ring");
  if (!arrow || !ring) return;
  const card = document.querySelector("#page-qibla .qibla-card");
  if (card) card.dataset.compass = compassCardRotation === null || arrowRotation === null ? "off" : "live";
  document.querySelectorAll("#page-qibla .compass-mark").forEach(mark => {
    mark.style.visibility = northProjectionAvailable ? "visible" : "hidden";
  });

  if (compassCardRotation === null || arrowRotation === null) {
    ring.style.transform = "rotate(0deg)";
    arrow.style.visibility = "hidden";
    return;
  }

  ring.style.transform = `rotate(${compassCardRotation}deg)`;
  arrow.style.transform = `rotate(${arrowRotation}deg)`;
  arrow.style.visibility = "visible";
}

// الحصول على اتجاه الجهاز
function getHeading(event) {
  if (!event || qiblaBearing === null) return;

  const hasAbsoluteOrientation = event.absolute === true &&
    [event.alpha, event.beta, event.gamma].every(value => typeof value === "number" && Number.isFinite(value));

  if (hasAbsoluteOrientation) {
    orientationDataReceived = true;
    updateCompassAccuracy(event);
    const northAngle = projectBearingToScreen(0, event.alpha, event.beta, event.gamma);
    const qiblaAngle = projectBearingToScreen(qiblaBearing, event.alpha, event.beta, event.gamma);
    if (qiblaAngle === null) {
      compassCardRotation = null;
      arrowRotation = null;
      updateArrow();
      const status = document.getElementById("qiblaStatus");
      const message = document.getElementById("qiblaMessage");
      if (status) status.textContent = "عدّل وضع الهاتف قليلًا";
      if (message) message.textContent = "اتجاه القبلة عمودي على الشاشة الآن؛ أمل الهاتف قليلًا ليظهر السهم.";
      return;
    }

    northProjectionAvailable = northAngle !== null;
    compassCardRotation = northAngle ?? 0;
    arrowRotation = normalizeDegree(qiblaAngle - compassCardRotation);
    currentHeading = null;
    orientationWarningShown = false;
    updateArrow();
    const status = document.getElementById("qiblaStatus");
    const message = document.getElementById("qiblaMessage");
    if (status) status.textContent = "اتجاه القبلة متاح";
    if (message) message.textContent = "اتبع السهم؛ يظهر تقدير الدقة إذا كان جهازك يوفّره.";
    return;
  }

  // Safari على iPhone يوفّر اتجاه البوصلة مباشرة.
  if (typeof event.webkitCompassHeading === "number" && event.webkitCompassHeading >= 0) {
    orientationDataReceived = true;
    updateCompassAccuracy(event);
    currentHeading = normalizeDegree(event.webkitCompassHeading);
    northProjectionAvailable = true;
    compassCardRotation = normalizeDegree(-currentHeading);
    arrowRotation = normalizeDegree(qiblaBearing);
    orientationWarningShown = false;
    updateArrow();
    const status = document.getElementById("qiblaStatus");
    const message = document.getElementById("qiblaMessage");
    if (status) status.textContent = "اتجاه القبلة متاح";
    if (message) message.textContent = "اتبع السهم؛ إذا ظهر تقدير الدقة منخفضًا فجرّب إرشادات المعايرة.";
    return;
  }

  if (event.absolute === false) return;

  // لا نستخدم alpha النسبي كأنه شمال حقيقي؛ فهذا قد يجعل السهم معكوسًا.
  if (!orientationWarningShown) {
    orientationWarningShown = true;
    updateCompassAccuracy(event);
    const status = document.getElementById("qiblaStatus");
    const message = document.getElementById("qiblaMessage");
    if (status) status.textContent = "مستشعر الشمال غير متاح";
    if (message) message.textContent = "المتصفح لم يوفّر اتجاهًا مطلقًا للبوصلة. اسمح بحساس الاتجاه أو استخدم متصفحًا يدعم البوصلة.";
  }
}

// تفعيل حساس الاتجاه
function activateOrientation() {
  if (orientationStarted) return;
  orientationWarningShown = false;
  orientationDataReceived = false;

  window.addEventListener("deviceorientationabsolute", getHeading, true);
  window.addEventListener("deviceorientation", getHeading, true);
  window.setTimeout(() => {
    if (orientationDataReceived || orientationWarningShown) return;
    // بدون اتجاه محسوب (الموقع فشل أو لم يُحدَّد) تبقى رسالة الموقع ظاهرة ولا تُستبدل برسالة الحساس.
    if (qiblaBearing === null) return;
    orientationWarningShown = true;
    updateCompassAccuracy(null);
    const status = document.getElementById("qiblaStatus");
    const message = document.getElementById("qiblaMessage");
    if (status) status.textContent = "مستشعر الشمال غير متاح";
    if (message) message.textContent = "المتصفح لم يوفّر اتجاهًا مطلقًا للبوصلة. اسمح بحساس الاتجاه أو استخدم متصفحًا يدعم البوصلة.";
  }, 3500);

  orientationStarted = true;

  const status = document.getElementById("qiblaStatus");

  if (status) {
    status.textContent = "بانتظار بيانات البوصلة…";
  }
}

// بدء البوصلة
async function startOrientation() {
  try {
    // iOS يحتاج إذنًا خاصًا
    if (
      typeof DeviceOrientationEvent !== "undefined" &&
      typeof DeviceOrientationEvent.requestPermission === "function"
    ) {
      const permission =
        await DeviceOrientationEvent.requestPermission(true);

      if (permission === "granted") {
        activateOrientation();
      } else {
        updateCompassAccuracy(null);
        const message =
          document.getElementById("qiblaMessage");

        if (message) {
          message.textContent =
            "يجب السماح باستخدام مستشعر اتجاه الجهاز.";
        }
      }
    } else {
      activateOrientation();
    }
  } catch (error) {
    updateCompassAccuracy(null);
    console.error(
      "حدث خطأ أثناء تشغيل البوصلة:",
      error
    );

    const message =
      document.getElementById("qiblaMessage");

    if (message) {
      message.textContent =
        "تعذر تشغيل البوصلة على هذا الجهاز.";
    }
  }
}

// الحصول على موقع المستخدم
function getLocation(auto = false) {
  const status =
    document.getElementById("qiblaStatus");

  const message =
    document.getElementById("qiblaMessage");

  let savedLocation = null;
  try {
    savedLocation = JSON.parse(localStorage.getItem("anyas_manual_location") || "null");
  } catch (error) {
    savedLocation = null;
  }
  if (savedLocation?.latitude != null && savedLocation?.longitude != null &&
      Number.isFinite(Number(savedLocation.latitude)) && Number.isFinite(Number(savedLocation.longitude))) {
    qiblaPlace = savedLocation.city || "";
    qiblaOrigin = { latitude: Number(savedLocation.latitude), longitude: Number(savedLocation.longitude) };
    qiblaBearing = calculateQibla(Number(savedLocation.latitude), Number(savedLocation.longitude));
    currentHeading = null;
    compassCardRotation = null;
    arrowRotation = null;
    northProjectionAvailable = true;
    updateQiblaInfo();
    updateArrow();
    if (status) status.textContent = "تم استخدام المدينة المختارة";
    if (message) message.textContent = auto
      ? `اتجاه القبلة محسوب من ${savedLocation.city || "مدينتك"}. اضغط «تشغيل البوصلة» لعرض السهم إن كان جهازك يوفّر مستشعر الاتجاه.`
      : `اتجاه القبلة من ${savedLocation.city || "مدينتك"}. انتظر ضبط البوصلة ثم اتبع السهم.`;
    return;
  }

  if (!navigator.geolocation) {
    if (status) {
      status.textContent =
        "الموقع الجغرافي غير مدعوم";
    }

    if (message) {
      message.textContent =
        "جهازك أو المتصفح لا يدعم تحديد الموقع.";
    }

    return;
  }

  if (status) {
    status.textContent =
      "جاري تحديد موقعك...";
  }

  navigator.geolocation.getCurrentPosition(
    position => {
      const latitude =
        position.coords.latitude;

      const longitude =
        position.coords.longitude;

      qiblaPlace = "";
      qiblaOrigin = { latitude, longitude };
      qiblaBearing = calculateQibla(latitude, longitude);
      currentHeading = null;
      compassCardRotation = null;
      arrowRotation = null;
      northProjectionAvailable = true;
      updateQiblaInfo();
      updateArrow();

      if (status) {
        status.textContent =
          "تم تحديد اتجاه القبلة";
      }

      if (message) {
        message.textContent =
          "حرّك الهاتف ببطء حتى يتجه السهم نحو القبلة.";
      }

    },

    error => {
      console.error(
        "خطأ في تحديد الموقع:",
        error
      );

      if (status) {
        status.textContent =
          "تعذر تحديد موقعك";
      }

      if (message) {
        if (error.code === 1) {
          message.textContent =
            "اسمح للتطبيق باستخدام موقعك حتى يتم تحديد اتجاه القبلة.";
        } else {
          message.textContent =
            "تعذر الحصول على الموقع. حاول مرة أخرى.";
        }
      }
    },

    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 30000
    }
  );
}

// تشغيل القبلة
function startQibla() {
  startOrientation();
  getLocation();
}

// تجهيز صفحة القبلة
function setupQiblaCompassButton() {
  const qCard = document.querySelector("#page-qibla .qibla-card");
  if (qCard) { qCard.dataset.compass = "off"; qCard.dataset.bearing = "none"; }
  const button =
    document.getElementById("startQiblaButton");
  const arrow = document.getElementById("qiblaArrow");

  if (arrow) arrow.style.visibility = "hidden";

  const page = document.getElementById("page-qibla");
  if (page && "MutationObserver" in window) {
    // عند فتح الشاشة: احسب الاتجاه فورًا إن كانت هناك مدينة محفوظة (بدون طلب أذونات)
    new MutationObserver(() => {
      if (page.classList.contains("active") && qiblaBearing === null) {
        try {
          const saved = JSON.parse(localStorage.getItem("anyas_manual_location") || "null");
          if (saved?.latitude != null && saved?.longitude != null) getLocation(true);
        } catch (error) { /* لا شيء */ }
      }
    }).observe(page, { attributes: true, attributeFilter: ["class"] });
  }

  if (!button) return;

  button.addEventListener(
    "click",
    startQibla
  );
}

// تشغيل بعد تحميل الصفحة
document.addEventListener(
  "DOMContentLoaded",
  setupQiblaCompassButton
);
