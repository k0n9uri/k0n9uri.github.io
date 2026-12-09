# 홍예선 포트폴리오 사이트 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 마케터 PDF 포트폴리오(20장 + 부록 3장)를 KrongDev 방식의 웹 슬라이드 덱으로 만들어 GitHub Pages에 올린다.

**Architecture:** 빌드 없는 정적 사이트. `index.html`에 23장을 `<section class="slide">`로 두고, 장마다 1280×720 `.stage`를 JS가 창 크기에 맞춰 확대·축소한다. 폭 760px 이하에서는 무대 대신 장별 세로 쌓기 레이아웃, 인쇄에서는 무대 1배·한 장 한 쪽. 점 목차·진행 막대·키보드는 KrongDev `deck.js`를 확장한다.

**Tech Stack:** HTML · CSS · 바닐라 JS, Pretendard·Inter Tight 웹폰트(CDN), GitHub Actions(upload-pages-artifact / deploy-pages), 검증은 Node 스크립트(의존성 없음)와 Chrome headless.

**Spec:** `docs/superpowers/specs/2026-12-09-portfolio-site-design.md`

## Global Constraints

- 글꼴은 `"Pretendard Variable"`(본문·제목)과 `"Inter Tight"`(큰 숫자)만. 둥글고 넓적한 디스플레이 폰트 금지.
- 글자 포인트 색은 `#E1306C` 하나. 글자에 다른 포인트 색 금지, 그라디언트 글자 금지.
- 네온·격자 무늬·빛 번짐·가짜 코드 라벨·이모지 금지.
- 전화번호를 어떤 파일에도 넣지 않는다. 연락처는 `hys9884@naver.com`만.
- 숫자·사실은 원본 PDF(`/Users/geon/.hide/state/attachments/6c22eba6-…-0-홍예선_포트폴리오.pdf`, 텍스트는 스펙과 이 계획에 옮겨 둠)에 있는 것만.
- 프로젝트 장(`is-project`)은 `배경 → 실행 → 성과 → 기여도` 이야기 블록을 같은 컴포넌트로 가진다.
- 바깥 링크는 모두 `target="_blank" rel="noopener"`.
- 커밋·푸시는 사용자가 요청할 때만 한다(전역 지침). 계획의 각 작업 끝은 "검증 통과"로 닫는다.
- `mockups/`는 배포·커밋 대상이 아니다(`.gitignore`).

## Review Focus

1. **폰(390×844)에서 카톡 인앱 브라우저로 열기** → 무대가 0.3배로 쪼그라들지 않고 세로 쌓기로 읽히며, 링크 버튼이 손가락으로 누를 크기(높이 40px 이상). → Task 6 화면 검사에 390×844 캡처 포함.
2. **노트북 1366×768·울트라와이드 2560×1080·브라우저 확대 125%** → 무대가 비율을 지키며 레터박스되고 잘리지 않으며, 점 목차가 내용 위를 덮지 않음. → Task 2 캡처 검사.
3. **`#s12`처럼 특정 장 주소로 공유받아 열기** → 그 장에서 바로, 올바른 배율로 열림. → Task 2 캡처 검사.
4. **Chrome에서 ⌘P → PDF로 저장** → 23쪽, 한 장 한 쪽, 배경색 포함. → Task 6 `tests/print.sh`.
5. **폰트 CDN이 느리거나 막힘** → 대체 글꼴에서도 글자가 상자를 넘치지 않음. → Task 6 `--disable-remote-fonts` 캡처.

---

### Task 1: 저장소 뼈대, 배포, 검사 스크립트

**Files:**
- Create: `.github/workflows/deploy.yml`, `404.html`, `README.md`, `.gitignore`, `.nojekyll`
- Create: `tests/check.mjs`, `tests/shots.sh`, `tests/print.sh`

**Interfaces:**
- Produces: `node tests/check.mjs` — 아래 규칙을 검사해 실패 목록을 출력하고 실패 시 종료 코드 1. `tests/shots.sh <out-dir>` — 장마다 데스크톱(1440×900)·폰(390×844) 캡처. `tests/print.sh` — `index.html`을 PDF로 출력하고 쪽수를 출력.

