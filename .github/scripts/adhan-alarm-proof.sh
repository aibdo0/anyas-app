#!/bin/bash
# Emulator proof: a real scheduled adhan alarm with the screen off. Test branches only.
PKG=com.anyas.app.adhantest
OUT=render-out
mkdir -p $OUT
adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS || true
adb shell appops set $PKG SCHEDULE_EXACT_ALARM allow || true
snap() { # label
  { echo "== $1 $(date +%T)"
    echo "wakefulness: $(adb shell dumpsys power | grep -m1 -o 'mWakefulness=[A-Za-z]*')"
    echo "keyguard: $(adb shell dumpsys window | grep -m1 -o 'mKeyguardShowing=[a-z]*\|isKeyguardShowing=[a-z]*')"
    echo "focus: $(adb shell dumpsys window | grep -m1 'mCurrentFocus')"
    echo "player service: $(adb shell dumpsys activity services $PKG | grep -c 'ServiceRecord.*ReminderPlayerService')"
    echo "audio players started: $(adb shell dumpsys audio | grep -c 'state:started.*'$PKG'\|'$PKG'.*state:started')"
    adb shell dumpsys audio | grep -i "$PKG" | grep -i "state" | head -3
  } >> $OUT/alarm-state.txt
}
run_case() { # toggle
  T=$1
  echo "##### toggle=$T" >> $OUT/alarm-state.txt
  adb shell am force-stop $PKG
  adb shell am instrument -w -e class com.anyas.app.AdhanAlarmArm -e toggle $T -e delay 80 $PKG.test/androidx.test.runner.AndroidJUnitRunner | tee $OUT/arm-$T.txt
  adb shell dumpsys alarm | grep -B1 -A4 "$PKG" | grep -i "RTC_WAKEUP\|type=\|ReminderReceiver" | head -6 > $OUT/alarm-armed-$T.txt || true
  adb shell input keyevent KEYCODE_SLEEP
  sleep 5
  snap "$T before alarm (screen should be off)"
  sleep 85
  snap "$T after alarm fired"
  adb exec-out screencap -p > $OUT/alarm-$T-after.png
  if adb shell dumpsys window | grep -m1 mCurrentFocus | grep -q AdhanScreenActivity; then
    adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
    adb pull /sdcard/ui.xml $OUT/ui-$T.xml >/dev/null 2>&1
    XY=$(python3 - <<PY
import re
x=open("$OUT/ui-$T.xml",encoding="utf-8").read()
m=re.search(r'text="إيقاف الصوت"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',x)
print("%d %d"%((int(m[1])+int(m[3]))//2,(int(m[2])+int(m[4]))//2) if m else "")
PY
)
    echo "stop button at: $XY" >> $OUT/alarm-state.txt
    [ -n "$XY" ] && adb shell input tap $XY
    sleep 3
    snap "$T after tapping stop on the adhan screen"
  else
    echo "adhan screen NOT in focus after the alarm (toggle=$T)" >> $OUT/alarm-state.txt
    adb shell input keyevent KEYCODE_WAKEUP
    sleep 2
    adb exec-out screencap -p > $OUT/alarm-$T-woken.png
    adb shell cmd statusbar expand-notifications
    sleep 2
    adb exec-out screencap -p > $OUT/alarm-$T-shade.png
    adb shell cmd statusbar collapse
    adb shell am startservice -a com.anyas.app.action.DISMISS_REMINDER -e notificationKey adhan_Dhuhr -n $PKG/com.anyas.app.ReminderPlayerService >/dev/null 2>&1
    sleep 3
    snap "$T after DISMISS action sent to the player service"
  fi
  adb shell input keyevent KEYCODE_WAKEUP
  adb shell wm dismiss-keyguard || true
}
run_case true
run_case false
