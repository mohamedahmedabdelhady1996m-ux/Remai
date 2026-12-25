#!/usr/bin/env bash
# Opens both apps on an emulator and keeps pictures of what is seen, from the first moment.
out="$1/screens"; mkdir -p "$out"
adb wait-for-device
for i in $(seq 30); do adb shell ping -c1 -W1 8.8.8.8 >/dev/null 2>&1 && break; sleep 1; done # the phone's network comes up a little after the phone; it may not answer pings at all
sleep 5
adb shell settings put global hide_error_dialogs 1
adb shell settings put secure immersive_mode_confirmations confirmed
for x in buyer:com.remai.shop owner:com.remai.owner; do
  n="${x%%:*}"; id="${x##*:}"
  adb install -r "$1/remai-$n.apk"
  adb logcat -c
  adb shell screenrecord --time-limit 28 --bit-rate 8000000 /sdcard/$n.mp4 & rec=$!
  sleep 1; adb shell am start -W -n "$id/com.remai.shell.MainActivity" | tee "$out/$n-start.txt"
  for i in 1 2 3 4 5 6 7 8; do adb exec-out screencap -p > "$out/$n-$i.png"; sleep 3; done
  sleep 2; kill $rec 2>/dev/null; wait $rec; adb pull /sdcard/$n.mp4 "$out/$n.mp4"
  adb logcat -d | grep -iE "chromium|AndroidRuntime|remai" | tail -80 > "$out/$n-log.txt"
done
# Last, because the emulator has died here before. The studio inside Android's own browser: a debug build lets us ask it for one cut-out.
adb install "$1/owner-debug.apk"
adb shell am start -W -n com.remai.owner/com.remai.shell.MainActivity; 
for i in $(seq 30); do port=$(adb shell cat /proc/net/unix | tr -d '\r' | grep -o 'webview_devtools_remote_[0-9]*' | head -1); [ -n "$port" ] && break; sleep 1; done
{ echo "port: $port, app: $(adb shell pidof com.remai.owner)"; adb shell dumpsys webviewupdate | grep -i "current webview"; } | tee "$out/studio-start.txt"; sleep 6
adb forward tcp:9222 "localabstract:$port"
timeout 200 node "$(dirname "$0")/try-studio.mjs" 2>&1 | tee "$out/studio.txt"
adb logcat -d | grep -iE "lowmemory|killing|crash|FATAL" | tail -30 > "$out/studio-log.txt"
adb uninstall com.remai.owner
true
