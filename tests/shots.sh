#!/usr/bin/env bash
# 장마다 화면 캡처.  사용: tests/shots.sh <출력폴더> [폭x높이] [장 번호...]
#   예) tests/shots.sh .out/desk 1440x900        → 23장 전부
#       tests/shots.sh .out/m 390x1200 1 5 12     → 폰 폭으로 1·5·12장
# 환경변수: FILE(기본 index.html), EXTRA(크롬 옵션 추가, 예: --disable-remote-fonts)
# 크롬 명령줄 캡처는 스크롤된 최상위 문서를 그리지 못해서, 같은 크기의 iframe 안에 #sN으로 연 뒤 찍는다.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${1:?출력 폴더}"; SIZE="${2:-1440x900}"; shift $(( $# >= 2 ? 2 : $# ))
W="${SIZE%x*}"; H="${SIZE#*x}"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
mkdir -p "$OUT"; OUT="$(cd "$OUT" && pwd)"
SLIDES=("$@"); [ ${#SLIDES[@]} -eq 0 ] && SLIDES=($(seq 1 23))
for n in "${SLIDES[@]}"; do
  frame="$OUT/.frame.html"
  printf '<!DOCTYPE html><html><body style="margin:0;overflow:hidden"><iframe src="file://%s/%s#s%s" style="display:block;width:%spx;height:%spx;border:0"></iframe></body></html>' \
    "$ROOT" "${FILE:-index.html}" "$n" "$W" "$H" > "$frame"
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --window-size="$W,$((H + 200))" ${EXTRA:-} \
    --virtual-time-budget=15000 --screenshot="$OUT/s$(printf %02d "$n").full.png" "file://$frame" >/dev/null 2>&1
  sips -c "$H" "$W" --cropOffset 1 0 "$OUT/s$(printf %02d "$n").full.png" --out "$OUT/s$(printf %02d "$n").png" >/dev/null
  rm -f "$OUT/s$(printf %02d "$n").full.png"
done
rm -f "$OUT/.frame.html"
echo "shots: ${#SLIDES[@]}장 → $OUT ($SIZE)"
