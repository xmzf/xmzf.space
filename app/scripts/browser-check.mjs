import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
import { base, serveBuild } from './fixture.mjs';
const executablePath = process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined);
const artifacts = path.resolve('artifacts');
const brands = {
  clerkbox: 'clerkbox.png',
  joule: 'joule.png',
  podforge: 'podforge.svg',
  learn: 'learn.png',
  search: 'search.png',
};
await mkdir(artifacts, { recursive: true });
const browser = await chromium.launch({
  executablePath,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

try {
  const errors = [];
  const desktop = await browser.newPage({ locale: 'zh-CN', viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
  desktop.on('pageerror', error => errors.push(error.message));
  await desktop.addInitScript(captureAtlasFrames);
  await serveBuild(desktop);
  await desktop.goto(base);
  await ready(desktop, 'overview');
  await settled(desktop, 'overview');
  // Pixel readback is synchronous. Use an already-rendered canvas for the
  // correctness probe and leave cold-start measurement to motion-check.mjs.
  await switchTo(desktop, 'clerkbox', '0');
  await desktop.locator('.mast-brand[data-chapter=overview]').click();
  await settled(desktop, 'overview');
  assert.equal(await desktop.locator('#details').isVisible(), false, 'overview hides product demos');
  assert.equal(await desktop.locator('#studio-desk').isVisible(), false, 'ClerkBox workflow is not the hero');
  for (const [id, name] of Object.entries(brands)) {
    const mark = desktop.locator(linkSelector(id) + ' .project-name img');
    await mark.scrollIntoViewIfNeeded();
    assert.equal(await mark.getAttribute('src'), '/brands/' + name);
    await desktop.waitForFunction(selector => {
      const img = document.querySelector(selector);
      return img.complete && img.naturalWidth > 0;
    }, linkSelector(id) + ' .project-name img');
  }
  for (const section of ['#studio', '#products', '#fluxion', '#partners', '#contact']) {
    assert.equal(await desktop.locator(section).isVisible(), true, section + ' is present on the homepage');
  }
  assert.equal(await desktop.locator('#fluxion .fluxion-roster li a').count(), 7);
  assert.equal(await desktop.locator('#partners .story-link').getAttribute('href'), 'https://rtstu.com/');
  assert.equal(await desktop.locator('#contact .story-social a').count(), 4);
  assert.equal(await desktop.locator('#contact .contact-email').getAttribute('href'), 'mailto:hi@xmzf.space');
  await desktop.evaluate(() => scrollTo({top:0,behavior:'instant'}));
  const originalAtlas = await desktop.locator('#atlas').elementHandle();
  await desktop.screenshot({ path: path.join(artifacts, 'home-desktop.png') });

  const [overviewToClerkBox, clerkBoxFrame] = await switchTo(desktop, 'clerkbox', '0');
  assertTrajectory(overviewToClerkBox, 'overview → ClerkBox');
  assert.match(new URL(desktop.url()).pathname, /\/work\/clerkbox\/$/);
  assert.equal(await originalAtlas.evaluate(canvas => canvas === document.querySelector('#atlas')), true,
    'product navigation retains the same WebGL canvas');
  assert.equal(await desktop.locator('#details #studio-desk').isVisible(), true);
  assert.ok(await desktop.locator('#details').evaluate(element => element.getBoundingClientRect().top >
    document.querySelector('#atlas').getBoundingClientRect().bottom), 'workflow stays below the 3D hero');
  await desktop.locator('#details [data-mode=parallel]').click();
  assert.equal((await desktop.locator('#flow-count').textContent()).trim(), '4');
  assert.equal((await desktop.locator('#flow-lanes').textContent()).trim(), '3');
  assert.match(await desktop.locator('#flow-script').textContent(), /await parallel/);
  await desktop.locator('[data-desk-step="3"]').click();
  assert.equal(await desktop.locator('[data-desk-step="3"]').getAttribute('aria-pressed'), 'true');
  assert.equal((await desktop.locator('#flow-selected').textContent()).trim(), '汇总');
  await desktop.screenshot({ path: path.join(artifacts, 'clerkbox-desktop.png'), fullPage: true });

  await desktop.evaluate(() => scrollTo({top:0,behavior:'instant'}));
  const [clerkBoxToJoule, jouleFrame] = await switchTo(desktop, 'joule', '1');
  assertTrajectory(clerkBoxToJoule, 'ClerkBox → Joule, including the outgoing pose');
  assert.notEqual(clerkBoxFrame, jouleFrame, 'products have different finished WebGL geometry');
  await desktop.locator('#bill-pace').scrollIntoViewIfNeeded();
  assert.equal(await desktop.locator('#bill-price').textContent(), '¥39/月');
  assert.match(await desktop.locator('#bill-saving').textContent(), /105\.48/);
  const plus = await desktop.locator('.receipt').screenshot();
  await desktop.locator('#bill-pace').selectOption('burst');
  assert.equal(await desktop.locator('#bill-price').textContent(), '¥133/月');
  assert.match(await desktop.locator('#bill-saving').textContent(), /11\.48/);
  await twoFrames(desktop);
  const pro = await desktop.locator('.receipt').screenshot();
  assert.equal(plus.equals(pro), false, 'Joule re-renders the cost comparison');
  await desktop.screenshot({ path: path.join(artifacts, 'joule-desktop.png'), fullPage: true });

  await desktop.evaluate(() => scrollTo({top:0,behavior:'instant'}));
  const [reversal, restoredJoule] = await switchTo(desktop, 'learn', '1', { returnTo: 'joule', reverseSelection: '3' });
  assert.ok(reversal.some(frame => frame.selection === '3' && frame.progress > 0 && frame.progress < 1),
    'rapid reversal begins from a visible intermediate Learn pose');
  assertTrajectory(reversal.filter(frame => frame.selection === '1'), 'return to Joule after an interruption');
  assert.ok(restoredJoule && restoredJoule !== '0', 'Joule continues to float after reversal');
  assert.equal(await desktop.locator('#demo').getAttribute('data-chapter'),'joule');
  assert.equal(await originalAtlas.evaluate(canvas => canvas === document.querySelector('#atlas')), true);
  await desktop.goBack();
  await ready(desktop, 'learn');
  await desktop.evaluate(() => scrollTo({top:0,behavior:'instant'}));
  await settled(desktop, '3');
  await desktop.goForward();
  await ready(desktop, 'joule');
  await settled(desktop, '1');

  const mobile = await browser.newPage({ locale: 'zh-CN', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  mobile.on('pageerror', error => errors.push(error.message));
  await mobile.addInitScript(captureAtlasFrames);
  await serveBuild(mobile);
  await mobile.goto(base);
  await ready(mobile, 'overview');
  await settled(mobile, 'overview');
  assert.equal(await mobile.locator('#reduce-motion').getAttribute('aria-pressed'), 'true');
  await checkWidth(mobile);
  await mobile.screenshot({ path: path.join(artifacts, 'home-mobile.png') });
  const [reduced] = await switchTo(mobile, 'podforge', '2');
  assert.ok(reduced.some(frame => frame.selection === '2'));
  assert.ok(reduced.filter(frame => frame.selection === '2').every(frame => frame.progress === 1),
    'reduced motion uses the final pose on the first frame');
  const firstDuration=await mobile.locator('#duration').textContent();
  await mobile.locator('#draft button').nth(1).click();
  await mobile.locator('#speaker').selectOption('A');
  await mobile.locator('#silence').selectOption('2');
  await mobile.locator('#line').fill('试着写一段新台词。');
  const selected=mobile.locator('#draft [aria-pressed=true]');
  assert.equal(await selected.getAttribute('data-speaker'),'A');
  assert.match(await selected.textContent(),/新台词。2s/);
  assert.notEqual(await mobile.locator('#duration').textContent(),firstDuration);
  await mobile.locator('#reset-draft').click();
  assert.equal(await mobile.locator('#duration').textContent(),firstDuration);
  await mobile.locator(linkSelector('learn')).click();
  await mobile.locator('[data-lesson="2"]').click();
  assert.match(await mobile.locator('.lesson:visible').textContent(),/最小值是 −1/);
  assert.equal(await mobile.locator('#coordinate').textContent(),'(2, -1)');
  await mobile.locator('#xval').press('ArrowRight');
  assert.equal(await mobile.locator('#coordinate').textContent(),'(2.1, -0.99)');
  await mobile.locator('.mast-brand').click();
  await mobile.locator('.menu-switch').click();
  assert.ok(await mobile.locator('#menu').isVisible());
  await mobile.keyboard.press('Escape');
  assert.equal(await mobile.locator('#menu').isVisible(),false);
  await mobile.locator('button[data-direction="1"]').click();
  await ready(mobile,'clerkbox');
  await mobile.keyboard.press('ArrowLeft');
  await ready(mobile,'overview');
  const touch=await mobile.context().newCDPSession(mobile);
  for(const [type,x] of [['touchStart',315],['touchMove',190],['touchMove',65],['touchEnd',0]]){
    await touch.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:500}]:[]});
  }
  await ready(mobile,'clerkbox');
  for(const [width,height] of [[320,568],[375,667],[430,932],[740,515],[768,1024],[1024,768],[1366,768]]) {
    await mobile.setViewportSize({width,height});
    await checkWidth(mobile);
    assert.ok(await mobile.evaluate(()=>{
      const bounds=s=>document.querySelector(s).getBoundingClientRect();
      const coast=bounds('.vista img');
      return coast.left<=0 && coast.right>=innerWidth-1 && bounds('.deck').bottom<=innerHeight+1;
    }), 'the background reaches both edges and controls fit at '+width);
  }
  await mobile.setViewportSize({width:390,height:844});
  await checkWidth(mobile);
  await mobile.goto(new URL('/work/clerkbox/', base).href);
  await ready(mobile, 'clerkbox');
  await settled(mobile, '0');
  await checkWidth(mobile);
  await mobile.screenshot({ path: path.join(artifacts, 'clerkbox-mobile.png'), fullPage: true });

  const fallback = await browser.newPage({ locale: 'zh-CN', reducedMotion: 'reduce' });
  fallback.on('pageerror', error => errors.push(error.message));
  await fallback.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...options) {
      return kind.startsWith('webgl') ? null : original.call(this, kind, ...options);
    };
  });
  await serveBuild(fallback);
  await fallback.goto(base);
  await ready(fallback, 'overview');
  await fallback.waitForFunction(() => {
    const poster = document.querySelector('#atlas-poster');
    return poster.complete && poster.naturalWidth > 0 && Number(getComputedStyle(poster).opacity) === 1;
  });
  assert.notEqual(await fallback.locator('#atlas').getAttribute('data-ready'), 'true');
  await fallback.locator(linkSelector('clerkbox')).click();
  await ready(fallback, 'clerkbox');
  await fallback.locator('#details [data-mode=parallel]').click();
  assert.equal((await fallback.locator('#flow-lanes').textContent()).trim(), '3');
  await fallback.locator(linkSelector('joule')).click();
  await ready(fallback, 'joule');
  await fallback.locator('#bill-pace').selectOption('burst');
  assert.equal(await fallback.locator('#bill-price').textContent(), '¥133/月');
  assert.deepEqual(errors, []);
  console.log('Browser checks passed: original marks, real intermediate WebGL frames, reversal, history, four demos, reduced motion, mobile widths and WebGL poster.');
} finally {
  await browser.close();
}

