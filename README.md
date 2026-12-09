# k0n9uri.github.io

마케터 홍예선의 포트폴리오. https://k0n9uri.github.io

한 화면에 한 장씩, PPT처럼 아래로 넘기는 정적 웹 슬라이드다(KrongDev.github.io와 같은 방식). 빌드 도구와 의존성 없이 HTML · CSS · JS만 쓴다.

## 구조

```
index.html              23장 전부 (<section class="slide" id="sN" data-title data-group>)
404.html                없는 주소 → 3초 뒤 첫 화면
assets/css/deck.css     디자인 토큰, 무대(1280×720) 배율, 점 목차·진행 막대, 공통 컴포넌트, 인쇄
assets/css/intro.css    도입 4장 (표지 · 프로필 · 핵심 성과 · 일하는 방식)
assets/css/story.css    스토리 양식 (옥외광고)
assets/css/reels.css    릴스 양식 (AI 드라마 · 파인땡Q · Meta A/B · 메이크페이스)
assets/css/screen.css   화면·이미지 양식 (P-Max · 멤버스 · 인플루언서 · SEO · 카시아 랜딩)
assets/css/gallery.css  갤러리 양식 (집행 매체 · Meta 소재 · 프로모션 · 카시아 콘텐츠 · KOVO)
assets/css/closing.css  마무리 · 부록
assets/css/mobile.css   폰·작은 화면 세로 쌓기
assets/js/deck.js       무대 배율, 구역별 점 목차, 진행 막대, 키보드 이동, 주소(#sN)
assets/img/             이미지 (PDF에서 잘라낸 것. 원본을 받으면 같은 파일명으로 교체)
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

## 조작

- `↓` `Space` `PageDown` 다음 장, `↑` `Shift+Space` `PageUp` 이전 장, `Home` `End`
- 오른쪽 점 목차는 구역(도입 · 다락 · 카시아 · 메이크프렌즈 · 이디아스포츠 · 마무리 · 부록)마다 간격을 두고, 마우스를 올리면 장 제목이 뜬다.
- 주소 끝 `#s12`처럼 장 번호를 붙여 특정 장을 공유할 수 있다.

## 고치는 법

- **문구·숫자**: `index.html`에서 해당 `id="sN"` 장을 고친다. 프로젝트 장은 `<dl class="story">` 안에 배경 → 실행 → 성과 → 기여도 순서를 지킨다.
- **링크 추가**: `<a class="lnk" href="주소" target="_blank" rel="noopener">↗ 영상 보기</a>`
- **이미지 교체**: `assets/img/`의 같은 파일명으로 덮어쓴다.
- **장 추가**: `<section class="slide t-양식" id="sN" data-title="…" data-group="…"><div class="stage">…</div></section>`을 넣고, 뒤 장의 번호를 한 칸씩 밀고, `tests/check.mjs`의 장 수·구역 규칙도 맞춘다.

## 검사

```bash
node tests/check.mjs           # 장 구조 · 이야기 블록 순서 · 내부 메모 · 링크(새 탭) · 이미지 · 글꼴 · 전화번호
node tests/layout.mjs          # 폰 가로 넘침 · 링크 버튼 40px · 갤러리 겹침 · 쌓기/무대 전환 · 무대 배율 ≥ 0.7
tests/shots.sh .out/desk 1440x900      # 장마다 데스크톱 캡처
tests/shots.sh .out/phone 390x844      # 장마다 폰 캡처
tests/print.sh                          # PDF 출력 후 쪽수 확인 (23쪽)
```
