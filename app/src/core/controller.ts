import { mountSnow } from './snow';
import { chapters, chapterForPath, type Chapter } from './state';
import { pageSeo } from './seo';
import { connectLab } from './lab';
import { connectSound } from './sound';

import { clientEnglish, translator } from './i18n';
const en = clientEnglish();
const t = translator(en);
const root = document.documentElement;
const byId = (id: string) => document.getElementById(id)!;
const gallery = byId('demo');
const canvas = byId('atlas') as HTMLCanvasElement;
const poster = byId('atlas-poster') as HTMLImageElement;
const details = byId('details');
const links = [...document.querySelectorAll<HTMLAnchorElement>('a[data-chapter]')];
const motion = byId('reduce-motion');
const systemMotion = matchMedia('(prefers-reduced-motion:reduce)');
let current = chapterForPath(location.pathname);
let reduced = systemMotion.matches;
let scene: ReturnType<(typeof import('../scene/atlas'))['createAtlas']> | undefined;
const get = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const canonical = document.querySelector<HTMLLinkElement>('link[rel=canonical]')!;
const panels = document.querySelectorAll<HTMLElement>('[data-panel]');
const intros = document.querySelectorAll<HTMLElement>('[data-intro]');
const backdrop = get('.vista');
const photo = get('.studio-photo img');

const language = byId('language') as HTMLAnchorElement;
language.addEventListener('click', event => {
  event.preventDefault();
  const url = new URL(language.href);
  url.hash = location.hash;
  url.search = location.search;
  url.searchParams.delete('lang');
  try { localStorage.setItem('xmzf-lang', en ? 'zh' : 'en'); }
  catch { if (en) url.searchParams.set('lang', 'zh'); }
  location.assign(url);
});
function position() {
  const distance = Math.min(gallery.offsetHeight, Math.max(0, -gallery.getBoundingClientRect().top));
  backdrop.style.transform = reduced ? '' : `scale(${1 + (distance / gallery.offsetHeight) * 0.09})`;
  const box = photo.parentElement!.getBoundingClientRect();
  if (reduced) photo.style.transform = '';
  else if (box.bottom >= 0 && box.top < innerHeight) {
    const offset = (box.top + box.height / 2 - innerHeight / 2) / (innerHeight + box.height);
    photo.style.transform = `translateY(${-offset * 11}%)`;
  }
}
let pending = false;
function scroll() {
  if (!pending && !reduced) {
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      position();
    });
  }
}
function setMotion(still: boolean) {
  reduced = still;
  root.classList.toggle('still', still);
  motion.setAttribute('aria-pressed', String(still));
  motion.title = still ? t('开启动效', 'Resume motion') : t('暂停动效', 'Pause motion');
  motion.setAttribute('aria-label', motion.title);
  position();
  scene?.update(current, still);
}
function updateHead(chapter: Chapter) {
  const seo = pageSeo(chapter, canonical.href, en);
  const path = new URL(seo.canonical).pathname.replace(/^\/en\//, '/');
  document.querySelectorAll<HTMLLinkElement>('link[hreflang]').forEach(link => {
    link.href = new URL((link.hreflang === 'en' ? '/en' : '') + path, canonical.href).href;
  });
  language.href = en ? path + '?lang=zh' : '/en' + path;
  document.title = seo.title;
  canonical.href = seo.canonical;
  for (const [name, value] of Object.entries({ description: seo.description, ...seo.twitter })) {
    document.querySelector(`meta[name="${name}"]`)?.setAttribute('content', value);
  }
  for (const [property, value] of Object.entries(seo.openGraph)) {
    document.querySelector(`meta[property="${property}"]`)?.setAttribute('content', value);
  }
  const jsonLd = document.querySelector('script[type="application/ld+json"]');
  if (jsonLd) jsonLd.textContent = seo.jsonLd;
}
function select(chapter: Chapter) {
  if (current !== chapter) {
    current = chapter;
    gallery.dataset.chapter = details.dataset.chapter = chapter;
    details.hidden = chapter === 'overview';
    panels.forEach((panel) => (panel.hidden = panel.dataset.panel !== chapter));
    intros.forEach((intro) => (intro.hidden = intro.dataset.intro !== chapter));
    updateHead(chapter);
    poster.src = '/' + chapter + '.webp';
    const index = chapters.indexOf(chapter);
    byId('number').textContent = '0' + (index + 1);
    get('.track').style.setProperty('--slide', String(index));
    get('.scroll-cue').setAttribute('href', chapter === 'overview' ? '#works' : '#details');
    scene?.update(chapter, reduced);
  }
  for (const a of links) {
    if (a.dataset.chapter === chapter) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  const nav = get('#menu [href="#works"]');
  if (chapter !== 'overview') nav.setAttribute('aria-current', 'page');
  else nav.removeAttribute('aria-current');
}
function navigate(chapter: Chapter, focus = false) {
  const path = (en ? '/en' : '') + (chapter === 'overview' ? '/' : '/work/' + chapter + '/');
  if (location.pathname !== path || location.hash) history.pushState(null, '', path);
  select(chapter);
  if (focus) get('[data-intro]:not([hidden]) h1').focus({ preventScroll: true });
  if (scrollY > 1) window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
}
function cycle(step: number) {
  const i = chapters.indexOf(current);
  navigate(chapters[(i + chapters.length + step) % chapters.length]);
}
for (const link of links)
  link.addEventListener('click', (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    navigate(link.dataset.chapter as Chapter, !link.closest('.track'));
  });
document
  .querySelectorAll<HTMLButtonElement>('[data-direction]')
  .forEach((b) => (b.onclick = () => cycle(Number(b.dataset.direction))));
window.addEventListener('popstate', () => select(chapterForPath(location.pathname)));
window.addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || e.repeat || scrollY > gallery.offsetHeight * 0.45)
    return;
  if ((e.target as Element)?.closest('input,textarea,select,[contenteditable]')) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    cycle(e.key === 'ArrowRight' ? 1 : -1);
  }
});
let touch: Touch | undefined;
gallery.addEventListener(
  'touchstart',
  (e) => {
    touch = e.touches.length === 1 ? e.touches[0] : undefined;
  },
  { passive: true },
);
gallery.addEventListener(
  'touchend',
  (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX,
      dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.7) cycle(dx < 0 ? 1 : -1);
    touch = undefined;
  },
  { passive: true },
);
gallery.addEventListener('touchcancel', () => {
  touch = undefined;
});