- [ ] **Step 1: 배포 워크플로·404·README·.gitignore 작성** — KrongDev `deploy.yml`과 같은 build/deploy 2단계(checkout@v7, configure-pages@v6, upload-pages-artifact@v5, deploy-pages@v5), `_site`에 `index.html 404.html assets` 복사. `.gitignore`: `mockups/`, `.DS_Store`. 404는 3초 뒤 `/`로.
- [ ] **Step 2: `tests/check.mjs` 작성** — `index.html`과 `assets/css/*.css`를 정규식으로 읽어 다음을 검사:
  - `section.slide` 정확히 23개, id `s1`…`s23`, 각 `data-title` 있음, `data-group` ∈ `intro|dalock|cassia|makefriends|idea|outro|appendix` 이고 이 순서로만 등장.
  - `is-project` 장 = s5, s7, s8, s9, s10, s12, s14, s15, s16, s18 이고, 각 장의 `.story dt` 텍스트가 정확히 `["배경","실행","성과","기여도"]`.
  - 스펙 5.3의 URL 15개(중복 제거)가 모두 `href`로 존재하고, `http`로 시작하는 모든 `<a>`에 `target="_blank"`와 `rel`에 `noopener`.
  - 저장소 전체(`mockups/`, `docs/` 제외)에 `/01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}/` 없음.
  - `img src`와 CSS `url()`이 가리키는 파일이 모두 존재.
  - CSS `font-family` 값에 `Pretendard`·`Inter Tight`·제네릭(`sans-serif` 등)·`Apple SD Gothic Neo` 외 이름 없음.
- [ ] **Step 3: 실행해서 실패 확인** — `node tests/check.mjs` → `index.html 없음`으로 실패.
- [ ] **Step 4: `tests/shots.sh`, `tests/print.sh` 작성** — Chrome headless(`--virtual-time-budget=20000`)로 `file://…/index.html#sN` 캡처, `--print-to-pdf` 후 `pdfinfo`로 쪽수.

### Task 2: 덱 엔진 (무대 배율·점 목차 묶음·인쇄·폰 전환)

**Files:**
- Create: `assets/css/deck.css`, `assets/js/deck.js`, `index.html`(머리말 + 빈 장 23개 자리)

**Interfaces:**
- Consumes: Task 1 검사 스크립트.
- Produces:
  - 장 마크업: `<section class="slide t-{template}[ is-project][ is-dark]" id="sN" data-title="…" data-group="…"><div class="stage">…</div></section>`. template ∈ `cover|profile|results|how|story|reels|screen|gallery|closing|appendix`.
  - CSS 토큰(`:root`): `--accent:#E1306C; --ink:#111; --sub:#6E6E73; --line:#E6E6E1; --paper:#FAFAF8; --white:#fff; --dark:#0A0A0A; --sans:"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo",sans-serif; --num:"Inter Tight","Pretendard Variable",sans-serif;`
  - 공통 컴포넌트 클래스: `.story`(dl, 이야기 블록 4칸), `.num`(큰 숫자, `<small>`로 단위), `.lnk`(링크 버튼, `↗` 포함), `.eyebrow`(구역 라벨), `.thumb`(이미지 틀).
  - `deck.js`: 창 크기에서 `--scale = min(innerWidth/1280, innerHeight/720)`을 `<html>`에 설정(폭 ≤760px이면 설정 안 함), 점 목차를 `data-group`마다 묶어 구역 사이 간격, KrongDev의 진행 막대·키보드·해시·IntersectionObserver·reduced-motion 유지.

- [ ] **Step 1: `deck.css` 작성** — 데스크톱: `.slide{height:100vh;display:grid;place-items:center;scroll-snap-align:start}`, `.stage{width:1280px;height:720px;transform:scale(var(--scale));}`(레터박스 배경은 장 배경색). `@media (max-width:760px)`: 스냅 끔, `.stage{width:auto;height:auto;transform:none}`. `@media print`: `@page{size:1280px 720px;margin:0}`, 무대 1배, 장마다 `break-after:page`, 점 목차·진행 막대 숨김.
- [ ] **Step 2: `deck.js` 작성** — 위 Interfaces 그대로. 점에 마우스를 올리면 `data-title` 표시.
- [ ] **Step 3: `index.html`에 머리말(lang ko, viewport, 제목 "홍예선 · 마케터 포트폴리오", description, og:title·og:description·og:image=`assets/img/og.png`, 폰트 CDN)과 장 23개 자리 작성** — 그룹: s1–s4 intro, s5–s15 dalock, s16–s17 cassia, s18 makefriends, s19 idea, s20 outro, s21–s23 appendix.
- [ ] **Step 4: 검증** — `node tests/check.mjs`에서 장 수·id·그룹 규칙 통과(나머지 규칙은 아직 실패해도 됨). `tests/shots.sh`로 1440×900, 1366×768, 2560×1080, `#s12` 직접 열기 캡처 → 레터박스·배율·점 목차 위치 눈으로 확인.

