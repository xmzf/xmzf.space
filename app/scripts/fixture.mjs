import { resolve, sep } from 'node:path';

export const base = process.env.PREVIEW_URL || 'https://studio.test/';

// Serve the exact build artifacts in-process so CI needs no port or external network.
export async function serveBuild(page) {
  if (process.env.PREVIEW_URL) return;
  const dist = resolve('dist');
  await page.route(base + '**', (route) => {
    let path = new URL(route.request().url()).pathname;
    if (path.endsWith('/')) path += 'index.html';
    const file = resolve(dist, '.' + path);
    if (!file.startsWith(dist + sep)) return route.abort();
    return route.fulfill({ path: file });
  });
}
