#!/bin/bash
# Emulator proof: a real scheduled adhan alarm with the screen off, then stopping it. Test branches only.
PKG=com.anyas.app.adhantest
OUT=render-out
mkdir -p $OUT
adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS || true
adb shell appops set $PKG SCHEDULE_EXACT_ALARM allow || true
snap() { # label
  PID=$(adb shell pidof $PKG | tr -d '\r' | awk '{print $1}')
  { echo "== $1 $(date +%T)"
    echo "wakefulness: $(adb shell dumpsys power | grep -m1 -o 'mWakefulness=[A-Za-z]*')"
    echo "focus: $(adb shell dumpsys window | grep -m1 'mCurrentFocus')"
    echo "player service records: $(adb shell dumpsys activity services $PKG | grep -c 'ServiceRecord.*ReminderPlayerService')"
    echo "app pid: ${PID:-none}"
    if [ -n "$PID" ]; then
      echo "audio playback configs of app pid:"
      adb shell dumpsys audio | grep -i "AudioPlaybackConfiguration" | grep "/$PID " | sed 's/^ *//' | cut -c1-260
      echo "audio playback configs (count): $(adb shell dumpsys audio | grep -i 'AudioPlaybackConfiguration' | grep -c "/$PID ")"
      echo "started: $(adb shell dumpsys audio | grep -i 'AudioPlaybackConfiguration' | grep "/$PID " | grep -c 'state:started')"
    fi
  } >> $OUT/alarm-state.txt
}
tap_text() { # text file
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
  adb pull /sdcard/ui.xml $OUT/$2 >/dev/null 2>&1
  XY=$(python3 - "$OUT/$2" "$1" <<'PY'
import re,sys
x=open(sys.argv[1],encoding="utf-8").read()
t=sys.argv[2]
for m in re.finditer(r'<node[^>]*>',x):
    n=m.group(0)
    if ('text="%s"'%t) in n or ('content-desc="%s"'%t) in n:
        b=re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',n)
        print("%d %d"%((int(b[1])+int(b[3]))//2,(int(b[2])+int(b[4]))//2)); break
PY
)
  echo "tap '$1' at: ${XY:-NOT FOUND}" >> $OUT/alarm-state.txt
  [ -n "$XY" ] && adb shell input tap $XY
}
run_case() { # name toggle stopmode(screen|shade)
  N=$1; T=$2; MODE=$3
  echo "##### case=$N toggle=$T stop=$MODE" >> $OUT/alarm-state.txt
  adb shell am force-stop $PKG
  adb shell am instrument -w -e class com.anyas.app.AdhanAlarmArm -e toggle $T -e delay 80 $PKG.test/androidx.test.runner.AndroidJUnitRunner | tee $OUT/arm-$N.txt
  adb shell input keyevent KEYCODE_SLEEP
  sleep 5
  snap "$N before alarm (screen should be off)"
  sleep 85
  snap "$N after alarm fired, before stop"
  adb exec-out screencap -p > $OUT/alarm-$N-after.png
  if [ "$MODE" = screen ]; then
    tap_text "إيقاف الصوت" ui-$N.xml
  else
    adb shell input keyevent KEYCODE_WAKEUP
    sleep 2
    adb shell cmd statusbar expand-notifications
    sleep 2
    adb exec-out screencap -p > $OUT/alarm-$N-shade.png
    tap_text "إزالة وإيقاف الصوت" ui-$N.xml
  fi
  sleep 3
  adb exec-out screencap -p > $OUT/alarm-$N-afterstop.png
  snap "$N after stop"
  adb shell cmd statusbar collapse
  adb shell input keyevent KEYCODE_WAKEUP
}
run_case A-toggle-on-screen-button true screen
run_case B-toggle-off-notification-action false shade
run_case C-toggle-on-notification-action true shade
