# XMZF vAI 独立 AI 产品工作室

Astro 静态站。首页和四个产品共用海岸场景，支持拖动三维雕塑、触摸滑动、键盘切换、暂停动效和可选海浪声。四个产品均有可直达的独立地址，演示在浏览器本地运行。

## 本地运行

在本目录使用 Node.js 24 和 npm。

```sh
npm ci
npm run dev
```

开发时编辑 `src/` 和 `public/`。修改三维形状或材质后运行 `npm run posters`，更新五个透明 WebP 回退图。修改其他内容不需要重新渲染它们。

## 检查和发布

```sh
npm run check
npm test
npm run build
npm run test:browser
```

浏览器检查和静态渲染都使用 Playwright Chromium。可提前运行 `npx playwright install chromium`，也可将 `CHROME_PATH` 指向已有的 Chromium。默认回归在进程内读取本地 `dist/`，无需启动服务器。可使用 `PREVIEW_URL` 指定其他预览地址。截图保存在 `artifacts/`。

仓库根目录同时提交了静态部署产物。在仓库根目录执行 `./build.sh` 同步它们，再检查 Git 差异。切勿直接改写根目录生成的 HTML、JS 和 CSS。发布前确认目标分支和托管配置。

- [交互与目录](docs/architecture.md)
- [动效和性能检查](docs/performance.md)
- [产品数据、计价和来源](src/products/SOURCES.md)
