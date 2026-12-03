import { chapters, chapterForPath, titles, type Chapter, type StageState } from './state';
import { demoDefaults, estimateBill, getWorkflow, snapshotDate, type Pace, type WorkflowMode } from '../products';

const gallery = document.querySelector<HTMLElement>('#demo');
const exhibit = document.querySelector<HTMLElement>('#details');
const atlasCanvas = document.querySelector<HTMLCanvasElement>('#atlas');
const canvas = document.querySelector<HTMLCanvasElement>('#instrument');

if (gallery && exhibit && canvas && atlasCanvas) connect(gallery, exhibit, canvas, atlasCanvas);

function connect(gallery: HTMLElement, exhibit: HTMLElement, canvas: HTMLCanvasElement, atlasCanvas: HTMLCanvasElement) {
  const panels = [...exhibit.querySelectorAll<HTMLElement>('[data-panel]')];
  const links = [...document.querySelectorAll<HTMLAnchorElement>('a[data-chapter]')];
  const modes = [...exhibit.querySelectorAll<HTMLButtonElement>('button[data-mode]')];
  const intros = [...gallery.querySelectorAll<HTMLElement>('[data-intro]')];
  const introAnimations = new Map<HTMLElement, Animation>();
  const motion = gallery.querySelector<HTMLButtonElement>('#reduce-motion');
  const desk = exhibit.querySelector<HTMLElement>('#studio-desk')!;
  const stepButtons = [...desk.querySelectorAll<HTMLButtonElement>('button[data-desk-step]')];
  const model = exhibit.querySelector<HTMLSelectElement>('#bill-model');
  const volume = exhibit.querySelector<HTMLInputElement>('#bill-volume');
  const pace = exhibit.querySelector<HTMLSelectElement>('#bill-pace');
  const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let motionOverride: boolean | undefined;
  let stage: ReturnType<typeof import('../scene/stage')['createStage']> | undefined;
  let loadingScene = false;
  let atlas: ReturnType<typeof import('../scene/atlas')['createAtlas']> | undefined;
  let viewportNear = false;
  let mode: WorkflowMode = 'serial';
  let workflow = getWorkflow(mode);
  let estimate = estimateBill(demoDefaults.modelId, demoDefaults.millions, demoDefaults.pace, demoDefaults.fx);
  const state: StageState = {
    chapter: chapterForPath(location.pathname), lanes: workflow.lanes, steps: workflow.steps, step: 0,
    bill: billState(), reducedMotion: systemMotion.matches,
  };

  function label(id: string, text: string) {
    const node = exhibit.querySelector('#' + id);
    if (node) node.textContent = text;
  }

  function showFlatExhibit() {
    const flat = exhibit.querySelector<HTMLElement>('#flat-exhibit');
    if (!flat || exhibit.dataset.fallback !== 'true') return;
    flat.replaceChildren();
    function card(title: string, text: string, active = false) {
      const item = document.createElement('div');
      item.className = active ? 'flat-item active' : 'flat-item';
      const small = document.createElement('small');
      small.textContent = title;
      const value = document.createElement('strong');
      value.textContent = text;
      item.append(small, value);
      flat!.append(item);
    }
    if (state.chapter === 'joule') {
      card('按量付费', `¥${state.bill.listCNY.toFixed(2)}`);
      card(state.bill.planLabel ? `Joule ${state.bill.planLabel}` : 'Joule', state.bill.planCNY === null ? state.bill.note : `¥${state.bill.planCNY}/月`, true);
    } else if (state.chapter === 'podforge') {
      card('主持人 A', '开场 · 观点');
      card('主持人 B', '追问 · 回应');
    } else if (state.chapter === 'learn') {
      card('顶点式', 'y = (x − 2)² − 1');
      card('最低点', '(2, −1)', true);
    }
  }

  function billState(): StageState['bill'] {
    return {
      listUSD: estimate.listUSD, listCNY: estimate.listCNY, planCNY: estimate.plan?.feeCNY ?? null,
      planLabel: estimate.plan?.label ?? null, savingCNY: estimate.savingCNY, note: estimate.reason,
    };
  }

  function usesCanvas() {
    return state.chapter !== 'overview' && state.chapter !== 'clerkbox';
  }

  function refreshAtlas() {
    const index = chapters.indexOf(state.chapter) - 1;
    atlas?.update(index === -1 ? null : index, state.reducedMotion);
  }

  function refreshStage() {
    if (state.chapter === 'clerkbox') {
      desk.dataset.mode = state.lanes > 1 ? 'parallel' : 'serial';
      desk.dataset.step = String(state.step);
      desk.dataset.reduced = String(state.reducedMotion);
    }
    if (stage) {
      stage.update({ ...state });
      return;
    }
    if (exhibit.dataset.fallback === 'true') showFlatExhibit();
    else if (viewportNear && usesCanvas() && !loadingScene) {
      loadingScene = true;
      void import('../scene/stage').then(({ createStage }) => {
        if (!usesCanvas()) return;
        stage = createStage(canvas);
        stage.update({ ...state });
      }).catch(fallback).finally(() => { loadingScene = false; });
    }
  }
  function chooseStep(index: number) {
    if (state.chapter !== 'clerkbox' || !state.steps[index]) return;
    state.step = index;
    stepButtons.forEach((button, position) => button.setAttribute('aria-pressed', String(position === index)));
    label('flow-selected', state.steps[index]!);
    label('flow-instruction', workflow.instructions[index]!);
    refreshStage();
  }

  function showWorkflow() {
    workflow = getWorkflow(mode);
    state.steps = workflow.steps;
    state.lanes = workflow.lanes;
    label('flow-count', String(workflow.steps.length));
    label('flow-lanes', String(workflow.lanes));
    label('flow-script', workflow.script);
    modes.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
    refreshStage();
  }

  function showBill() {
    if (!model || !volume || !pace) return;
    const millions = volume.valueAsNumber;
    estimate = estimateBill(model.value, millions, pace.value as Pace, demoDefaults.fx);
    state.bill = billState();
    label('bill-volume-out', `${millions.toLocaleString('zh-CN')} 百万 Token`);
    volume.setAttribute('aria-valuetext', `${millions} 百万 Token`);
    label('bill-list', `¥${estimate.listCNY.toFixed(2)}`);
    label('bill-usd', `$${estimate.listUSD.toFixed(2)} · 估算`);
    label('bill-plan', estimate.plan ? `Joule ${estimate.plan.label}` : 'Joule 订阅');
    label('bill-price', estimate.plan ? `¥${estimate.plan.feeCNY}/月` : '—');
    label('bill-saving', estimate.savingCNY === null ? estimate.reason : `预计每月节省 ¥${estimate.savingCNY.toFixed(2)}`);
    label('bill-detail', `${estimate.detail} 估算按每次 2 万输入（1.8 万缓存）和 2 千输出。示例汇率 $1 = ¥${demoDefaults.fx.toFixed(2)}。费率快照 ${snapshotDate}，成交价及手续费以商城结算为准。`);
    label('bill-link', estimate.plan ? `查看 ${estimate.plan.label} 套餐` : '查看 Joule 套餐');
    refreshStage();
  }

  function showIntro(chapter: Chapter, animate: boolean) {
    const direction = chapters.indexOf(chapter) >= chapters.indexOf(state.chapter) ? 1 : -1;
    for (const intro of intros) {
      const active = intro.dataset.intro === chapter;
      const wasActive = intro.dataset.present === 'true';
      intro.dataset.present = String(active);
      intro.inert = !active;

      const running = introAnimations.get(intro);
      const style = running ? getComputedStyle(intro) : null;
      const opacity = style?.opacity;
      const transform = style?.transform;
      running?.cancel();
      introAnimations.delete(intro);

      if (!animate || (!active && !wasActive && !running)) {
        intro.hidden = !active;
        continue;
      }
      intro.hidden = false;
      const animation = intro.animate(
        active
          ? [{ opacity: opacity ?? 0, transform: transform ?? 'translateY(' + direction * 18 + 'px)' }, { opacity: 1, transform: 'none' }]
          : [{ opacity: opacity ?? 1, transform: transform ?? 'none' }, { opacity: 0, transform: 'translateY(' + direction * -12 + 'px)' }],
        { duration: active ? 410 : 240, easing: 'cubic-bezier(.2,.74,.22,1)', fill: 'both' }
      );
      introAnimations.set(intro, animation);
      animation.onfinish = () => {
        intro.hidden = !active;
        animation.cancel();
        introAnimations.delete(intro);
      };
    }
  }

  function setChapter(chapter: Chapter) {
    showIntro(chapter, chapter !== state.chapter && !state.reducedMotion);
    state.chapter = chapter;
    gallery.dataset.chapter = chapter;
    exhibit.dataset.chapter = chapter;
    exhibit.hidden = chapter === 'overview';
    desk.dataset.chapter = chapter;
    desk.inert = chapter !== 'clerkbox';
    document.title = titles[chapter];
    panels.forEach(panel => { panel.hidden = panel.dataset.panel !== chapter; });
    links.forEach(link => {
      if (link.dataset.chapter === chapter) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    refreshAtlas();
    refreshStage();
  }
  function fallback() {
    canvas.dataset.ready = 'false';
    exhibit.dataset.fallback = 'true';
    stage?.dispose();
    stage = undefined;
    showFlatExhibit();
  }

  links.forEach(link => link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const chapter = chapters.find(item => item === link.dataset.chapter);
    if (!chapter) return;
    event.preventDefault();
    if (location.pathname !== link.pathname || location.hash !== link.hash) history.pushState(null, '', link.href);
    setChapter(chapter);
    const target = intros.find(intro => intro.dataset.intro === chapter)?.querySelector<HTMLElement>('h1');
    if (target) {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
    if (gallery.getBoundingClientRect().top < -120) window.scrollTo({ top: 0, behavior: state.reducedMotion ? 'instant' : 'smooth' });
  }));
  window.addEventListener('popstate', () => setChapter(chapterForPath(location.pathname)));
  atlasCanvas.addEventListener('atlas-failed', () => { gallery.dataset.atlasFallback = 'true'; });
  canvas.addEventListener('stage-failed', fallback);
  modes.forEach(button => button.addEventListener('click', () => {
    mode = button.dataset.mode === 'parallel' ? 'parallel' : 'serial';
    showWorkflow();
  }));
  stepButtons.forEach((button, index) => button.addEventListener('click', () => chooseStep(index)));
  model?.addEventListener('change', showBill);
  volume?.addEventListener('input', showBill);
  pace?.addEventListener('change', showBill);
  function updateMotion() {
    state.reducedMotion = motionOverride ?? systemMotion.matches;
    gallery.dataset.reduced = String(state.reducedMotion);
    exhibit.dataset.reduced = String(state.reducedMotion);
    if (state.reducedMotion && introAnimations.size) showIntro(state.chapter, false);
    refreshAtlas();
    motion?.setAttribute('aria-pressed', String(state.reducedMotion));
    refreshStage();
  }
  motion?.addEventListener('click', () => {
    motionOverride = !state.reducedMotion;
    updateMotion();
  });
  systemMotion.addEventListener('change', updateMotion);

  showWorkflow();
  showBill();
  updateMotion();
  setChapter(state.chapter);
  gallery.dataset.interactive = 'true';
  void import('../scene/atlas').then(({ createAtlas }) => {
    atlas = createAtlas(atlasCanvas);
    refreshAtlas();
  }).catch(() => { gallery.dataset.atlasFallback = 'true'; });

  const observer = new IntersectionObserver(entries => {
    viewportNear = entries.some(entry => entry.intersectionRatio >= .16);
    if (viewportNear) refreshStage();
  }, { threshold: .16 });
  observer.observe(canvas.parentElement!);
}
