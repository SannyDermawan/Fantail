#!/usr/bin/env bash
# Tap the on-screen element whose accessibility label (or text) is exactly $1.
# Usage: bash scripts/design/tap.sh "Table"   (ANDROID_SERIAL picks the device; fails on the lobby, whose animations never go idle)
A=/c/Users/lolsa/AppData/Local/Android/Sdk/platform-tools/adb
export MSYS_NO_PATHCONV=1
$A shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
xy=$($A shell cat /sdcard/ui.xml | python -c "
import sys,re
xml=sys.stdin.read(); want=sys.argv[1]
for m in re.finditer(r'<node [^>]*>', xml):
    n=m.group(0)
    t=re.search(r' text=\"([^\"]*)\"',n).group(1); d=re.search(r'content-desc=\"([^\"]*)\"',n).group(1)
    if want in (t,d):
        b=list(map(int,re.findall(r'\d+',re.search(r'bounds=\"([^\"]*)\"',n).group(1))))
        if b[2]>b[0]: print((b[0]+b[2])//2,(b[1]+b[3])//2); break
" "$1")
[ -z "$xy" ] && { echo "not found: $1"; exit 1; }
$A shell input tap $xy
