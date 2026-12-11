// 화면 크기별 레이아웃 검사. 크롬 헤드리스로 iframe 안에 덱을 열고 측정한다.  실행: node tests/layout.mjs
// - 폰(390×844): 가로 넘침 없음, 링크 버튼(.lnk) 높이 ≥ 40px, 갤러리 이미지가 칸을 넘지 않음
// - 폰 가로(844×390)·태블릿 세로(768×1024)·좁은 창(899×600): 세로 쌓기
// - 노트북(1366×768)·경계(900×600): 무대 모드, 배율 ≥ 0.7
// - 부록 구역 라벨은 포인트 색, 오른쪽 정렬 아님
// - 폰에서 4~19장 사진이 폭 120px 미만으로 쪼그라들지 않음, 프로젝트 장은 성과 카드 → 이야기 블록 → 자료 순서
// - 4~19장 사진은 틀에 맞춰 잘리지 않음(object-fit: cover로 비율이 달라지면 실패)
// - 무대(1280×720) 배치: 바닥 표기 위 여백, 위아래 여백 균형, 이야기 블록 위치 통일·세로 가운데,
//   자료 줄의 폭·높이 맞춤, 3장 목록 세로 가운데, 부록 글자 크기·표 머리 여백
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, '.out', 'layout');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ACCENT = 'rgb(225, 48, 108)';
mkdirSync(OUT, { recursive: true });

const PROBE = `
setTimeout(() => {
  const w = document.getElementById('f').contentWindow, d = w.document;
  const st = d.querySelector('.stage'), cs = w.getComputedStyle(st);
  const ey = d.querySelector('.ap-hd .eyebrow'), ecs = w.getComputedStyle(ey);
  const r = {
    stacked: cs.position !== 'absolute',
    scale: parseFloat(d.documentElement.style.getPropertyValue('--scale')) || null,
    overflow: d.documentElement.scrollWidth - d.documentElement.clientWidth,
    smallLinks: [...d.querySelectorAll('.lnk')].filter((a) => { const b = a.getBoundingClientRect(); return b.width > 0 && b.height < 40; }).map((a) => a.closest('.slide').id + ':' + Math.round(a.getBoundingClientRect().height)),
    overlap: [...d.querySelectorAll('.gl-row figure, .mat figure')].filter((f) => { const t = f.querySelector('img'); return t && t.getBoundingClientRect().width > f.getBoundingClientRect().width + 1; }).map((f) => f.closest('.slide').id),
    eyebrow: ecs.color + '|' + ecs.textAlign,
    cropped: [...d.querySelectorAll('.slide')].slice(3, 19).flatMap((sl) => [...sl.querySelectorAll('img')].filter((im) => {
      const b = im.getBoundingClientRect(); if (!b.width || !b.height || !im.naturalWidth) return false;
      const nat = im.naturalWidth / im.naturalHeight, box = b.width / b.height;
      return w.getComputedStyle(im).objectFit === 'cover' && Math.abs(nat - box) / nat > 0.03;
    }).map((im) => sl.id + ':' + im.getAttribute('src').split('/').pop())),
    order: [...d.querySelectorAll('.slide.is-project')].filter((sl) => {
      const y = (sel) => { const el = sl.querySelector(sel); return el ? el.getBoundingClientRect().top : null; };
      const k = y('.pj-r > .kpi'), st = y('dl.story'), mt = y('.pj-r > .mat, .pj-r > .mats');
      return !(k < st && (mt === null || st < mt));
    }).map((sl) => sl.id),
    tiny: [...d.querySelectorAll('.slide')].slice(3, 19).flatMap((sl) => [...sl.querySelectorAll('img')].filter((im) => { const b = im.getBoundingClientRect(); return b.width > 0 && b.width < 120; }).map((im) => sl.id + ':' + Math.round(im.getBoundingClientRect().width))),
  };
  document.body.setAttribute('data-r', JSON.stringify(r));
}, 3500);`;

