#!/bin/sh
# Friday label test: compiles the pure PrayerLabel helper together with the test and runs it with the JDK source launcher.
set -e
d=$(mktemp -d)
{ cat "$(dirname "$0")/java/PrayerLabelTest.java"; grep -v '^package\|^import' "$(dirname "$0")/../android/app/src/main/java/com/anyas/app/PrayerLabel.java"; } > "$d/PrayerLabelTest.java"
java "$d/PrayerLabelTest.java"
