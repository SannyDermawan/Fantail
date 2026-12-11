#!/usr/bin/env bash
# Relaunch the dev build on the device (ANDROID_SERIAL picks one), wait until the lobby's pitch and buttons are drawn, save a screenshot.
# Usage: bash scripts/design/shot.sh <out.png>
A=/c/Users/lolsa/AppData/Local/Android/Sdk/platform-tools/adb
OUT=${1:-shot.png}
$A reverse tcp:8081 tcp:8081 >/dev/null; $A reverse tcp:8787 tcp:8787 >/dev/null
$A shell am force-stop app.fantail
$A shell am start -a android.intent.action.VIEW -d "fantail://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081" app.fantail >/dev/null
sleep 2
for i in $(seq 1 40); do
  sleep 3
  $A exec-out screencap -p > "$OUT"
  python -W ignore -c "
from PIL import Image; import sys
im=Image.open(sys.argv[1]).convert('RGB').resize((54,120))
low=im.crop((0,70,54,110)); green=sum(1 for r,g,b in low.getdata() if g>r+25 and g>b+10)
sys.exit(0 if green>250 else 1)" "$OUT" && break
done
sleep 4
$A exec-out screencap -p > "$OUT"
echo "saved $OUT"
