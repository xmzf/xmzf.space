import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://xmzf.space',
  output: 'static',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
});
