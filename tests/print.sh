#!/usr/bin/env bash
# index.html을 PDF로 출력하고 쪽수를 출력한다.  사용: tests/print.sh [출력 PDF 경로]
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PDF="${1:-$ROOT/.out/deck.pdf}"
mkdir -p "$(dirname "$PDF")"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --no-pdf-header-footer \
  --run-all-compositor-stages-before-draw --virtual-time-budget=30000 --print-to-pdf="$PDF" "file://$ROOT/index.html" >/dev/null 2>&1
echo "print: $(pdfinfo "$PDF" | awk '/^Pages/{print $2}') pages → $PDF"