function measure(wd, ht) {
  const probe = join(OUT, `probe-${wd}x${ht}.html`);
  writeFileSync(probe, `<!DOCTYPE html><html><body style="margin:0"><iframe id="f" src="file://${ROOT}/index.html" style="display:block;width:${wd}px;height:${ht}px;border:0"></iframe><script>${PROBE}</script></body></html>`);
  const dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', `--window-size=${wd},${ht + 200}`, '--virtual-time-budget=9000', '--dump-dom', `file://${probe}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const m = dom.match(/data-r="([^"]*)"/);
  if (!m) throw new Error(`${wd}x${ht}: 측정값 없음`);
  return JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
}

const fails = [];
const expect = (cond, msg) => { if (!cond) fails.push(msg); };

const p = measure(390, 844);
expect(p.stacked, '390×844: 세로 쌓기가 아님');
expect(p.overflow <= 0, `390×844: 가로 넘침 ${p.overflow}px`);
expect(p.smallLinks.length === 0, `390×844: 40px 미만 링크 버튼 ${p.smallLinks.length}개 [${p.smallLinks.join(', ')}]`);
expect(p.overlap.length === 0, `390×844: 칸을 넘는 갤러리 이미지 [${p.overlap.join(', ')}]`);
expect(p.tiny.length === 0, `390×844: 폭 120px 미만으로 줄어든 사진 [${p.tiny.join(', ')}]`);
expect(p.order.length === 0, `390×844: 성과 카드 → 이야기 블록 → 자료 순서가 아닌 장 [${p.order.join(', ')}]`);
expect(p.cropped.length === 0, `390×844: 잘린 사진 ${p.cropped.length}장 [${p.cropped.slice(0, 6).join(', ')}…]`);

for (const [wd, ht] of [[844, 390], [768, 1024], [899, 600]]) {
  const r = measure(wd, ht);
  expect(r.stacked, `${wd}×${ht}: 세로 쌓기가 아님 (무대 배율 ${r.scale})`);
}
for (const [wd, ht] of [[1366, 768], [900, 600]]) {
  const r = measure(wd, ht);
  expect(!r.stacked, `${wd}×${ht}: 무대 모드가 아님`);
  expect(r.scale >= 0.7, `${wd}×${ht}: 무대 배율 ${r.scale} < 0.7`);
}
const d = measure(1440, 900);
expect(d.cropped.length === 0, `1440×900: 잘린 사진 ${d.cropped.length}장 [${d.cropped.slice(0, 6).join(', ')}…]`);
const [color, align] = d.eyebrow.split('|');
expect(color === ACCENT, `부록 구역 라벨 색 ${color} (기대 ${ACCENT})`);
expect(align !== 'right', '부록 구역 라벨이 오른쪽 정렬');