### Task 3: 이미지 자산

**Files:**
- Create: `assets/img/*.jpg`, `assets/img/og.png`(Task 4에서), `assets/img/favicon.png`

**Interfaces:**
- Produces: 아래 파일명(모두 JPEG, 원본 페이지 래스터 1800×1012에서 자름). 이미 잘라 둔 `mockups/img/`의 것은 이름만 바꿔 복사.

| 파일 | 출처 | 비고 |
|---|---|---|
| `profile.jpg` | PDF 2쪽 원형 사진 | 정사각 |
| `ooh-subway.jpg`, `ooh-bus.jpg`, `ooh-building.jpg` | 6쪽 | = mockups ooh1–3 |
| `drama-1…4.jpg` | 7쪽 | = drama1–4 (위 흰 띠 제거) |
| `finething-1…4.jpg` | 8쪽 | = q1–4 |
| `pmax-before.jpg`, `pmax-after-1.jpg`, `pmax-after-2.jpg` | 9쪽 | = pmax1–3 |
| `meta-a.jpg`, `meta-b.jpg` | 10쪽 | 오른쪽 주석선·왼쪽 흰 띠 제외 |
| `meta-ad-1…5.jpg` | 11쪽 | = meme1–5 |
| `members-live.jpg`, `members-figma.jpg` | 12쪽 | |
| `promo-1…5.jpg` | 13쪽 | |
| `influencer-guide.jpg`, `influencer-search.jpg`, `influencer-sheet.jpg` | 14쪽 | |
| `seo-genrank.jpg` | 15쪽 | |
| `cassia-landing-top.jpg`, `cassia-landing-compare.jpg`, `cassia-form.jpg`, `cassia-guide.jpg` | 16쪽 | |
| `cassia-insider.jpg`, `cassia-solution.jpg`, `cassia-blog.jpg` | 17쪽 | |
| `makeface-1…4.jpg` | 18쪽 | |
| `kovo-1…3.jpg` | 19쪽 | |
| `appendix-hero.jpg`, `appendix-cards.jpg`, `appendix-compare.jpg` | 첨부 PDF 이미지(pdfimages) | |

- [ ] **Step 1: 잘라서 저장** — `sips -c H W --cropOffset Y X`. 흰 여백·주석선이 들어가지 않게.
- [ ] **Step 2: 검증** — 모든 파일을 한 장의 접촉 시트로 렌더해 눈으로 확인(잘림·띠·흐림).

### Task 4: 도입 4장 (s1 표지 · s2 프로필 · s3 핵심 성과 · s4 일하는 방식)

**Files:**
- Modify: `index.html`(s1–s4), Create: `assets/css/intro.css`

**Interfaces:**
- Consumes: Task 2 토큰·컴포넌트, Task 3 이미지.
- Produces: `assets/img/og.png`(1200×630, 표지 축소판).

- [ ] **Step 1: s1 표지 = 프로필 피드 A** — 참고 `mockups/v4/k1.html`의 `.k1a`. 프로필 원에 `profile.jpg`, 3개 숫자(3.4배 신규 가입 · −72.8% P-Max CPL · 2배 B2B 리드), 소개, 하이라이트 원 5개(각각 s5·s7·s11·s13·s8로 이동하는 `#` 링크), 오른쪽 3×3 피드(타일도 해당 장으로 이동, 4칸에 성과 오버레이).
- [ ] **Step 2: s2 프로필** — 같은 톤. 경력 4곳(기간·팀·직함), 학력, 스킬 3그룹, 활동 3개, 이메일. 사진 포함.
- [ ] **Step 3: s3 핵심 성과 = 인사이트 리포트 A** — 참고 `mockups/v4/k2.html` `.k2a`. 원본 3쪽의 6개 성과(3억 원대, 3.4배, 3.6배, −72.8%, −41%, 2배)를 모두 담는다: 왼쪽 큰 3.4배 + 막대 3개, 오른쪽 목록(3억 원대 포함)과 각 장으로 이동 링크.
- [ ] **Step 4: s4 일하는 방식** — TREND·MAKE·TEST 3단, 각 예시는 해당 장으로 이동하는 `#` 링크.
- [ ] **Step 5: og.png 생성** — s1을 1200×630으로 캡처.
- [ ] **Step 6: 검증** — `tests/shots.sh`로 s1–s4 데스크톱 캡처를 원본 PDF 1–4쪽과 나란히 보고 빠진 사실이 없는지, 포인트 색이 하나인지 확인.

### Task 5: 본문 19장 (s5–s23)

