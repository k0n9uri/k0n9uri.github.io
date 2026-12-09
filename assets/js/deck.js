// 덱 작동: 무대 배율, 구역별로 묶은 점 목차, 진행 막대, 키보드(↑↓ · Space · PageUp/Down · Home/End), 주소(#sN)
(function () {
  const root = document.documentElement;
  root.classList.add('js');

  const slides = Array.from(document.querySelectorAll('.slide'));
  if (!slides.length) return;
  const total = slides.length;
  const pad = (n) => String(n).padStart(2, '0');

  // ── 무대 배율: 1280×720을 창에 맞춘다. 배율이 0.7 아래로 내려갈 화면은 CSS와 같은 조건으로 세로 쌓기 ──
  const phone = matchMedia('screen and (max-width: 899px), screen and (max-height: 503px), screen and (orientation: portrait) and (max-width: 1100px)');
  function fit() {
    if (phone.matches) { root.style.removeProperty('--scale'); return; }
    const s = Math.min(innerWidth / 1280, innerHeight / 720);
    root.style.setProperty('--scale', s.toFixed(4));
  }
  addEventListener('resize', fit);
  phone.addEventListener('change', fit);
  fit();

  // ── 점 목차: data-group이 바뀌는 곳에 간격 ──
  const dots = document.createElement('nav');
  dots.className = 'dots';
  dots.setAttribute('aria-label', '슬라이드 목차');
  let prevGroup = null;
  slides.forEach((slide, i) => {
    if (prevGroup !== null && slide.dataset.group !== prevGroup) {
      const gap = document.createElement('i');
      gap.className = 'gap';
      dots.appendChild(gap);
    }
    prevGroup = slide.dataset.group;
    const a = document.createElement('a');
    a.href = '#' + slide.id;
    a.setAttribute('aria-label', (i + 1) + '. ' + (slide.dataset.title || ''));
    const tip = document.createElement('span');
    tip.textContent = pad(i + 1) + '  ' + (slide.dataset.title || '');
    a.appendChild(tip);
    dots.appendChild(a);
  });
  document.body.appendChild(dots);
  const dotLinks = Array.from(dots.querySelectorAll('a'));

  const progress = document.createElement('div');
  progress.className = 'progress';
  document.body.appendChild(progress);

  let current = -1;
  function setCurrent(i) {
    if (i === current) return;
    current = i;
    dotLinks.forEach((a, k) => a.classList.toggle('is-current', k === i));
    progress.style.width = ((i + 1) / total) * 100 + '%';
    document.body.classList.toggle('on-dark', slides[i].classList.contains('is-dark'));
    if (history.replaceState) history.replaceState(null, '', '#' + slides[i].id);
  }

  // 지금 장: 위쪽 40% 선을 지난 마지막 장 (폰처럼 장이 화면보다 길어도 맞게 잡힌다)
  function track() {
    const line = innerHeight * 0.4;
    let k = 0;
    for (let i = 0; i < total; i++) if (slides[i].getBoundingClientRect().top <= line) k = i;
    setCurrent(k);
  }
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; track(); });
  }, { passive: true });

  // 등장 효과
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add('is-visible'); });
  }, { threshold: 0.15 });
  slides.forEach((s) => io.observe(s));

  // ── 이동 ──
  const smooth = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
  let target = 0;
  let moving = false;
  let settleTimer = 0;
  function settleSoon() {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => { moving = false; }, 140);
  }
  addEventListener('scroll', () => { if (moving) settleSoon(); }, { passive: true });
  addEventListener('scrollend', () => { clearTimeout(settleTimer); moving = false; });

  function go(i) {
    const k = Math.max(0, Math.min(total - 1, i));
    if (moving && k === target) return;
    target = k;
    moving = true;
    settleSoon();
    slides[k].scrollIntoView({ behavior: smooth(), block: 'start' });
  }

  // 점 목차와 본문 안의 #sN 링크는 부드럽게 이동
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#s"]');
    if (!a) return;
    const k = slides.findIndex((s) => '#' + s.id === a.getAttribute('href'));
    if (k < 0) return;
    e.preventDefault();
    go(k);
  });

  // 화면보다 긴 장(폰) 안에서는 키보드로 먼저 스크롤한다
  function canScrollWithin(dir) {
    const r = slides[current].getBoundingClientRect();
    const vh = innerHeight;
    return dir > 0 ? r.top <= 2 && r.bottom - vh > 8 : r.top < -8 && r.bottom >= vh - 2;
  }

  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) return;
    let dir = 0;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) dir = 1;
    else if (e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) dir = -1;
    else if (e.key === 'Home') { e.preventDefault(); go(0); return; }
    else if (e.key === 'End') { e.preventDefault(); go(total - 1); return; }
    if (!dir) return;
    if (!moving && canScrollWithin(dir)) return;
    e.preventDefault();
    if (moving && e.repeat) return;
    go((moving ? target : current) + dir);
  });

  // 처음 들어왔을 때 주소의 #sN으로
  const start = slides.findIndex((s) => '#' + s.id === location.hash);
  if (start > 0) slides[start].scrollIntoView({ block: 'start' });
  track();
  if (current < 0) setCurrent(Math.max(0, start));
})();