function linkSelector(chapter) {
  return '.gallery-nav .work-row[data-chapter=' + chapter + ']';
}

function ready(page, chapter) {
  return page.waitForSelector('#demo[data-interactive=true][data-chapter=' + chapter + ']');
}

function settled(page, selection) {
  return page.waitForSelector('#atlas[data-ready=true][data-atlas-moving=false][data-atlas-selection=' +
    JSON.stringify(selection) + ']');
}

function twoFrames(page) {
  return page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function checkWidth(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'mobile page fits viewport');
  assert.ok(await page.locator('.gallery-nav .work-row').evaluateAll(links => links.every(link => {
    const box = link.getBoundingClientRect();
    return box.left >= 0 && box.right <= innerWidth;
  })), 'all four product links fit the touch viewport');
}

async function switchTo(page, chapter, selection, reversal) {
  await page.evaluate(({ selector, reverse }) => {
    window.atlasProbe.frames = [];
    window.atlasProbe.lastBucket = null;
    window.atlasProbe.cancelPending = false;
    window.atlasProbe.reverse = reverse;
    document.querySelector(selector).click();
  }, {
    selector: linkSelector(chapter),
    reverse: reversal ? { selector: linkSelector(reversal.returnTo), selection: reversal.reverseSelection } : null,
  });
  if (reversal) await page.waitForFunction(() => window.atlasProbe.cancelPending);
  await settled(page, selection);
  const frames = await page.evaluate(() => window.atlasProbe.frames);
  const last = frames.findLast(frame => frame.selection === selection && frame.progress === 1 && frame.signature !== null);
  assert.ok(last && last.signature !== '0', 'final draw sampled from the WebGL canvas');
  return [frames, last.signature];
}