const menu = byId('menu'),
  toggle = get('.menu-switch');
function openMenu(open: boolean) {
  menu.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
}
toggle.onclick = () => {
  openMenu(!menu.classList.contains('open'));
  if (menu.classList.contains('open')) menu.querySelector('a')?.focus({ preventScroll: true });
};
document.addEventListener('click', (e) => {
  if (!toggle.contains(e.target as Node)) openMenu(false);
});
document.addEventListener('focusin', (e) => {
  if (!(e.target as Element).closest('.mast')) openMenu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.classList.contains('open')) {
    openMenu(false);
    toggle.focus();
  }
});
const copy = byId('copy'),
  message = copy.querySelector('span')!;
let timeout = 0;
copy.onclick = async () => {
  clearTimeout(timeout);
  const address = get('.contact-email');
  try {
    await navigator.clipboard.writeText(address.textContent!.trim());
    message.textContent = t('已复制', 'Copied');
  } catch {
    const r = document.createRange();
    r.selectNodeContents(address);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(r);
    message.textContent = t('请手动复制', 'Copy manually');
  }
  timeout = window.setTimeout(() => (message.textContent = ''), 2200);
};

select(current);
motion.onclick = () => setMotion(!reduced);
systemMotion.onchange = (e) => setMotion(e.matches);
setMotion(reduced);
mountSnow(gallery);
root.classList.add('js');
window.addEventListener('scroll', scroll, { passive: true });
window.addEventListener('resize', scroll);
const reveal = new IntersectionObserver(
  (entries) => {
    for (const entry of entries)
      if (entry.isIntersecting) {
        entry.target.classList.remove('pending');
        reveal.unobserve(entry.target);
      }
  },
  { rootMargin: '0px 0px 32px' },
);
document.querySelectorAll('.reveal').forEach((node) => {
  if (node.getBoundingClientRect().top > innerHeight) node.classList.add('pending');
  reveal.observe(node);
});
connectLab();
connectSound(byId('sound') as HTMLButtonElement);
gallery.dataset.interactive = 'true';
if (window.WebGL2RenderingContext) {
  void import('../scene/atlas')
    .then(({ createAtlas }) => {
      scene = createAtlas(canvas, current, reduced);
    })
    .catch(() => {
      canvas.dataset.ready = 'false';
    });
}
