(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('ready')));

  // Guangzhou clock
  const clock = $('#clock');
  const tick = () => {
    clock.textContent = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
  };
  tick(); setInterval(tick, 15000);

  // Menu
  const btn = $('.menu-btn'), nav = $('#nav');
  const setMenu = open => {
    btn.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
    $('.sr', btn).textContent = open ? '关闭菜单' : '打开菜单';
  };
  btn.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));
  $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); btn.focus(); } });

  // Scroll state: progress bar, header surface, current section
  const head = $('.head'), bar = $('.progress');
  const dark = [$('#fluxion'), $('.foot')];
  const navLinks = $$('.nav a');
  const sections = navLinks.map(a => $(a.getAttribute('href')));
  const idx = $$('.prod-index a');
  const prods = $$('.prod');
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = scrollY, h = root.scrollHeight - innerHeight;
    bar.style.setProperty('--p', h > 0 ? (y / h).toFixed(4) : 0);
    head.classList.toggle('scrolled', y > 40);
    const probe = 34;
    head.classList.toggle('on-dark', dark.some(el => { const r = el.getBoundingClientRect(); return r.top <= probe && r.bottom > probe; }));
    const mid = innerHeight * 0.4;
    let cur = -1;
    sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top <= mid) cur = i; });
    navLinks.forEach((a, i) => a.classList.toggle('cur', i === cur));
    let p = null;
    prods.forEach(el => { const r = el.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) p = el.dataset.p; });
    idx.forEach(a => a.classList.toggle('cur', a.dataset.p === p));
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // Reveal on view
  const revealTargets = $$('.sec-head, .prod-index, .prod-copy, .stage, .services li, .about-copy, .flx-head, .orbit, .flx-col, .contact .wrap > *');
  revealTargets.forEach((el, i) => { el.classList.add('rv'); el.style.transitionDelay = (el.matches('.services li') ? (i % 4) * 70 : 0) + 'ms'; });
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    e.target.dispatchEvent(new CustomEvent('enter'));
    io.unobserve(e.target);
  }), { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
  revealTargets.forEach(el => io.observe(el));

  // ClerkBox: play the tool loop once when it enters view
  const clerkStage = $('.stage-clerk');
  const logItems = $$('#clerk-log li');
  const playLog = () => {
    if (reduced) { logItems.forEach(li => li.classList.add('show')); return; }
    logItems.forEach((li, i) => setTimeout(() => li.classList.add('show'), 250 + i * 520));
  };
  if (clerkStage) clerkStage.addEventListener('enter', playLog, { once: true });

  // Joule: plan switcher. Figures come from Joule's pricing page.
  const PLANS = {
    lite: { price: '约 $1.3', win: '$1.5', week: '$4', quota: '$8', conc: '3', kp: '27', kpc: '$2', glm: '46', glmc: '$2', ds: '482', dsc: '$8', k2: '58', k2c: '$4' },
    plus: { price: '约 $5.6', win: '$10', week: '$25', quota: '$50', conc: '5', kp: '181', kpc: '$12', glm: '307', glmc: '$12', ds: '3,217', dsc: '$50', k2: '392', k2c: '$25' },
    pro:  { price: '约 $19', win: '$30', week: '$75', quota: '$150', conc: '10', kp: '543', kpc: '$37', glm: '921', glmc: '$37', ds: '9,652', dsc: '$150', k2: '1,178', k2c: '$75' }
  };
  const plansEl = $('.plans');
  const planBtns = $$('.plans button');
  const setPlan = (name, focus) => {
    const data = PLANS[name]; if (!data) return;
    planBtns.forEach((b, i) => {
      const on = b.dataset.plan === name;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on) { plansEl.style.setProperty('--i', i); if (focus) b.focus(); }
    });
    $$('.stage-joule [data-f]').forEach(el => {
      const v = data[el.dataset.f];
      if (v == null || el.textContent === v) return;
      el.textContent = v;
      if (!reduced) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
    });
  };
  planBtns.forEach((b, i) => {
    b.addEventListener('click', () => setPlan(b.dataset.plan));
    b.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      setPlan(planBtns[(i + d + planBtns.length) % planBtns.length].dataset.plan, true);
    });
  });
  setPlan('plus');

  // PodForge: waveform bars rise one after another once the stage is seen
  $$('.stage-pf .wave i').forEach((b, i) => { b.style.transitionDelay = (1.9 + i * 0.018).toFixed(3) + 's'; });

  // Learn: three steps, auto-advance while visible until the user takes over
  const stepBtns = $$('.steps button');
  const says = $$('.say p');
  let step = 0, auto = null;
  const setStep = n => {
    step = n;
    stepBtns.forEach((b, i) => { b.setAttribute('aria-selected', String(i === n)); b.tabIndex = i === n ? 0 : -1; });
    says.forEach((p, i) => { p.hidden = i !== n; });
  };
  stepBtns.forEach((b, i) => b.addEventListener('click', () => { clearInterval(auto); auto = null; setStep(i); }));
  const learnStage = $('.stage-learn');
  if (learnStage && !reduced) learnStage.addEventListener('enter', () => {
    auto = setInterval(() => setStep((step + 1) % stepBtns.length), 3600);
  }, { once: true });

  // Fluxion counters
  $$('[data-count]').forEach(el => {
    const to = +el.dataset.count;
    if (reduced) return;
    el.textContent = '0';
    const col = el.closest('.flx-col');
    const run = () => {
      const t0 = performance.now(), dur = 1200;
      const step = t => {
        const k = Math.min(1, (t - t0) / dur);
        el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    col.addEventListener('enter', run, { once: true });
  });

  // Copy email
  const toast = $('.toast');
  let toastTimer;
  const say = msg => { toast.textContent = msg; toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2200); };
  $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    const v = b.dataset.copy;
    try { await navigator.clipboard.writeText(v); say('已复制 ' + v); }
    catch { location.href = 'mailto:' + v; }
  }));

  // Hero field: a dot grid that breathes slowly and parts around the pointer.
  // Three accent dots carry the product colours. Paused when offscreen.
  const cv = $('#field');
  if (cv && cv.getContext) {
    const ctx = cv.getContext('2d');
    const ACC = ['#6E9A12', '#F07A0A', '#2F5BEA'];
    let W = 0, H = 0, dpr = 1, gap = 28, pts = [], visible = true, raf = 0;
    const mouse = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4 };
    const build = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gap = W < 600 ? 22 : 28;
      pts = [];
      const cols = Math.ceil(W / gap) + 1, rows = Math.ceil(H / gap) + 1;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        pts.push({ x: i * gap + (W % gap) / 2, y: j * gap + (H % gap) / 2, c: null });
      }
      // a few seeded accent dots, placed in the upper-right quiet area
      [[0.78, 0.22], [0.86, 0.34], [0.7, 0.4]].forEach(([fx, fy], k) => {
        let best = null, bd = 1e9;
        pts.forEach(p => { const d = (p.x - W * fx) ** 2 + (p.y - H * fy) ** 2; if (d < bd) { bd = d; best = p; } });
        if (best) best.c = ACC[k];
      });
    };
    const draw = t => {
      raf = 0;
      if (!visible) return;
      mouse.x += (mouse.tx - mouse.x) * 0.12;
      mouse.y += (mouse.ty - mouse.y) * 0.12;
      ctx.clearRect(0, 0, W, H);
      const time = t * 0.0004, R = Math.min(220, W * 0.3);
      for (const p of pts) {
        const wave = Math.sin(p.x * 0.012 + time * 2) * Math.cos(p.y * 0.014 - time * 1.4);
        let x = p.x, y = p.y + wave * 3;
        const dx = x - mouse.x, dy = y - mouse.y, d = Math.hypot(dx, dy);
        let s = 1 + wave * 0.35;
        if (d < R) {
          const f = (1 - d / R) ** 2;
          x += dx / (d || 1) * f * 26; y += dy / (d || 1) * f * 26;
          s += f * 1.6;
        }
        // fade toward the bottom so the type stays legible
        const fade = Math.max(0, 1 - y / H * 0.85);
        if (p.c) { ctx.fillStyle = p.c; ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(x, y, 4.2 * s, 0, 6.283); ctx.fill(); continue; }
        ctx.globalAlpha = 0.22 * fade + 0.04;
        ctx.fillStyle = '#141412';
        ctx.beginPath(); ctx.arc(x, y, 1.15 * s, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!reduced) raf = requestAnimationFrame(draw);
    };
    const kick = () => { if (!raf && visible) raf = requestAnimationFrame(draw); };
    build(); kick();
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { build(); kick(); }, 120); });
    const hero = $('.hero');
    hero.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mouse.tx = e.clientX - r.left; mouse.ty = e.clientY - r.top; if (reduced) kick(); });
    hero.addEventListener('pointerleave', () => { mouse.tx = mouse.ty = -1e4; });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(cv);
    document.addEventListener('visibilitychange', () => { visible = !document.hidden; kick(); });
  }
})();
