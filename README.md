# k0n9uri.github.io

마케터 홍예선의 포트폴리오. https://k0n9uri.github.io

한 화면에 한 장씩, PPT처럼 아래로 넘기는 정적 웹 슬라이드다(KrongDev.github.io와 같은 방식). 빌드 도구와 의존성 없이 HTML · CSS · JS만 쓴다.

## 구조

```
index.html              23장 전부 (<section class="slide" id="sN" data-title data-group>)
404.html                없는 주소 → 3초 뒤 첫 화면
assets/css/deck.css     디자인 토큰, 무대(1280×720) 배율, 점 목차·진행 막대, 공통 컴포넌트, 인쇄
assets/css/intro.css    도입 4장 (표지 · 프로필 · 핵심 성과 · 일하는 방식)
assets/css/project.css  프로젝트 장 양식: 왼쪽 이야기 블록 + 오른쪽 성과·자료(대표·일반 공통) · 나열형(6·11·13·17·19). 밝은 바탕, 사진은 원래 비율
assets/css/closing.css  마무리 · 부록
assets/css/mobile.css   폰·작은 화면 세로 쌓기
assets/js/deck.js       무대 배율, 구역별 점 목차, 진행 막대, 키보드 이동, 주소(#sN)
assets/img/             이미지 (PDF에서 틀 전체를 잘라낸 것. 원본을 받으면 같은 파일명으로 교체)
tests/                  검사 스크립트
.github/workflows/      main에 push하면 GitHub Pages로 배포
```

## 로컬에서 보기

```bash
python3 -m http.server 8000
# http://localhost:8000
```

## 화면 크기별 동작

- 넓은 화면(폭 900px 이상·높이 504px 이상의 가로 화면, 또는 폭 1101px 이상): 장마다 1280×720 무대를 창에 맞춰 비율 유지 확대·축소(배율 0.7 이상), 한 장씩 넘김
- 그 밖(폰, 폰 가로, 태블릿 세로, 작은 창): 무대를 풀고 세로로 쌓아 일반 스크롤. 조건은 `deck.css`·`mobile.css`·`deck.js`에 같은 문자열로 들어 있다
- 인쇄(⌘P / Ctrl+P → PDF로 저장): 한 장 = 한 쪽, 23쪽

## 배치 원칙

- 본문은 머리말과 바닥 표기 사이에서 **세로 가운데**에 둔다. 위로 붙여 아래만 비우지 않고, 바닥 표기와는 40px 넘게 띄운다.
- 나란히 놓인 열은 서로 세로 가운데를 맞춘다(3장 오른쪽 목록, 프로젝트 장의 이야기 블록).
- 프로젝트 장의 배경 · 실행 · 성과 · 기여도는 모든 장에서 **같은 자리(왼쪽 열)·한 열**이다. 오른쪽은 성과 카드 줄 + 자료 줄이고 둘 다 오른쪽 폭을 꽉 채운다.
- 한 줄에 놓는 사진은 자르지 않고, 폭을 비율대로 나눠 **높이를 똑같이** 맞춘다. `<figure style="--r:가로÷세로">`의 `--r`가 그 비율이다.
- 같은 급의 요소는 같은 모양으로 둔다(키워드는 키워드끼리, 소제목·본문 글자 크기 통일).

## 조작

- `↓` `Space` `PageDown` 다음 장, `↑` `Shift+Space` `PageUp` 이전 장, `Home` `End`
- 오른쪽 점 목차는 구역(도입 · 다락 · 카시아 · 메이크프렌즈 · 이디아스포츠 · 마무리 · 부록)마다 간격을 두고, 마우스를 올리면 장 제목이 뜬다.
- 주소 끝 `#s12`처럼 장 번호를 붙여 특정 장을 공유할 수 있다.

## 고치는 법

- **문구·숫자**: `index.html`에서 해당 `id="sN"` 장을 고친다. 프로젝트 장은 `<dl class="story">` 안에 배경 → 실행 → 성과 → 기여도 순서를 지킨다.
- **링크 추가**: `<a class="lnk" href="주소" target="_blank" rel="noopener">↗ 영상 보기</a>`
- **이미지 교체**: `assets/img/`의 같은 파일명으로 덮어쓴다. 가로세로 비율이 달라지면 그 사진의 `--r` 값(가로÷세로)도 고친다. 안 맞으면 `tests/layout.mjs`가 "같은 줄 사진 높이가 다름"으로 알려 준다.
- **장 추가**: `<section class="slide t-양식" id="sN" data-title="…" data-group="…"><div class="stage">…</div></section>`을 넣고, 뒤 장의 번호를 한 칸씩 밀고, `tests/check.mjs`의 장 수·구역 규칙도 맞춘다.

## 검사

```bash
node tests/check.mjs           # 장 구조 · 이야기 블록 순서와 위치 · 내부 메모 · 링크(새 탭) · 이미지 · 글꼴 · 전화번호
node tests/layout.mjs          # 폰 가로 넘침 · 링크 버튼 40px · 쌓기/무대 전환 · 무대 배율 ≥ 0.7
                               # + 무대 배치: 바닥 표기 위 여백, 위아래 여백 균형, 이야기 블록 위치·세로 가운데,
                               #   자료 줄 폭·높이 맞춤, 사진 잘림, 부록 글자 크기·표 머리 (--dump 로 측정값 출력)
tests/shots.sh .out/desk 1440x900      # 장마다 데스크톱 캡처
tests/shots.sh .out/phone 390x844      # 장마다 폰 캡처
tests/print.sh                          # PDF 출력 후 쪽수 확인 (23쪽)
```
