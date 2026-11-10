(() => {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const state = { product: 'clerkbox', paused: false, progress: 0, px: 0, py: 0 };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  // Mobile navigation is a real disclosure: Escape, link selection and outside
  // click all close it, and the trigger keeps its accessible expanded state.
  const menuButton = $('.menu-toggle');
  const nav = $('#main-nav');
  const closeMenu = () => {
    nav.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
  };
  menuButton.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') !== 'true';
    menuButton.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open && innerWidth < 761);
  });
  $$('a', nav).forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeMenu(); menuButton.focus(); }
  });
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('.site-head')) closeMenu();
  });

  // Product tabs: buttons remain usable with JS and direct product links remain
  // normal anchors. Arrow/Home/End follow the ARIA tabs keyboard pattern.
  const tabs = $$('.product-tab');
  const panels = $$('.product-panel');
  let fluid = null;
  const selectProduct = (name, focus = false, animate = true) => {
    const nextTab = tabs.find(t => t.dataset.product === name);
    const nextPanel = panels.find(p => p.dataset.theme === name);
    if (!nextTab || !nextPanel) return;
    state.product = name;
    tabs.forEach(tab => {
      const active = tab === nextTab;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    panels.forEach(panel => {
      const active = panel === nextPanel;
      panel.hidden = !active;
      panel.classList.toggle('active', active);
      panel.classList.remove('switching');
      if (active && animate && !reduced.matches && !state.paused) {
        // Reflow restarts only this content transition, never an infinite loop.
        void panel.offsetWidth;
        panel.classList.remove('is-settled');
        panel.classList.add('switching');
        // The settled state is applied on a timer as well as by the transition
        // ending, so the content is visible even if the transition never runs.
        clearTimeout(panel._settleTimer);
        panel._settleTimer = setTimeout(() => {
          panel.classList.remove('switching');
          panel.classList.add('is-settled');
        }, 900);
      }
    });
    if (fluid) fluid.setTheme(name);
    if (focus) nextTab.focus();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectProduct(tab.dataset.product));
    tab.addEventListener('pointerenter', () => {
      if (matchMedia('(hover:hover)').matches && fluid) fluid.setTheme(tab.dataset.product);
    });
    tab.addEventListener('pointerleave', () => { if (fluid) fluid.setTheme(state.product); });
    tab.addEventListener('keydown', e => {
      let next = null;
      if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
      if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') next = 0;
      if (e.key === 'End') next = tabs.length - 1;
      if (next !== null) { e.preventDefault(); selectProduct(tabs[next].dataset.product, true); }
    });
  });


  // ── LIVE PREVIEWS ────────────────────────────────────────────────────
  // A component library earns trust by letting you operate the thing. Each
  // product panel gets a real switcher: agent states, tier limits, learning
  // steps. The numbers come from each product's own site, not from us.
  // Every figure below is taken from Joule's own pricing and limits tables.
  const JOULE_PLANS = {
    lite: { price: '约 $1.3', quota: '$8', win: '$1.5', week: '$4', conc: '3',
            'kimi-pro': '27', 'kimi-pro-cap': '$2', glm: '46', 'glm-cap': '$2', ds: '482', 'ds-cap': '$8', 'kimi-k2': '58', 'kimi-k2-cap': '$4' },
    plus: { price: '约 $5.6', quota: '$50', win: '$10', week: '$25', conc: '5',
            'kimi-pro': '181', 'kimi-pro-cap': '$12', glm: '307', 'glm-cap': '$12', ds: '3,217', 'ds-cap': '$50', 'kimi-k2': '392', 'kimi-k2-cap': '$25' },
    pro:  { price: '约 $19', quota: '$150', win: '$30', week: '$75', conc: '10',
            'kimi-pro': '543', 'kimi-pro-cap': '$37', glm: '921', 'glm-cap': '$37', ds: '9,652', 'ds-cap': '$150', 'kimi-k2': '1,178', 'kimi-k2-cap': '$75' }
  };
  const CLERK_STATES = ['idle', 'think', 'act', 'done'];

  $$('.preview').forEach(preview => {
    const kind = preview.dataset.preview;
    const tabs = $$('.pv-tab', preview);
    const radios = $$('.pv-radio', preview);
    const lines = $$('.pv-line', preview);
    const cells = $$('[data-cell]', preview);
    const steps = $$('.pv-math', preview);
    const dots = $$('.pv-dot', preview);

    const apply = key => {
      if (kind === 'joule') {
        const plan = JOULE_PLANS[key];
        cells.forEach(cell => {
          const value = plan[cell.dataset.cell];
          if (value === undefined) return;
          const previous = cell.textContent;
          cell.textContent = value;
          if (previous !== value && !reduced.matches && !state.paused) {
            cell.animate(
              [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }],
              { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' }
            );
          }
        });
      }
      if (kind === 'clerkbox') {
        const active = CLERK_STATES.indexOf(key);
        lines.forEach((line, i) => {
          const on = i <= active;
          line.classList.toggle('is-on', on);
          line.classList.toggle('is-current', i === active);
        });
        dots.forEach(dot => dot.classList.toggle('is-current', dot.dataset.state === key));
      }
      if (kind === 'learn') {
        steps.forEach(step => { step.hidden = step.dataset.step !== key; });
      }
      tabs.forEach(tab => {
      const radio = radios.find(r => r.id === tab.getAttribute('for'));
      const on = radio ? radio.checked : false;
      // The class is the semantic marker; the inline values are the painted
      // state. Setting both means the highlight never depends on a single
      // style recalculation, which keeps it correct in every engine.
      tab.classList.toggle('is-on', on);
      tab.setAttribute('aria-selected', String(on));
      if (on) tab.setAttribute('aria-current', 'true');
      else tab.removeAttribute('aria-current');
    });
    };

    // Radio inputs drive the state; the labels are the visible controls.
    const keyOf = el => kind === 'joule' ? el.dataset.plan : kind === 'clerkbox' ? el.dataset.state : el.dataset.step;
    radios.forEach((radio, i) => {
      radio.addEventListener('change', () => {
        if (radio.checked) apply(keyOf(radio));
      });
      radio.addEventListener('keydown', e => {
        let next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % radios.length;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + radios.length) % radios.length;
        if (next !== null) { e.preventDefault(); radios[next].focus(); radios[next].checked = true; apply(keyOf(radios[next])); }
      });
    });
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const radio = radios.find(r => r.id === tab.getAttribute('for'));
        if (radio) { radio.checked = true; apply(keyOf(radio)); }
      });
    });
    // keep the label list in sync with the radio state on every change
    radios.forEach(radio => radio.addEventListener('change', () => {
      if (!radio.checked) return;
      const label = tabs.find(t => t.getAttribute('for') === radio.id);
      if (label) {
        tabs.forEach(t => t.classList.toggle('is-on', t === label));
        label.setAttribute('aria-selected', 'true');
      }
    }));

    const initial = kind === 'joule' ? 'lite' : kind === 'clerkbox' ? 'idle' : '1';
    apply(initial);
    preview.dataset.ready = 'true';
  });

  // ── VIEWPORT PLAYBACK ────────────────────────────────────────────────
  // Learned from a component library that reveals content based on which
  // edge it entered from. Reading direction decides the arrival, so the
  // same block behaves differently when you scroll back up through it.
  const revealables = $$('[data-reveal]');
  if (!reduced.matches && 'IntersectionObserver' in window) {
    // Only hide what is demonstrably still below the fold. Anything already
    // on screen, or any failure, leaves the page fully readable.
    const arm = el => {
      const rect = el.getBoundingClientRect();
      if (rect.top > innerHeight * 0.92 && rect.bottom > 0) el.classList.add('is-armed');
    };
    revealables.forEach(arm);
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const fromBottom = entry.boundingClientRect.top > entry.rootBounds.top;
        el.dataset.from = fromBottom ? 'up' : 'down';
        el.classList.add('is-arrived');
        observer.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealables.forEach(el => observer.observe(el));
    addEventListener('resize', () => revealables.forEach(el => { if (!el.classList.contains('is-arrived')) arm(el); }), { passive: true });
  } else {
    revealables.forEach(el => el.classList.add('is-arrived'));
  }

  const copyButton = $('.copy-email');
  const toast = $('.toast');
  let toastTimer;
  const showToast = message => {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
  };
  copyButton.addEventListener('click', async () => {
    const email = copyButton.dataset.email;
    try {
      await navigator.clipboard.writeText(email);
      showToast('邮箱已复制');
      $('span', copyButton).textContent = '已复制';
      setTimeout(() => { $('span', copyButton).textContent = '复制邮箱'; }, 2400);
    } catch (_) {
      // Clipboard can be unavailable on an insecure local preview or denied by
      // the browser. Selecting a temporary field still gives a working path.
      const field = document.createElement('textarea');
      field.value = email;
      field.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.appendChild(field);
      field.select();
      const ok = document.execCommand('copy');
      field.remove();
      showToast(ok ? '邮箱已复制' : email);
    }
  });

  // The scene and hero type share one scroll position. No timers decide where
  // the composition should be, so reverse scrolling always restores the frame.
  const hero = $('#hero');
  const make = $('.line-make');
  const something = $('.line-something');
  const useful = $('.line-useful');
  const heroIntro = $('.hero-intro');
  const facts = $$('.hero-fact');
  const canvas = $('#fluid');
  let targetX = 0, targetY = 0, smoothX = 0, smoothY = 0;
  let lastFrame = performance.now();
  let raf = 0;
  let active = true;

  if (window.FluidScene) {
    try { fluid = new FluidScene(canvas, { theme: 'main', quality: innerWidth < 761 ? 36 : 44, maxPixels: innerWidth < 761 ? 180000 : 300000, maxDPR: 1, maxFPS: 30, renderScale: .8 }); }
    catch (error) { console.warn('Fluid scene fallback:', error); }
  }
  if (fluid) fluid.setTheme(state.product);

  const renderHero = now => {
    const dt = Math.min(64, now - lastFrame || 16.67);
    lastFrame = now;
    const rect = hero.getBoundingClientRect();
    const distance = Math.max(1, hero.offsetHeight - innerHeight);
    state.progress = clamp(-rect.top / distance);
    const p = state.progress;
    const smooth = 1 - Math.exp(-dt / 95);
    smoothX += (targetX - smoothX) * smooth;
    smoothY += (targetY - smoothY) * smooth;
    if (fluid) {
      fluid.setProgress(p);
      fluid.setPointer(smoothX, smoothY);
    }
    if (!reduced.matches && !state.paused) {
      const exit = clamp((p - .12) / .74);
      make.style.transform = `translate3d(${-exit * 38}vw,${-exit * 7}vh,0)`;
      something.style.transform = `translate3d(${exit * 46}vw,${exit * 2}vh,0)`;
      useful.style.transform = `translate3d(${-exit * 22}vw,${exit * 20}vh,0)`;
      make.style.opacity = something.style.opacity = useful.style.opacity = String(1 - clamp((p - .42) / .4));
      heroIntro.style.transform = `translate3d(0,${p * -34}px,0)`;
      heroIntro.style.opacity = String(1 - clamp(p / .52));
      facts.forEach((fact, i) => {
        fact.style.transform = `translate3d(0,${p * (i % 2 ? -48 : 38)}px,0)`;
        fact.style.opacity = String(1 - clamp((p - .25) / .45));
      });
    }
    raf = 0;
    const unsettled = Math.abs(targetX - smoothX) + Math.abs(targetY - smoothY) > .001;
    if (unsettled && active && !reduced.matches && !state.paused) {
      raf = requestAnimationFrame(renderHero);
    }
  };
  const requestRender = () => { if (!raf && active) raf = requestAnimationFrame(renderHero); };
  // The header retreats once the hero has scrolled away and returns the
  // moment the user scrolls up, so it never covers a section heading.
  let lastScroll = scrollY;
  let headHidden = false;
  const updateHead = () => {
    const y = scrollY;
    const delta = y - lastScroll;
    if (Math.abs(delta) > 6) {
      const down = delta > 0;
      const past = y > innerHeight * 0.75;
      const nextHidden = down ? past : false;
      if (nextHidden !== headHidden) {
        headHidden = nextHidden;
        document.body.classList.toggle('head-hidden', headHidden);
      }
      lastScroll = y;
    }
  };
  addEventListener('scroll', () => { updateHead(); requestRender(); }, { passive: true });
  addEventListener('resize', requestRender, { passive: true });
  hero.addEventListener('pointermove', e => {
    if (reduced.matches || state.paused || !matchMedia('(pointer:fine)').matches) return;
    const r = hero.getBoundingClientRect();
    targetX = clamp((e.clientX - r.left) / r.width, 0, 1) * 2 - 1;
    targetY = clamp(e.clientY / innerHeight, 0, 1) * 2 - 1;
    requestRender();
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { targetX = targetY = 0; requestRender(); });

  const sections = $$('main > section[id]');
  const navLinks = $$('a[href^="#"]', nav);
  const spy = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navLinks.forEach(a => {
        const current = a.getAttribute('href') === '#' + entry.target.id;
        a.classList.toggle('active', current);
        if (current) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });
  sections.forEach(s => spy.observe(s));

  const motionButton = $('.motion-toggle');
  const syncMotion = () => {
    const stopped = state.paused || reduced.matches;
    document.body.classList.toggle('motion-paused', stopped);
    motionButton.setAttribute('aria-pressed', String(state.paused));
    $('.motion-icon', motionButton).textContent = stopped ? '▶' : 'Ⅱ';
    $('.motion-label', motionButton).textContent = stopped ? '播放动效' : '暂停动效';
    if (fluid) {
      if (stopped && fluid.stop) fluid.stop();
      else if (fluid.start) fluid.start();
    }
    if (stopped) {
      [make, something, useful, heroIntro, ...facts].forEach(el => {
        el.style.transform = ''; el.style.opacity = '';
      });
      if (fluid) { fluid.setProgress(0); fluid.setPointer(0, 0); }
    } else requestRender();
  };
  motionButton.addEventListener('click', () => { state.paused = !state.paused; syncMotion(); });
  reduced.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', () => {
    active = !document.hidden;
    if (fluid) {
      if (!active && fluid.stop) fluid.stop();
      else if (active && !state.paused && !reduced.matches && fluid.start) fluid.start();
    }
    if (active) requestRender();
  });

  // Small read-only probe surface for real-browser verification.
  window.__xmzf = {
    get state() { return { ...state, renderer: canvas.dataset.renderer || 'none', hiddenPanels: panels.filter(p => p.hidden).length }; },
    selectProduct,
    render: () => renderHero(performance.now())
  };
  selectProduct(state.product, false, false);
  syncMotion();
  requestRender();
})();
