import { chromium } from 'playwright';
import { build } from 'esbuild';
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const bundle = await build({
  entryPoints: ['src/scene/chrome.ts'],
  bundle: true,
  write: false,
  globalName: 'art',
  format: 'iife',
});
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text());
  });
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  for (const chapter of process.argv.length > 2
    ? process.argv.slice(2)
    : ['overview', 'clerkbox', 'joule', 'podforge', 'learn', 'search']) {
    const image = await page.evaluate((id) => {
      const canvas = document.createElement('canvas');
      const model = art.sculpture(canvas, id);
      model.size(1400);
      model.draw(1);
      const url = canvas.toDataURL();
      model.dispose();
      return url.split(',')[1];
    }, chapter);
    const file = await sharp(Buffer.from(image, 'base64')).resize(1000).webp({ quality: 92 }).toBuffer();
    await writeFile('public/' + chapter + '.webp', file);
  }
} finally {
  await browser.close();
}
