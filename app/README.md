# XMZF vAI 工作室官网

XMZF vAI 工作室官网采用 Astro 静态输出、TypeScript 与 Three.js。首页用一个可展开的三维折带连接四个产品入口，随后介绍工作室、合作服务、Fluxion 联盟、热土工作室和社交媒体。ClerkBox 的工作流预览和 Joule 的订阅比较可操作。PodForge 和 vAI Learn 已有场景入口。

## 本地运行

使用 Node.js 24 和 npm，版本见 `.node-version`。在本目录运行以下命令，然后打开终端给出的本地地址。

```sh
npm ci
npm run dev
```

- `npm run check` 执行 Astro 和 TypeScript 检查。
- `npm test` 验证 ClerkBox 解析结果与 Joule 计价、窗口额度和无推荐结果。
- `npm run build` 生成可部署的 `dist/`。
- `npm run preview` 启动构建产物的本地预览。
- `npm run test:browser` 运行浏览器回归。先保持开发服务器运行，或在另一终端执行 `npm run preview -- --port 4321`。脚本默认访问 `http://127.0.0.1:4321/`，可用 `PREVIEW_URL` 指向其他本地端口。Windows 优先使用已安装的 Chrome，其他环境可执行 `npx playwright install chromium`。通过 `CHROME_PATH` 可指定浏览器可执行文件。回归截图写入 `artifacts/`。

## 操作样例

- 从首页进入 ClerkBox，切换「串行」和「并行」。两种模式都是四个步骤。并行时前三步分成三路，在「汇总」处合并。打开脚本可核对数据来源。
- 打开 Joule，试算 DeepSeek V4 Pro 的 4,000 万 Token。按估算假设，均匀使用时按量约 ¥144.48，符合条件的最低价档为 Plus（¥39），预计每月省 ¥105.48。将同样的用量集中到五小时，额度检查会切换到 Pro（¥133）。展示采用 2026-12-03 套餐与费率快照，美元兑人民币按示例汇率 7.00 折算。

工程结构、场景扩展和第三阶段发布步骤见 [架构与交接](docs/architecture.md)。产品来源、Apache 许可证及报价更新步骤见 [产品适配层交接](src/products/SOURCES.md)。
