import * as T from 'three';
import type { StageState } from '../core/state';
import { paperInk, printSurface, sheet } from './fabrication';

type Print = ReturnType<typeof paperInk>;
type Bill = StageState['bill'];
export type ExhibitId = 'joule' | 'podforge' | 'learn';
export type Exhibit = { group: T.Group; pose(amount: number): void; setBill?(bill: Bill): void };

function rule(c: CanvasRenderingContext2D, x: number, y: number, width: number) {
  c.fillRect(x, y, width, 2);
}

function ticket(right: boolean) {
  const leaf = new T.Group();
  const page = new T.Group();
  const sign = right ? 1 : -1;
  page.position.x = sign * 1.42;
  leaf.position.x = sign * .022;
  leaf.add(page);
  sheet(page, 2.84, 3.32, .035, right ? 0x616ca3 : 0xd4d0c7);
  const { ctx: c, texture } = paperInk(576, 672);
  printSurface(page, 2.81, 3.29, texture, .036);

  const bg = right ? '#293ea7' : '#fff9e9';
  c.fillStyle = bg; c.fillRect(0, 0, 576, 672);
  const fg = right ? '#f6f2e8' : '#24272b';
  c.fillStyle = fg;
  c.font = 'bold 36px Arial'; c.fillText('Joule', 38, 66);
  c.textAlign = 'right'; c.font = '18px monospace'; c.fillText(right ? '02 / 02' : '01 / 02', 534, 61); c.textAlign = 'left';
  rule(c, 38, 89, 498);
  c.font = '20px monospace'; c.fillText('RMB / MONTH', 38, 401);
  c.strokeStyle = fg; c.lineWidth = 1.8; c.setLineDash([5, 5]);
  c.beginPath(); c.moveTo(38, 445); c.lineTo(536, 445); c.stroke(); c.setLineDash([]);
  for (let i = 0; i < 88; i++) c.fillRect(38 + i * 5.58, 566, i % 4 === 0 ? 3.9 : 1.8, 43);
  let previous = '';
  function update(heading: string, value: string, detail: string) {
    const key = [heading, value, detail].join('|');
    if (previous === key) return;
    previous = key;
    c.fillStyle = bg;
    c.fillRect(35, 110, 505, 253); c.fillRect(35, 455, 505, 86);
    c.fillStyle = fg;
    c.font = '600 40px "Microsoft YaHei", sans-serif'; c.fillText(heading, 38, 197, 500);
    c.font = 'bold 96px Arial'; c.fillText(value, 32, 326, 505);
    c.font = '31px "Microsoft YaHei", sans-serif'; c.fillText(detail, 38, 514, 498);
    texture.needsUpdate = true;
  }
  return { leaf, update };
}

function receipts(): Exhibit {
  const group = new T.Group();
  const left = ticket(false), right = ticket(true);
  group.add(left.leaf, right.leaf);
  return {
    group,
    setBill(bill) {
      left.update('按量付费', '¥' + bill.listCNY.toFixed(2), '折合 $' + bill.listUSD.toFixed(2));
      right.update(bill.planLabel ? 'Joule ' + bill.planLabel : 'Joule 订阅',
        bill.planCNY === null ? '—' : '¥' + bill.planCNY.toFixed(0),
        bill.savingCNY === null ? bill.note : '预计每月省 ¥' + bill.savingCNY.toFixed(2));
    },
    pose(amount) {
      // Both leaves hinge along their shared longitudinal axis.
      const angle = .055 + .86 * (1 - amount);
      left.leaf.rotation.z = -angle;
      right.leaf.rotation.z = angle;
      group.position.y = .08 - .52 * (1 - amount);
      group.rotation.y = .015 + .065 * (1 - amount);
    },
  };
}

function studioPaper(title: string, description: string) {
  const group = new T.Group();
  sheet(group, 5.84, 3.34, .045, 0xc9c4b3);
  const ink = paperInk(1000, 560);
  const c = ink.ctx;
  c.fillStyle = '#fffae9'; c.fillRect(0, 0, 1000, 560);
  c.fillStyle = '#272925';
  c.font = 'bold 52px Arial'; c.fillText(title, 55, 79);
  c.font = '26px "Microsoft YaHei", sans-serif'; c.textAlign = 'right'; c.fillText(description, 946, 74); c.textAlign = 'left';
  rule(c, 54, 106, 892);
  printSurface(group, 5.80, 3.30, ink.texture, .046);
  return { group, ink };
}

function audioPrint({ctx: c, texture}: Print) {
  c.font = 'bold 30px Arial'; c.fillStyle = '#232923';
  c.fillText('A', 70, 235); c.fillText('B', 70, 373);
  c.fillStyle = '#d0cfc4'; rule(c, 138, 218, 787); rule(c, 138, 356, 787);
  const segments = [[144,183,250,'开场'],[424,321,162,'追问'],[599,183,167,'观点'],[781,321,144,'回应']] as const;
  c.font = 'bold 26px "Microsoft YaHei", sans-serif';
  for (const [x,y,width,label] of segments) {
    c.fillStyle = y < 200 ? '#293ea7' : '#dedeec'; c.fillRect(x, y, width, 70);
    c.fillStyle = y < 200 ? '#fff9ed' : '#2e2b4b'; c.fillText(label, x + 19, y + 45);
  }
  texture.needsUpdate = true;
}

function mathPrint({ctx: c, texture}: Print) {
  c.strokeStyle = '#d6d5c9'; c.lineWidth = 2;
  for (let x = 134; x < 904; x += 80) { c.beginPath(); c.moveTo(x, 169); c.lineTo(x,466); c.stroke(); }
  for (let y = 185; y < 477; y += 64) { c.beginPath(); c.moveTo(95,y); c.lineTo(907,y); c.stroke(); }
  c.fillStyle = '#7b7e77'; rule(c, 93, 377, 820); c.fillRect(374, 162, 2, 317);
  c.strokeStyle = '#293ea7'; c.lineWidth = 8;
  c.beginPath();
  for (let i = 0; i <= 100; i++) {
    const x = -2.0 + 4.0 * i / 100;
    const screenX = 534 + x * 80, screenY = 441 - x * x * 64;
    if (i === 0) c.moveTo(screenX, screenY); else c.lineTo(screenX, screenY);
  }
  c.stroke(); c.beginPath(); c.fillStyle = '#e7663e'; c.arc(534, 441, 9, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#25272c'; c.font = '28px monospace'; c.fillText('(2, −1)', 553, 444);
  c.font = '27px Georgia'; c.fillText('y = (x − 2)² − 1', 699, 201);
  texture.needsUpdate = true;
}

export function createExhibit(id: ExhibitId): Exhibit {
  if (id === 'joule') return receipts();
  const pod = id === 'podforge';
  const page = studioPaper(pod ? 'PodForge' : 'vAI Learn', pod ? '双主持人文稿' : '二次函数 · 顶点');
  if (pod) audioPrint(page.ink); else mathPrint(page.ink);
  return {
    group: page.group,
    pose(amount) {
      page.group.position.y = -.35 + amount * .45;
      page.group.rotation.z = -.13 * (1 - amount);
      page.group.rotation.y = .025 * (1 - amount);
    },
  };
}