**Files:**
- Modify: `index.html`(s5–s23), Create: `assets/css/story.css`, `assets/css/reels.css`, `assets/css/screen.css`, `assets/css/gallery.css`, `assets/css/closing.css`

**Interfaces:**
- Consumes: Task 2 `.story`·`.num`·`.lnk`, Task 3 이미지.

- [ ] **Step 1: 스토리 양식 s5 옥외광고** — 참고 `mockups/v4/k4.html` `.k4a`. 흐린 `ooh-subway` 배경, 왼쪽 `.story`(배경·실행·성과·기여도, 원본 5쪽 문구), 가운데 스토리 프레임 + 3.4배 스티커, 오른쪽에 성과 숫자 4개(3.4배·2.86%·+84%·100.5%)와 "방문 31% vs 가입 236%" 한 줄.
- [ ] **Step 2: 릴스 양식 s7·s8·s10·s18** — 참고 `.k5a` 배치 + `.k5c`처럼 실행을 단계로. 공통 틀: 왼쪽 큰 세로 영상(대표 편), 오른쪽 제목·큰 숫자·`.story`·편별 썸네일과 `.lnk`. s7 링크 4개, s8 4개(+제작비 169만 원, 유튜브 누적 약 50만 회), s10 A/B 2개(각 CPL), s18은 링크 없음(이미지 4장, 팔로워 1,322명).
- [ ] **Step 3: 화면·이미지 양식 s9·s12·s14·s15·s16** — 왼쪽 `.story`, 오른쪽 자료 영역: s9 전후 비교표(리드 약 6→23건, CPL 197,109→53,568원) + 소재 3장, s12 실제 페이지·Figma 2장 + `↗ 페이지 보기` + `부록 보기`(#s21), s14 문서 3장, s15 GenRank 이미지 + 순위표(1·1·1·2위, AI 답변 29개 중 27개), s16 화면 4장 + 기여도 두 줄(랜딩 50%, 상담 창구 80%).
- [ ] **Step 4: 갤러리 양식 s6·s11·s13·s17·s19** — 참고 `mockups/v4/k3.html` `.k3c`(카드 펼침 + 아래 정렬 정보). s6 매체 사진 3장 + 집행 매체 목록, s11 소재 5장(기여도 100%), s13 프로모션 5장 + 3·5·7월 쿠폰 막대(160·829·362, 합 1,351), s17 3개(링크 3개, 각 성과·기여도 80%), s19 3개(링크 3개, 조회수·기여도 85·95·75%).
- [ ] **Step 5: s20 마무리** — 표지와 짝(사진, 태그라인 "트렌드를 콘텐츠로, 콘텐츠를 성과로 만들겠습니다.", 이메일, 맨 위로 링크).
- [ ] **Step 6: 부록 s21–s23** — 첨부 PDF 1–3쪽(목표·성과·핵심 메시지·기획 전략 3개·흐름 / 섹션별 구성안 표 / 섹션별 카피 원고)을 문서형으로. 이미지 3장 포함.
- [ ] **Step 7: 검증** — `node tests/check.mjs` 전부 통과. `tests/shots.sh` 데스크톱 캡처 19장을 원본 PDF 해당 쪽과 비교(빠진 사실·링크 없음).

### Task 6: 폰 레이아웃 · 인쇄 · 마무리 검수

**Files:**
- Modify: `assets/css/*.css`(각 양식 파일 끝의 `@media (max-width:760px)` 블록), `README.md`

- [ ] **Step 1: 양식별 폰 레이아웃** — 세로 순서: 구역 라벨·제목 → 큰 숫자 → 대표 자료 → `.story` → 썸네일·링크. 무대 고정 크기·절대 위치 해제, 이미지 폭 100%, `.lnk` 높이 ≥ 40px.
- [ ] **Step 2: 검증(폰)** — `tests/shots.sh`의 390×844 캡처 23장을 눈으로 확인(가로 넘침·겹침 없음).
- [ ] **Step 3: 검증(인쇄)** — `tests/print.sh` → `23 pages`. 렌더해 배경색·한 장 한 쪽 확인.
- [ ] **Step 4: 검증(폰트 막힘)** — `--disable-remote-fonts`로 데스크톱 캡처 → 넘침 없음.
- [ ] **Step 5: README** — 구조, 로컬 보기(`python3 -m http.server`), 장 추가 방법, 이미지 교체 방법(같은 파일명), 링크 추가 위치.
- [ ] **Step 6: 최종** — `node tests/check.mjs` 통과 출력 첨부, 사용자에게 로컬 미리보기와 결과 보고. 커밋·푸시는 사용자 요청 시.
