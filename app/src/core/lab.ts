import { demoDefaults, estimateBill, getWorkflow, type Pace, type WorkflowMode } from '../products';

import { clientEnglish, translator } from './i18n';
const en = clientEnglish();
const t = translator(en);
const byId = (id: string) => document.getElementById(id)!;
const input = (id: string) => byId(id) as HTMLInputElement;
function select(group: HTMLButtonElement[], selected: number) {
  group.forEach((b, i) => b.setAttribute('aria-pressed', String(i === selected)));
}

function workflow() {
  const modes = [...document.querySelectorAll<HTMLButtonElement>('button[data-mode]')];
  const steps = [...document.querySelectorAll<HTMLButtonElement>('[data-desk-step]')];
  let flow = getWorkflow('serial', en);
  modes.forEach(
    (button, index) =>
      (button.onclick = () => {
        const mode = button.dataset.mode as WorkflowMode;
        flow = getWorkflow(mode, en);
        byId('studio-desk').dataset.mode = mode;
        byId('flow-count').textContent = String(flow.steps.length);
        byId('flow-lanes').textContent = String(flow.lanes);
        byId('flow-script').textContent = flow.script;
        select(modes, index);
      }),
  );
  steps.forEach(
    (button, index) =>
      (button.onclick = () => {
        select(steps, index);
        byId('flow-selected').textContent = flow.steps[index];
        byId('flow-instruction').textContent = flow.instructions[index];
      }),
  );
}

function calculator() {
  const volume = input('bill-volume');
  const update = () => {
    const millions = volume.valueAsNumber;
    const bill = estimateBill(
      input('bill-model').value,
      millions,
      input('bill-pace').value as Pace,
      demoDefaults.fx, en,
    );
    byId('bill-volume-out').textContent = millions + t(' 百万 Token', ' million tokens');
    volume.setAttribute('aria-valuetext', millions + t(' 百万 Token', ' million tokens'));
    byId('bill-list').textContent = '¥' + bill.listCNY.toFixed(2);
    byId('bill-plan').textContent = 'Joule ' + (bill.plan?.label ?? t('订阅','plan'));
    byId('bill-price').textContent = bill.plan ? '¥' + bill.plan.feeCNY + t('/月','/mo') : '—';
    byId('ratio').style.transform = 'scaleX(' + (bill.plan ? bill.plan.feeCNY / bill.listCNY : 0) + ')';
    byId('bill-saving').textContent =
      bill.savingCNY === null ? bill.reason : t('预计每月节省 ¥', 'Monthly savings ¥') + bill.savingCNY.toFixed(2);
    byId('bill-detail').textContent = bill.detail;
  };
  volume.oninput = input('bill-pace').onchange = input('bill-model').onchange = update;
  update();
}

function draft() {
  const rows = [...document.querySelectorAll<HTMLButtonElement>('#draft button')];
  const original = rows.map((row) => ({
    speaker: row.children[0].textContent!,
    line: row.children[1].textContent!,
    pause: row.dataset.pause!,
  }));
  const speaker = input('speaker'),
    pause = input('silence'),
    line = input('line');
  let lines = structuredClone(original),
    current = 0;
  function redraw() {
    let total = 0;
    const segments = lines.flatMap((part, index) => {
      const duration = en ? (part.line.match(/\S+/g)?.length ?? 0) / 2.5 : Array.from(part.line.replace(/[\s，。！？、,.?!]/g, '')).length / 4;
      total += duration + Number(part.pause);
      const row = rows[index];
      row.children[0].textContent = part.speaker;
      row.children[1].textContent = part.line || t('空白段落', 'Empty line');
      row.children[2].textContent = part.pause + 's';
      row.dataset.speaker = part.speaker;
      const bar = document.createElement('i'),
        gap = document.createElement('span');
      bar.dataset.speaker = part.speaker;
      bar.classList.toggle('chosen', current === index);
      bar.style.flex = String(duration);
      gap.style.flex = part.pause;
      return [bar, gap];
    });
    byId('timeline').replaceChildren(...segments);
    byId('duration').textContent = t('约 ', 'About ') + Number(total.toFixed(2)) + t(' 秒', ' s');
  }
  function edit(index: number) {
    current = index;
    speaker.value = lines[index].speaker;
    pause.value = lines[index].pause;
    line.value = lines[index].line;
    select(rows, index);
    redraw();
  }
  rows.forEach((row, i) => (row.onclick = () => edit(i)));
  speaker.onchange =
    pause.onchange =
    line.oninput =
      () => {
        lines[current] = { speaker: speaker.value, line: line.value, pause: pause.value };
        redraw();
      };
  byId('reset-draft').onclick = () => {
    lines = structuredClone(original);
    edit(0);
  };
  edit(0);
}

function graph() {
  const steps = [...document.querySelectorAll<HTMLButtonElement>('[data-lesson]')];
  const slider = input('xval');
  const plot = document.querySelector<HTMLElement>('.plot')!;
  function move() {
    const x = slider.valueAsNumber,
      y = (x - 2) ** 2 - 1;
    byId('probe').setAttribute('cx', String(70 + 50 * x));
    byId('probe').setAttribute('cy', String(147 - 25 * y));
    byId('coordinate').textContent = '(' + x + ', ' + Number(y.toFixed(2)) + ')';
  }
  slider.oninput = move;
  steps.forEach(
    (button, i) =>
      (button.onclick = () => {
        select(steps, i);
        plot.dataset.step = String(i);
        document.querySelectorAll<HTMLElement>('.lesson').forEach((p, j) => (p.hidden = i !== j));
        slider.value = String([1, 3, 2][i]);
        move();
      }),
  );
  move();
}

export function connectLab() {
  workflow();
  calculator();
  draft();
  graph();
}
