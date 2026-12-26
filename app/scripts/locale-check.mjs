import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { base, serveBuild } from './fixture.mjs';

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  for (const locale of ['en-US', 'zh-CN']) {
    const page = await browser.newPage({ locale, reducedMotion: 'no-preference' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.clock.setFixedTime(new Date(2026, 11, 25, 12));
    await page.addInitScript(() => { window.WebGL2RenderingContext = undefined; });
    await serveBuild(page);
    await page.goto(base + 'work/search/?from=home#details').catch(error => {
      if (!error.message.includes('ERR_ABORTED')) throw error;
    });
    const ready = () => page.waitForSelector('#demo[data-interactive=true]');
    await ready();
    const en = locale.startsWith('en');
    assert.equal(await page.locator('html').getAttribute('lang'), en ? 'en' : 'zh-CN');
    assert.equal(new URL(page.url()).hash, '#details');
    assert.equal(await page.locator('.search-box').isVisible(), true);
    await page.evaluate(() => scrollTo({top:0,behavior:'instant'}));
    await page.waitForSelector('.snow:not(.paused) i');
    await page.locator('#reduce-motion').click();
    assert.equal(await page.locator('.snow').isVisible(), false);
    for (const width of [320,390,820,900,1440]) {
      await page.setViewportSize({ width, height: width === 820 ? 1180 : 844 });
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.equal(overflow, 0, locale + ' ' + width);
      if (process.env.SHOTS && en) {
        await page.screenshot({path:'artifacts/hero'+width+'.jpg'});
        await page.locator('#details').screenshot({path:'artifacts/search'+width+'.jpg'});
        await page.evaluate(() => scrollTo({top:0,behavior:'instant'}));
      }
    }
    await page.locator('#language').click();
    await ready();
    assert.equal(await page.locator('html').getAttribute('lang'), en ? 'zh-CN' : 'en');
    assert.equal(new URL(page.url()).hash, '#details');
    assert.equal(new URL(page.url()).searchParams.get('from'),'home');
    await page.goto(base);
    await ready();
    assert.equal(await page.locator('html').getAttribute('lang'), en ? 'zh-CN' : 'en');
    await page.locator('.work-row[data-chapter=search]').click();
    await page.locator('input[name=q]').fill('ocean & 海');
    await page.locator('input[value=scholar]').check();
    await page.route('https://s.xmzf.space/**', route => route.fulfill({body:'ok'}));
    const request = page.waitForRequest('https://s.xmzf.space/**');
    await page.locator('.query button').click();
    const url = new URL((await request).url());
    assert.equal(url.pathname, '/search');
    assert.equal(url.searchParams.get('q'), 'ocean & 海');
    assert.equal(url.searchParams.get('v'), 'scholar');
    assert.deepEqual(errors, []);
    await page.close();
    console.log(locale, 'passed');
  }
} finally { await browser.close(); }