// ── 무대 배치 측정 (1280×720, 배율 1): 장마다 무대 기준 좌표로 잰다 ──
const STAGE_PROBE = `
setTimeout(() => {
  const w = document.getElementById('f').contentWindow, d = w.document;
  const st = d.createElement('style'); st.textContent = '.rv{opacity:1!important;transform:none!important;transition:none!important}'; d.head.appendChild(st);
  const out = {};
  for (const sl of d.querySelectorAll('.slide')) {
    const stage = sl.querySelector('.stage'), s = stage.getBoundingClientRect();
    const R = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { t: b.top - s.top, b: b.bottom - s.top, l: b.left - s.left, r: b.right - s.left, w: b.width, h: b.height }; };
    const U = (els) => { const rs = els.map(R).filter((r) => r && r.w && r.h); return rs.length ? { t: Math.min(...rs.map((r) => r.t)), b: Math.max(...rs.map((r) => r.b)), l: Math.min(...rs.map((r) => r.l)), r: Math.max(...rs.map((r) => r.r)) } : null; };
    const name = (el) => el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/).join('.') : '');
    const hd = sl.querySelector('.pj-hd, .rs-hd, .hw-hd, .ap-hd'), fo = sl.querySelector('.folio');
    const all = [...stage.querySelectorAll('*')].filter((el) => !(fo && fo.contains(el)) && !(hd && hd.contains(el)));
    // 눈에 보이는 것: 사진, 글자가 직접 든 요소, 바탕색·테두리가 있는 요소
    const ink = all.filter((el) => {
      const b = el.getBoundingClientRect(); if (!b.width || !b.height) return false;
      if (el.tagName === 'IMG') return true;
      for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) return true;
      const cs = w.getComputedStyle(el);
      if (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') return true;
      return ['Top', 'Bottom', 'Left', 'Right'].some((k) => parseFloat(cs['border' + k + 'Width']) > 0);
    });
    let low = null; for (const el of all) { const r = R(el); if (r.w && r.h && (!low || r.b > low.b)) low = { b: r.b, el: name(el) }; }
    const rows = [...sl.querySelectorAll('.mat, .gl-row, .rep-photos, .rep-eps, .ap-strip')].map((c) => {
      const figs = [...c.children].filter((x) => x.tagName === 'FIGURE');
      return { c: name(c), box: R(c), imgs: figs.map((f) => R(f.querySelector('img'))), figs: figs.map(R), stack: R(c.querySelector(':scope > .stack')) };
    });
    const clipped = [...sl.querySelectorAll('img')].filter((im) => {
      const b = im.getBoundingClientRect(); if (!b.width) return false;
      for (let a = im.parentElement; a && a !== stage; a = a.parentElement) {
        const cs = w.getComputedStyle(a); if (!/hidden|clip/.test(cs.overflowX + cs.overflowY)) continue;
        const ab = a.getBoundingClientRect();
        if (b.top < ab.top - 1.5 || b.bottom > ab.bottom + 1.5 || b.left < ab.left - 1.5 || b.right > ab.right + 1.5) return true;
      }
      const nat = im.naturalWidth / im.naturalHeight, box = b.width / b.height;
      return w.getComputedStyle(im).objectFit === 'cover' && Math.abs(nat - box) / nat > 0.03;
    }).map((im) => im.getAttribute('src').split('/').pop());
    const fs = (sel) => [...new Set([...sl.querySelectorAll(sel)].map((el) => w.getComputedStyle(el).fontSize))];
    const th = sl.querySelector('.ap-table th'), thcs = th && w.getComputedStyle(th);
    out[sl.id] = {
      hd: R(hd), folio: R(fo), content: U(ink), low,
      story: R(sl.querySelector('dl.story')), storyCols: (() => { const el = sl.querySelector('dl.story'); return el ? w.getComputedStyle(el).gridTemplateColumns.split(' ').length : 0; })(),
      left: R(sl.querySelector('.pj-l')), right: R(sl.querySelector('.pj-r')), kpi: R(sl.querySelector('.pj-r .kpi')), sum: R(sl.querySelector('.pj-r .sum')),
      rows, clipped,
      rsLeft: U([...sl.querySelectorAll('.rs-hero, .rs-chart, .rs-chart-l')]), rsList: R(sl.querySelector('.rs-list')),
      apH3: fs('.ap-plan h3'), apP: fs('.ap-plan p:not(.msg)'), thPad: thcs ? [thcs.paddingTop, thcs.paddingBottom] : null,
    };
  }
  document.body.setAttribute('data-r', JSON.stringify(out));
}, 3500);`;

function measureStage() {
  const probe = join(OUT, 'probe-stage.html');
  writeFileSync(probe, `<!DOCTYPE html><html><body style="margin:0"><iframe id="f" src="file://${ROOT}/index.html" style="display:block;width:1280px;height:720px;border:0"></iframe><script>${STAGE_PROBE}</script></body></html>`);
  const dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', '--window-size=1280,920', '--virtual-time-budget=9000', '--dump-dom', `file://${probe}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
  const m = dom.match(/data-r="([^"]*)"/);
  if (!m) throw new Error('무대 배치: 측정값 없음');
  return JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
}