function assertTrajectory(frames, label) {
  const intermediate = frames.filter(frame => frame.progress > 0 && frame.progress < 1);
  assert.ok(new Set(intermediate.map(frame => frame.progress)).size >= 3, label + ' has multiple intermediate frames');
  const pixels = intermediate.filter(frame => frame.signature !== null).map(frame => frame.signature);
  assert.ok(new Set(pixels).size >= 2, label + ' changes real framebuffer content during the animation: ' +
    intermediate.map(frame => frame.progress + '=' + (frame.signature ?? 'unsampled')).join(', '));
}

function captureAtlasFrames() {
  const raf = window.requestAnimationFrame.bind(window);
  const probe = { frames: [], reverse: null, cancelPending: false, lastKey: null, lastBucket: null };
  window.atlasProbe = probe;
  const sampler = document.createElement('canvas');
  sampler.width = 40;
  sampler.height = 28;
  const read = sampler.getContext('2d', { willReadFrequently: true });

  // The renderer releases its default framebuffer after compositing. Read a
  // small thumbnail immediately after a rendered callback and sample only once
  // per time bucket. The separate FPS script does not install this probe.
  window.requestAnimationFrame = callback => raf(time => {
    callback(time);
    const canvas = document.querySelector('#atlas[data-ready=true]');
    if (!canvas) return;
    const { atlasSelection: selection, atlasProgress: progressValue } = canvas.dataset;
    const key = selection + ':' + progressValue;
    if (!selection || key === probe.lastKey) return;
    probe.lastKey = key;
    const progress = Number(progressValue);
    const bucket = selection + ':' + Math.floor(progress * 8);
    let signature = null;
    if (bucket !== probe.lastBucket) {
      probe.lastBucket = bucket;
      read.clearRect(0, 0, 40, 28);
      read.drawImage(canvas, 0, 0, 40, 28);
      const bytes = read.getImageData(0, 0, 40, 28).data;
      if (bytes.some(byte => byte !== 0)) {
        let hash = 2166136261;
        for (const byte of bytes) hash = Math.imul(hash ^ byte, 16777619);
        signature = (hash >>> 0).toString(16);
      }
    }
    probe.frames.push({ selection, progress, signature });
    if (probe.reverse?.selection === selection && progress >= 0.20 && progress < 1) {
      const reverse = probe.reverse;
      probe.reverse = null;
      probe.cancelPending = true;
      document.querySelector(reverse.selector).click();
    }
  });
}
