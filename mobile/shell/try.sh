#!/usr/bin/env bash
# Opens both apps on an emulator and keeps pictures of what is seen, from the first moment.
out="$1/screens"; mkdir -p "$out"
adb wait-for-device
adb shell settings put secure immersive_mode_confirmations confirmed
for x in buyer:com.remai.shop owner:com.remai.owner; do
  n="${x%%:*}"; id="${x##*:}"
  adb install -r "$1/remai-$n.apk"
  adb logcat -c
  adb shell screenrecord --time-limit 14 --bit-rate 8000000 /sdcard/$n.mp4 & rec=$!
  sleep 1; adb shell am start -W -n "$id/com.remai.shell.MainActivity" | tee "$out/$n-start.txt"
  for i in 1 2 3 4 5; do adb exec-out screencap -p > "$out/$n-$i.png"; sleep 1.5; done
  wait $rec; adb pull /sdcard/$n.mp4 "$out/$n.mp4"
  adb logcat -d | grep -iE "chromium|AndroidRuntime|remai" | tail -80 > "$out/$n-log.txt"
done
true