const S = measureStage();
if (process.argv.includes('--dump')) console.log(JSON.stringify(S, null, 1));
const cy = (r) => (r.t + r.b) / 2;
const f1 = (x) => Math.round(x * 10) / 10;
const PROJECT = [5, 7, 8, 9, 10, 12, 14, 15, 16, 18];
const BODY = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23]; // 머리말 + 본문 + 바닥 표기로 된 장
const FOLIO_GAP = 40;   // 본문과 바닥 표기 사이 최소 여백
const BALANCE = 24;     // 머리말 아래 여백과 바닥 표기 위 여백의 허용 차이

// 바닥 표기 위 여백: 어떤 요소도 바닥 표기 40px 안쪽으로 내려오지 않는다
for (const [id, m] of Object.entries(S)) {
  if (!m.folio || !m.low) continue;
  const gap = m.folio.t - m.low.b;
  expect(gap >= FOLIO_GAP, `${id}: 바닥 표기 위 여백 ${f1(gap)}px < ${FOLIO_GAP}px (${m.low.el})`);
}
// 위아래 여백 균형: 본문이 위로 붙어 아래만 비는 일이 없다
for (const n of BODY) {
  const m = S['s' + n]; if (!m || !m.hd || !m.folio || !m.content) { fails.push(`s${n}: 머리말·본문·바닥 표기 측정 실패`); continue; }
  const top = m.content.t - m.hd.b, bottom = m.folio.t - m.content.b;
  expect(Math.abs(top - bottom) <= BALANCE, `s${n}: 위 여백 ${f1(top)}px · 아래 여백 ${f1(bottom)}px (차이 ${BALANCE}px 초과)`);
}
// 이야기 블록: 한 열, 모든 프로젝트 장에서 같은 자리, 오른쪽 영역 기준 세로 가운데
const ref = S.s8 && S.s8.story;
for (const n of PROJECT) {
  const m = S['s' + n];
  if (!m || !m.story || !m.left || !m.right) { fails.push(`s${n}: 이야기 블록(.pj-l)·자료 영역(.pj-r) 없음`); continue; }
  expect(m.storyCols === 1, `s${n}: 이야기 블록이 ${m.storyCols}열 (배경·실행·성과·기여도는 한 열)`);
  expect(Math.abs(cy(m.story) - cy(m.right)) <= 3, `s${n}: 이야기 블록 세로 중심 ${f1(cy(m.story))} ≠ 오른쪽 영역 중심 ${f1(cy(m.right))}`);
  if (ref) {
    expect(Math.abs(m.story.l - ref.l) <= 1 && Math.abs(m.story.w - ref.w) <= 1, `s${n}: 이야기 블록 가로 위치 ${f1(m.story.l)}/${f1(m.story.w)} (s8은 ${f1(ref.l)}/${f1(ref.w)})`);
    expect(Math.abs(cy(m.story) - cy(ref)) <= 3, `s${n}: 이야기 블록 세로 중심 ${f1(cy(m.story))} (s8은 ${f1(cy(ref))})`);
  }
  if (m.kpi) expect(Math.abs(m.kpi.l - m.right.l) <= 1.5 && Math.abs(m.kpi.r - m.right.r) <= 1.5, `s${n}: 성과 카드 줄이 오른쪽 영역 폭과 다름`);
  for (const row of m.rows.filter((r) => r.c.startsWith('div.mat'))) {
    expect(Math.abs(row.box.l - m.right.l) <= 1.5 && Math.abs(row.box.r - m.right.r) <= 1.5, `s${n}: 자료 줄이 오른쪽 영역 폭과 다름`);
    const lastR = Math.max(...row.figs.map((f) => f.r), row.stack ? row.stack.r : 0);
    if (!/\b(ab|rk)\b/.test(row.c.replace(/\./g, ' '))) expect(Math.abs(lastR - m.right.r) <= 1.5, `s${n}: 자료 줄 오른쪽 끝 ${f1(lastR)} ≠ 영역 끝 ${f1(m.right.r)}`);
  }
}
// 자료 줄: 같은 줄에 놓인 사진은 위·아래가 맞는다 (4~19장)
for (let n = 4; n <= 19; n++) {
  const m = S['s' + n]; if (!m) continue;
  for (const row of m.rows) {
    const groups = [];
    for (const im of row.imgs.filter(Boolean)) { const g = groups.find((x) => Math.abs(x[0].t - im.t) <= 4); if (g) g.push(im); else groups.push([im]); }
    for (const g of groups) {
      const hs = g.map((im) => im.h);
      expect(Math.max(...hs) - Math.min(...hs) <= 1.5, `s${n}: 같은 줄 사진 높이가 다름 [${hs.map(f1).join(', ')}] (${row.c})`);
    }
    if (row.stack && row.figs.length) {
      expect(Math.abs(row.stack.t - row.figs[0].t) <= 2 && Math.abs(row.stack.b - Math.max(...row.figs.map((f) => f.b))) <= 2, `s${n}: 겹쳐 놓은 사진 묶음과 옆 사진의 위·아래가 안 맞음 (${f1(row.stack.t)}–${f1(row.stack.b)} / ${f1(row.figs[0].t)}–${f1(Math.max(...row.figs.map((f) => f.b)))})`);
    }
  }
}
// 사진 잘림 없음 (4~19장, 부록)
for (const n of [...Array(16).keys()].map((i) => i + 4).concat([21, 22, 23])) {
  const m = S['s' + n]; if (m) expect(m.clipped.length === 0, `s${n}: 잘린 사진 [${m.clipped.join(', ')}]`);
}
// 3장: 오른쪽 목록은 왼쪽 열 전체 기준 세로 가운데
if (S.s3 && S.s3.rsLeft && S.s3.rsList) expect(Math.abs(cy(S.s3.rsList) - cy(S.s3.rsLeft)) <= 3, `s3: 목록 세로 중심 ${f1(cy(S.s3.rsList))} ≠ 왼쪽 열 중심 ${f1(cy(S.s3.rsLeft))}`);
else fails.push('s3: 왼쪽 열·목록 측정 실패');
// 5장: 요약(결론)은 성과 카드 아래, 오른쪽 영역 맨 끝에 같은 폭으로
if (S.s5 && S.s5.sum && S.s5.kpi && S.s5.right) {
  const m = S.s5;
  expect(m.sum.t >= m.kpi.b && Math.abs(m.sum.b - m.right.b) <= 1.5, 's5: 요약이 오른쪽 영역 맨 아래가 아님');
  expect(Math.abs(m.sum.l - m.right.l) <= 1.5 && Math.abs(m.sum.r - m.right.r) <= 1.5, 's5: 요약 폭이 성과 카드 줄과 다름');
} else fails.push('s5: 요약(.sum) 없음');
// 부록 1: 같은 급의 소제목·본문은 같은 크기 / 부록 2: 표 머리 위아래 여백 같음
if (S.s21) {
  expect(S.s21.apH3.length === 1, `s21: 소제목 글자 크기가 여러 가지 [${S.s21.apH3.join(', ')}]`);
  expect(S.s21.apP.length === 1, `s21: 본문 글자 크기가 여러 가지 [${S.s21.apP.join(', ')}]`);
}
if (S.s22 && S.s22.thPad) expect(S.s22.thPad[0] === S.s22.thPad[1] && parseFloat(S.s22.thPad[0]) > 0, `s22: 표 머리 위·아래 여백 ${S.s22.thPad.join(' / ')}`);
else fails.push('s22: 표 머리 측정 실패');

rmSync(OUT, { recursive: true, force: true });
if (fails.length) {
  console.log(`layout: FAIL ${fails.length}건`);
  for (const f of fails) console.log('  - ' + f);
  process.exit(1);
}
console.log('layout: PASS (폰 넘침·버튼 크기·갤러리 · 쌓기/무대 전환 · 부록 라벨 · 무대 배치)');
