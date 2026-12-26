// Christmas through the first days of the new year, in the visitor's timezone.
export function snowSeason(date: Date) {
  const day = (date.getMonth() + 1) * 100 + date.getDate();
  return day >= 1220 || day <= 105;
}

export function mountSnow(hero: HTMLElement) {
  if (!snowSeason(new Date())) return;
  const layer = document.createElement('div');
  layer.className = 'snow';
  layer.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 72; i++) {
    const flake = document.createElement('i');
    const depth = Math.random();
    const size = 2 + depth * depth * 5;
    flake.style.cssText = `
      left:${Math.random() * 100}%; width:${size}px; height:${size}px;
      opacity:${0.45 + depth * 0.5}; --drift:${12 + Math.random() * 60}px;
      --fall:${17 - depth * 10}s; --delay:-${Math.random() * 20}s;
    `;
    layer.append(flake);
  }
  hero.querySelector('.vista')!.after(layer);
  let visible = true;
  const sync = () => layer.classList.toggle('paused', !visible || document.hidden);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(hero);
  document.addEventListener('visibilitychange', sync);
}
