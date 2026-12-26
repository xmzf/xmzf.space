import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

// Sample callbacks during the atlas transitions without the pixel-readback probe.
import { base, serveBuild } from './fixture.mjs';
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

try {
  const samples = [];
  for (let pass = 1; pass <= 3; pass++) {
    const context = await browser.newContext({ locale: 'zh-CN', viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await serveBuild(page);
    await page.goto(base);
    await ready(page, 'overview');
    const payload = await page.evaluate(() => performance.getEntriesByType('resource')
      .filter(r => new URL(r.name).pathname.endsWith('.js')).reduce((sum, r) => sum + r.decodedBodySize, 0));
    await page.waitForTimeout(800);
    const overviewToClerkBox = await record(page, '.gallery-nav [data-chapter=clerkbox]');
    await ready(page, '0');
    const clerkBoxToJoule = await record(page, '.gallery-nav [data-chapter=joule]');
    await ready(page, '1');
    const jouleToOverview = await record(page, '.mast-brand[data-chapter=overview]');
    samples.push({ pass, readyJSBytes: payload, overviewToClerkBox, clerkBoxToJoule, jouleToOverview });
    await context.close();
  }
  const data = { chrome: browser.version(), renderer: 'Chrome headless + ANGLE SwiftShader', viewport: '1440 x 900 @ 1', samples };
  await mkdir('artifacts', { recursive: true });
  await writeFile('artifacts/motion-atlas.json', JSON.stringify(data, null, 2));
  console.log(JSON.stringify(data));
} finally {
  await browser.close();
}

function ready(page, selection) {
  return page.waitForSelector('#atlas[data-ready=true][data-atlas-moving=false][data-atlas-selection=' +
    JSON.stringify(selection) + ']');
}

function record(page, selector) {
  return page.evaluate(selector => new Promise(resolve => {
    const target = document.querySelector(selector);
    if (!target) throw new Error('Missing interaction: ' + selector);
    requestAnimationFrame(start => {
      const intervals = [];
      let previous = start;
      target.click();
      function frame(time) {
        intervals.push(time - previous);
        previous = time;
        if (time - start < 1000) return requestAnimationFrame(frame);
        intervals.sort((a, b) => a - b);
        const percentile = n => Number(intervals[Math.ceil(n * intervals.length) - 1].toFixed(1));
        resolve({ frames: intervals.length, p50ms: percentile(.5), p95ms: percentile(.95), maxMs: percentile(1), over50ms: intervals.filter(d => d > 50.5).length });
      }
      requestAnimationFrame(frame);
    });
  }), selector);
}
