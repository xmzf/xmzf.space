import * as T from 'three';
import type { StageState } from '../core/state';
import { createExhibit, type Exhibit, type ExhibitId } from './chapters';
import { contactShadow, disposeExhibits } from './fabrication';

type VisibleExhibit = {
  view: Exhibit;
  materials: T.Material[];
  amount: number;
};
const poses: Record<ExhibitId, [number, number, number]> = {
  joule: [.28, 8.95, 4.48],
  podforge: [1.15, 8.24, 4.98],
  learn: [-.65, 8.7, 4.18],
};

export function createStage(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setClearColor(0, 0);
  const scene = new T.Scene();
  const light = new T.DirectionalLight(0xfff7e9, 1.35);
  light.position.set(-3, 7, 4);
  scene.add(new T.HemisphereLight(0xfff9eb, 0x9d9ea9, 1.8), light, contactShadow());

  const camera = new T.OrthographicCamera(-4, 4, 2.5, -2.5, .1, 45);
  const aim = new T.Vector3(0, .12, 0);
  const destination = new T.Vector3();
  const cache = new Map<ExhibitId, VisibleExhibit>();
  let chapter: ExhibitId | null = null;
  let timestamp = 0, frame = 0, width = 0, height = 0;
  let reducedMotion = false, visible = true, failed = false, disposed = false;

  function schedule() {
    if (chapter && visible && !failed && !disposed && !document.hidden && !frame) frame = requestAnimationFrame(draw);
  }

  // Create each requested exhibit once. Keep the three public chapters bounded in a page-local cache.
  function getView(id: ExhibitId) {
    const previous = cache.get(id);
    if (previous) return previous;
    const view = createExhibit(id);
    const materials: T.Material[] = [];
    view.group.traverse(node => {
      if (node instanceof T.Mesh) {
        const local = Array.isArray(node.material) ? node.material : [node.material];
        for (const material of local) {
          material.transparent = true;
          materials.push(material);
        }
      }
    });
    const entry = { view, materials, amount: 0 };
    cache.set(id, entry);
    scene.add(view.group);
    return entry;
  }

  function draw(now: number) {
    frame = 0;
    if (!chapter || !width || !height || !visible || document.hidden || failed || disposed) return;
    // Use elapsed wall time so a slower display reaches the same pose at the same time.
    const elapsed = timestamp ? Math.min(.12, (now - timestamp) / 1000) : 1 / 60;
    timestamp = now;
    const factor = reducedMotion ? 1 : 1 - Math.exp(-elapsed * 13);
    let moving = false;
    for (const [id, entry] of cache) {
      const target = Number(id === chapter);
      entry.amount = T.MathUtils.lerp(entry.amount, target, factor);
      if (Math.abs(entry.amount - target) < .003) entry.amount = target;
      else moving = true;
      entry.view.group.visible = entry.amount > 0;
      if (entry.view.group.visible) {
        entry.view.pose(entry.amount);
        // Displace the outgoing page into its own plane. Avoid flickering at the area of overlap.
        entry.view.group.position.z = (target ? 1 : -1) * (1 - entry.amount) * .65;
        if (!target) entry.view.group.position.y -= (1 - entry.amount) * .45;
        for (const mat of entry.materials) mat.opacity = entry.amount;
      }
    }
    camera.position.lerp(destination, factor);
    if (camera.position.distanceToSquared(destination) < .0001) camera.position.copy(destination);
    else moving = true;
    camera.lookAt(aim);
    try { renderer.render(scene, camera); }
    catch { reportFailure(); return; }
    canvas.dataset.ready = 'true';
    canvas.dataset.scene = chapter;
    canvas.dataset.drawCalls = String(renderer.info.render.calls);
    if (moving) schedule();
    else timestamp = 0;
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.round(rect.width);
    height = Math.round(rect.height);
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, width < 620 ? 1.3 : 1.6);
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    const aspect = width / height;
    const span = Math.max(4.48, 6.88 / aspect);
    camera.top = span / 2; camera.bottom = -camera.top;
    camera.right = camera.top * aspect; camera.left = -camera.right;
    camera.updateProjectionMatrix();
    schedule();
  }

  function reportFailure() {
    failed = true;
    cancelAnimationFrame(frame);
    frame = 0;
    canvas.dataset.ready = 'false';
    canvas.dispatchEvent(new Event('stage-failed'));
  }
  function lost(event: Event) { event.preventDefault(); reportFailure(); }
  function onVisible() { timestamp = 0; schedule(); }
  const size = new ResizeObserver(resize);
  size.observe(canvas);
  const watch = new IntersectionObserver(entries => {
    visible = entries.some(entry => entry.isIntersecting);
    if (visible) onVisible();
  }, { rootMargin: '60px' });
  watch.observe(canvas);
  canvas.addEventListener('webglcontextlost', lost);
  document.addEventListener('visibilitychange', onVisible);
  resize();

  return {
    update(next: StageState) {
      if (disposed || failed) return;
      const requested = next.chapter;
      if (requested === 'overview' || requested === 'clerkbox') {
        if (chapter !== null) {
          chapter = null;
          cancelAnimationFrame(frame);
          frame = timestamp = 0;
          for (const entry of cache.values()) { entry.amount = 0; entry.view.group.visible = false; }
          canvas.dataset.ready = 'false';
        }
        return;
      }
      const first = chapter === null;
      chapter = requested;
      reducedMotion = next.reducedMotion;
      destination.set(...poses[chapter]);
      if (first) camera.position.copy(destination);
      try { getView(chapter).view.setBill?.(next.bill); }
      catch { reportFailure(); return; }
      schedule();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frame);
      size.disconnect(); watch.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      document.removeEventListener('visibilitychange', onVisible);
      disposeExhibits(scene);
      renderer.dispose();
      cache.clear();
      delete canvas.dataset.ready;
      delete canvas.dataset.scene;
    },
  };
}
