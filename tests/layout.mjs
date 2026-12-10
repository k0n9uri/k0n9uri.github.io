// 화면 크기별 레이아웃 검사. 크롬 헤드리스로 iframe 안에 덱을 열고 측정한다.  실행: node tests/layout.mjs
// - 폰(390×844): 가로 넘침 없음, 링크 버튼(.lnk) 높이 ≥ 40px, 갤러리 이미지가 칸을 넘지 않음
// - 폰 가로(844×390)·태블릿 세로(768×1024)·좁은 창(899×600): 세로 쌓기
// - 노트북(1366×768)·경계(900×600): 무대 모드, 배율 ≥ 0.7
// - 부록 구역 라벨은 포인트 색, 오른쪽 정렬 아님
// - 폰에서 4~19장 사진이 폭 120px 미만으로 쪼그라들지 않음
// - 4~19장 사진은 틀에 맞춰 잘리지 않음(object-fit: cover로 비율이 달라지면 실패)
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
    overlap: [...d.querySelectorAll('.gl-row figure')].filter((f) => { const t = f.querySelector('.thumb'); return t && t.getBoundingClientRect().width > f.getBoundingClientRect().width + 1; }).map((f) => f.closest('.slide').id),
    eyebrow: ecs.color + '|' + ecs.textAlign,
    cropped: [...d.querySelectorAll('.slide')].slice(3, 19).flatMap((sl) => [...sl.querySelectorAll('img')].filter((im) => {
      const b = im.getBoundingClientRect(); if (!b.width || !b.height || !im.naturalWidth) return false;
      const nat = im.naturalWidth / im.naturalHeight, box = b.width / b.height;
      return w.getComputedStyle(im).objectFit === 'cover' && Math.abs(nat - box) / nat > 0.03;
    }).map((im) => sl.id + ':' + im.getAttribute('src').split('/').pop())),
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

rmSync(OUT, { recursive: true, force: true });
if (fails.length) {
  console.log(`layout: FAIL ${fails.length}건`);
  for (const f of fails) console.log('  - ' + f);
  process.exit(1);
}
console.log('layout: PASS (폰 넘침·버튼 크기·갤러리 · 쌓기/무대 전환 · 부록 라벨)');
