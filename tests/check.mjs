// 포트폴리오 덱 정적 검사. 의존성 없음.  실행: node tests/check.mjs
// 실패 항목을 모두 출력하고, 하나라도 있으면 종료 코드 1.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fails = [];
const fail = (msg) => fails.push(msg);

const SLIDE_COUNT = 23;
const GROUPS = ['intro', 'dalock', 'cassia', 'makefriends', 'idea', 'outro', 'appendix'];
// 장 번호 → 구역 (스펙 5.1)
const GROUP_OF = (n) => (n <= 4 ? 'intro' : n <= 15 ? 'dalock' : n <= 17 ? 'cassia' : n === 18 ? 'makefriends' : n === 19 ? 'idea' : n === 20 ? 'outro' : 'appendix');
const PROJECT_SLIDES = [5, 7, 8, 9, 10, 12, 14, 15, 16, 18];
const STORY_ORDER = ['배경', '실행', '성과', '기여도'];
// 스펙 5.3 — PDF에서 추출한 링크 (중복 제거 15개)
const REQUIRED_URLS = [
  'https://youtube.com/shorts/OgupDBKQG1c',
  'https://youtube.com/shorts/UuTexP6C9JM',
  'https://youtube.com/shorts/7Mf3Ljl_yHM',
  'https://www.instagram.com/reel/DfETzjsMkGA/',
  'https://youtube.com/shorts/hinFIye_Org',
  'https://youtube.com/shorts/vlscN5YoKeU',
  'https://youtube.com/shorts/UBpzHjGjBeQ',
  'https://youtube.com/shorts/4MW-86zUALs',
  'https://dalock.kr/members',
  'https://youtu.be/VCBAccF9GJQ',
  'https://www.lavarwave.co.kr/blog?category=job',
  'https://www.lavarwave.co.kr/blog/news/insight/%EC%88%AB%EC%9E%90%EB%A1%9C-%EB%B3%B4%EB%8A%94-%EB%9D%BC%EB%B0%94%EC%9B%A8%EC%9D%B4%EB%B8%8C-106',
  'https://youtu.be/qTaRN-iciIY',
  'https://youtu.be/OE3DK1-NbYo',
  'https://youtu.be/eAttuJ-jT00',
];
const ALLOWED_FONTS = new Set(['pretendard variable', 'pretendard', 'inter tight', 'apple sd gothic neo', '-apple-system', 'blinkmacsystemfont', 'system-ui', 'sans-serif', 'serif', 'monospace', 'inherit']);
const PHONE = /01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}/;
const SKIP_DIRS = new Set(['.git', 'mockups', 'docs', '.superpowers', 'node_modules', '.out']);
const TEXT_EXT = new Set(['.html', '.css', '.js', '.mjs', '.md', '.yml', '.yaml', '.json', '.txt', '.sh']);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const indexPath = join(ROOT, 'index.html');
if (!existsSync(indexPath)) {
  fail('index.html 없음');
} else {
  const html = readFileSync(indexPath, 'utf8');

  // ── 장 구조 ──
  const opens = [...html.matchAll(/<section\b([^>]*)>/g)].filter((m) => /class="[^"]*\bslide\b/.test(m[1]));
  if (opens.length !== SLIDE_COUNT) fail(`장 수 ${opens.length} (기대 ${SLIDE_COUNT})`);
  const attr = (s, name) => (s.match(new RegExp(`\\b${name}="([^"]*)"`)) || [])[1];
  const bodies = opens.map((m, i) => html.slice(m.index, i + 1 < opens.length ? opens[i + 1].index : html.length));
  const projects = [];
  opens.forEach((m, i) => {
    const n = i + 1;
    const a = m[1];
    if (attr(a, 'id') !== `s${n}`) fail(`${n}번째 장 id="${attr(a, 'id')}" (기대 s${n})`);
    if (!attr(a, 'data-title')) fail(`s${n}: data-title 없음`);
    const g = attr(a, 'data-group');
    if (!GROUPS.includes(g)) fail(`s${n}: data-group="${g}" 허용 목록 밖`);
    else if (g !== GROUP_OF(n)) fail(`s${n}: data-group="${g}" (기대 ${GROUP_OF(n)})`);
    if (/\bis-project\b/.test(attr(a, 'class'))) projects.push(n);
  });
  // 양식 통일: 대표 프로젝트 / 일반 프로젝트 / 나열형, 검정 배경 금지
  const TEMPLATE_OF = { 5: 't-rep', 6: 't-rep', 7: 't-rep', 8: 't-proj', 9: 't-proj', 10: 't-proj', 12: 't-proj', 14: 't-proj', 15: 't-proj', 16: 't-proj', 18: 't-proj', 11: 't-gal', 13: 't-gal', 17: 't-gal', 19: 't-gal' };
  opens.forEach((m, i) => {
    const n = i + 1, cls = attr(m[1], 'class') || '';
    if (/\bis-dark\b/.test(cls)) fail(`s${n}: 검정 배경(is-dark) 금지`);
    if (TEMPLATE_OF[n] && !new RegExp(`\\b${TEMPLATE_OF[n]}\\b`).test(cls)) fail(`s${n}: 양식 ${TEMPLATE_OF[n]} 아님 (class="${cls}")`);
  });
  // 부록 본문 속 큰 숫자 금지
  for (const n of [21, 22, 23]) if (bodies[n - 1] && /class="num\b/.test(bodies[n - 1])) fail(`s${n}: 부록 본문에 큰 숫자(.num)`);
  if (opens.length) {
    const exp = PROJECT_SLIDES.join(',');
    if (projects.join(',') !== exp) fail(`is-project 장 [${projects}] (기대 [${exp}])`);
    for (const n of PROJECT_SLIDES) {
      const body = bodies[n - 1];
      if (!body) continue;
      const dl = body.match(/<dl\b[^>]*class="[^"]*\bstory\b[^"]*"[^>]*>([\s\S]*?)<\/dl>/);
      if (!dl) { fail(`s${n}: 이야기 블록(dl.story) 없음`); continue; }
      const dts = [...dl[1].matchAll(/<dt\b[^>]*>([\s\S]*?)<\/dt>/g)].map((d) => d[1].replace(/<[^>]+>/g, '').trim());
      if (dts.join('|') !== STORY_ORDER.join('|')) fail(`s${n}: 이야기 블록 순서 [${dts}] (기대 [${STORY_ORDER}])`);
      // 이야기 블록은 모든 프로젝트 장에서 같은 자리(.pj-body 안 왼쪽 열 .pj-l)에, 한 열로 둔다
      if (!/<div class="pj-body">\s*<div class="pj-l[^"]*">\s*<dl class="story">/.test(body)) fail(`s${n}: 이야기 블록이 왼쪽 열(.pj-body > .pj-l > dl.story)에 없음`);
    }
    if (/class="story [^"]*grid2/.test(html)) fail('이야기 블록을 두 열(grid2)로 나눔');
    // 6장: 집행 매체는 키워드 줄 하나로만, 줄글 설명은 사진 앞 머리 설명으로
    const s6 = bodies[5] || '';
    if (/rep-media/.test(s6)) fail('s6: 집행 매체 키워드 옆에 줄글을 나란히 둠(.rep-media)');
    const iDesc = s6.indexOf('class="gl-desc"'), iFig = s6.indexOf('<figure');
    if (iDesc < 0 || iFig < 0 || iDesc > iFig) fail('s6: 줄글 설명(.gl-desc)이 사진 앞에 없음');
    const ft = s6.match(/<div class="gl-ft[^"]*">([\s\S]*?)<\/div>\s*<\/div>/);
    if (!ft) fail('s6: 집행 매체 줄(.gl-ft) 없음'); else if (/<p\b/.test(ft[1])) fail('s6: 집행 매체 줄 안에 줄글(<p>)');
  }

  // ── 방문자에게 보이는 내부 메모 금지 ──
  for (const memo of ['이미지 없음', 'TODO', 'TBD']) if (html.includes(memo)) fail(`내부 메모가 화면에 보임: "${memo}"`);
  for (const x of ['같은 장 묶음', '같은 회사:', '같은 방식:']) if (html.includes(x)) fail(`다른 장으로 엮는 문구: "${x}"`);

  // ── 링크 ──
  const hrefs = new Set([...html.matchAll(/\bhref="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&')));
  for (const u of REQUIRED_URLS) if (!hrefs.has(u)) fail(`링크 없음: ${u}`);
  for (const m of html.matchAll(/<a\b([^>]*)>/g)) {
    const href = attr(m[1], 'href') || '';
    if (!/^https?:/.test(href)) continue;
    if (attr(m[1], 'target') !== '_blank') fail(`새 탭 아님: ${href}`);
    if (!/\bnoopener\b/.test(attr(m[1], 'rel') || '')) fail(`rel noopener 없음: ${href}`);
  }

  // ── 이미지 경로 ──
  for (const m of html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)) {
    if (/^(https?:|data:)/.test(m[1])) continue;
    if (!existsSync(join(ROOT, m[1]))) fail(`이미지 없음: ${m[1]}`);
  }
  const og = (html.match(/property="og:image"\s+content="([^"]+)"/) || [])[1];
  if (!og) fail('og:image 없음');
  else if (og.startsWith('https://k0n9uri.github.io/') && !existsSync(join(ROOT, og.replace('https://k0n9uri.github.io/', '')))) fail(`og:image 파일 없음: ${og}`);
}

// ── CSS: url(), font-family ──
const files = existsSync(ROOT) ? walk(ROOT) : [];
for (const f of files.filter((p) => ['.css', '.html'].includes(extname(p)))) {
  const src = readFileSync(f, 'utf8');
  const rel = relative(ROOT, f);
  for (const m of src.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) {
    const u = m[1];
    if (/^(https?:|data:|#)/.test(u)) continue;
    if (!existsSync(resolve(dirname(f), u))) fail(`${rel}: url() 파일 없음 ${u}`);
  }
  for (const m of src.matchAll(/font(?:-family)?\s*:\s*([^;}"]*(?:"[^"]*"[^;}"]*)*)[;}]/g)) {
    for (const q of m[1].matchAll(/["']([^"']+)["']/g)) {
      if (!ALLOWED_FONTS.has(q[1].toLowerCase())) fail(`${rel}: 허용하지 않은 글꼴 "${q[1]}"`);
    }
  }
}

// ── 전화번호 ──
for (const f of files.filter((p) => TEXT_EXT.has(extname(p)))) {
  if (f === fileURLToPath(import.meta.url)) continue;
  const src = readFileSync(f, 'utf8');
  if (PHONE.test(src)) fail(`전화번호 패턴 발견: ${relative(ROOT, f)}`);
}

if (fails.length) {
  console.log(`check: FAIL ${fails.length}건`);
  for (const f of fails) console.log('  - ' + f);
  process.exit(1);
}
console.log('check: PASS (장 구조 · 이야기 블록 위치 · 내부 메모 · 링크 · 이미지 · 글꼴 · 전화번호)');
