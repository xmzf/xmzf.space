import { sculpture } from './chrome';
import { chapters, type Chapter } from '../core/state';

export function createAtlas(canvas: HTMLCanvasElement, start: Chapter, paused: boolean) {
  const model = sculpture(canvas, start);
  let current = start,
    visible = true,
    frame = 0,
    stamp = 0,
    time = 0,
    progress = 1,
    failed = false;
  let mouseX = 0,
    mouseY = 0,
    yaw = 0,
    pitch = 0,
    turn = 0,
    grab = 0,
    origin = 0;
  let startSpin = 0;
  let slowFrames = 0,
    limit = 1300;
  function fit() {
    const px = Math.min(limit, Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio)));
    if (px && canvas.width !== px) model.size(px);
  }
  const duration = 0.97;
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function schedule() {
    if (!frame && visible && !document.hidden && !failed) frame = requestAnimationFrame(draw);
  }
  function draw(now: number) {
    frame = 0;
    if (!visible || document.hidden || failed) return;
    const delta = stamp ? Math.min((now - stamp) / 1000, 0.09) : 1 / 60;
    stamp = now;
    if (!paused) {
      time += delta;
      // Reduce fill cost on sustained slow frames, leaving the layout intact.
      slowFrames = delta > 0.045 ? slowFrames + 1 : 0;
      if (slowFrames >= 12 && canvas.width > 560) {
        limit = Math.max(560, Math.round(canvas.width * 0.78));
        slowFrames = 0;
        fit();
      }
    }
    progress = paused ? 1 : Math.min(1, progress + delta / duration);
    const amount = ease(progress);
    const settle = paused ? 1 : 1 - Math.exp(-delta * 6);
    if (!grab) turn *= Math.exp(-delta * 2);
    yaw += (mouseX + turn - yaw) * settle;
    pitch += (mouseY - pitch) * settle;
    const spin = startSpin * (1 - amount) + Math.sin(amount * Math.PI) * 0.76;
    try {
      model.draw(
        amount,
        pitch + 0.15 * Math.sin(time * 0.48),
        yaw + 0.31 * Math.sin(time * 0.34) + spin,
        0.11 * Math.sin(time * 0.4) - spin * 0.45,
        0.031 * Math.sin(time * 0.94),
      );
    } catch {
      fail();
      return;
    }
    canvas.dataset.ready = 'true';
    if (canvas.dataset.atlasMoving !== 'false' || progress < 1) {
      canvas.dataset.atlasProgress = String(progress);
      canvas.dataset.atlasMoving = String(progress < 1);
    }
    if (!paused) schedule();
  }
  function fail() {
    failed = true;
    cancelAnimationFrame(frame);
    canvas.dataset.ready = 'false';
    model.dispose();
    resize.disconnect();
    observer.disconnect();
    document.removeEventListener('visibilitychange', restart);
    window.removeEventListener('pointermove', move);
  }
  function restart() {
    stamp = 0;
    schedule();
  }
  function move(e: PointerEvent) {
    if (paused || e.pointerType === 'touch' || !visible) return;
    mouseX = (e.clientX / innerWidth - 0.5) * 0.47;
    mouseY = (e.clientY / innerHeight - 0.5) * 0.49;
    if (grab === e.pointerId) turn = (e.clientX - origin) * 0.012;
  }
  window.addEventListener('pointermove', move, { passive: true });
  canvas.onpointerdown = (e) => {
    if (paused || e.pointerType === 'touch' || e.button !== 0) return;
    grab = e.pointerId;
    origin = e.clientX - turn / 0.012;
    canvas.setPointerCapture(grab);
  };
  canvas.onlostpointercapture = () => {
    grab = 0;
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    restart();
  });
  observer.observe(canvas);
  const resize = new ResizeObserver(() => {
    fit();
    restart();
  });
  resize.observe(canvas);
  document.addEventListener('visibilitychange', restart);
  canvas.addEventListener('webglcontextlost', fail, { once: true });
  function mark() {
    canvas.dataset.atlasSelection =
      current === 'overview' ? 'overview' : String(chapters.indexOf(current) - 1);
    canvas.dataset.atlasMoving = 'true';
  }
  mark();
  return {
    update(next: Chapter, still: boolean) {
      if (failed) return;
      paused = still;
      if (current !== next) {
        const t = ease(progress);
        startSpin = startSpin * (1 - t) + Math.sin(t * Math.PI) * 0.76;
        model.change(next);
        current = next;
        mark();
        progress = 0;
      }
      restart();
    },
  };
}
