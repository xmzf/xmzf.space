# 架构与交接

## 页面与数据流

Astro 生成首页 `/` 和 `/work/clerkbox/`、`/work/joule/`、`/work/podforge/`、`/work/learn/` 四个可直达的作品路由。路由复用 `Workbench.astro`，构建时按路由确定打开的章节。页面正文、导航和正式产品入口由 HTML 提供。`site.css` 负责桌面与移动端的布局和焦点样式。

| 模块 | 职责 |
| --- | --- |
| `src/components/Workbench.astro` | 章节面板、工作流选择、账单表单、产品索引和展台画布。`data-panel` 标识面板，`data-chapter` 标识作品链接。 |
| `src/core/state.ts` | 章节标识、页面标题、路径解析和 `StageState`。 |
| `src/core/controller.ts` | 连接页面交互、历史记录、产品逻辑与场景。根据同一份业务结果更新 DOM 和三维视图。 |
| `src/products/` | 可在浏览器中运行的原产品逻辑和适配函数。浏览器只接收公开演示所需的数据。 |
| `src/components/Desk.astro`、`src/styles/desk.css` | ClerkBox 详情中的桌面工作区和可操作的工作流。 |
| `src/components/StudioStory.astro`、`src/styles/story.css` | 工作室介绍、合作服务、产品目录、Fluxion、热土工作室和社交链接。 |
| `src/products/catalog.ts`、`public/brands/` | 产品定位、链接及四个产品的原始标志。 |
| `src/scene/atlas.ts` | 首页和四个产品入口共用的三维折带、可打断的选中转场和首屏渲染。 |
| `src/scene/stage.ts` | Joule、PodForge、vAI Learn 详情共用的按需 WebGL 渲染器。 |
| `src/scene/chapters.ts`、`fabrication.ts` | 双联账单、播客稿带、函数图及其材质。 |

## 首屏与作品切换

首页和各产品页首屏使用同一个 `#atlas` Canvas。每个作品有一个三维目标形态。切换会从当前形态重新插值，同步更新对应产品标题与摘要。原生链接提供深链接及前进后退。控制器处理焦点、详情显示和系统的减少动态效果设置。WebGL 暂不可用时显示 `public/atlas-poster.webp`，HTML 导航和作品入口正常使用。

ClerkBox 工作区位于产品详情。标题栏、侧栏、会话和工作流组件参考原仓 `TitleBar.tsx`、`Sidebar.tsx`、`MessageItem.tsx`、`WorkflowRenderer.tsx` 和 `WorkflowGraph.tsx`。串行与并行的阶段、步骤和并行度取自 `getWorkflow()`。可用键盘选择步骤，打开脚本可以核对解析输入。

## 三维详情场景

有 WebGL 的产品详情接近视口时，才加载 `createStage(canvas)`。返回的 `update(state)` 接收场景状态，`dispose()` 释放资源。Joule 两张票据沿中线展开，更新用量时在现有纹理上重绘金额。渲染失败时保留 HTML 表单和票面金额。首屏与详情都在切入后台或过渡结束时停止连续绘制。实测方法与帧间隔见 [交互性能记录](performance.md)。

## 内容来源

工作室原站的公开文本和链接用于核对工作室名称、业务、联系邮箱和 Bilibili、X、YouTube 与 GitHub 的官方入口。联盟列表与 [Fluxion 官网](https://fluxion.xmzf.space/) 核对。热土工作室按合作伙伴展示，同时出现在成员列表。产品标志各自原样取自原项目的 `src/assets/icon.png`（ClerkBox）、`public/logo-mark-v2.png`（Joule）、`public/icon.svg`（PodForge）和 `public/logo.png`（vAI Learn）。

## Joule 估算口径

当前估算使用三个公开且已核对的付费模型。每个基准请求按 20,000 输入（其中 18,000 命中缓存）与 2,000 输出分配。按量金额由公开用量口径计算，按示例汇率换算成人民币，与商城档位标价比较。程序分别检查五小时滚动额度、自然周、自然月及单模型月额度。均匀使用场景取四个完整的东八区自然周、每天一次会话。集中一周取七天等额会话，五小时集中把当月用量放在一个窗口。估算以全新额度及单模型为前提。覆盖用量的最低档若缺少价格优势，界面展示按量付费更合适。结算金额以正式商城为准。

发布前核对公开模型目录、`PLANS`、模型费率、单模型额度以及商城结算价格。随后同步修改快照日期、样例与断言。测试至少覆盖均匀使用和五小时集中得到不同套餐、单模型额度提前触发、超出所有档位及按量更便宜。

## 第三阶段接入剩余两章

先在 `src/products/` 读取仓内许可允许公开的样本，写清楚来源版本、适配文件和输入输出，再在现有面板接入控件和状态。显示值由产品适配函数计算，Three.js 负责表达当前选中的段落或步骤。将导航、状态、回退和正常交互连在一起后，再补每个作品的正式详情内容。

**PodForge** 以 `D:/blog/podforge/public/app.js` 的 `renderDraft()`（第 472 行）、确认编辑处理（第 498 行）、`/api/tts` 请求构造（第 530 行）为依据。选取可公开的固定 A/B 文稿，支持编辑现有段落，确认时生成原产品格式的 `text`、`pause_after` 和 `voice_id`。把高亮定位到对应主持人的段落。分段位置只表示稿件顺序。附带试听时，用明确标记的原稿录音。验收应覆盖键盘选择与编辑、正确读回已确认的文本、主持人音色与停顿、保留段落顺序，以及整个演示离线运行。

**vAI Learn** 复用 `D:/vAI  learn/src/demo-seed.js` 第 93 行的「二次函数最值与图象」样题，参照同仓 `public/js/app.js` 第 549 行调用 `public/js/render.js` 的 `VAIRender.mount`（第 104 行）。复用已有题干和讲解，将「配方」与「找最值」对应到场景节点。验收应覆盖 `(x−2)²−1`、顶点 `(2,−1)`、最小值 `−1`，以及关闭 WebGL 后仍能用 HTML 读取公式和解释。需要公式依赖时，使用仓内 KaTeX 文件并核对字体和公式渲染。

每章完成后，确认深链接可直达、浏览器返回有效、键盘可切步骤、减少动态效果与 WebGL 禁用可用。桌面与移动端都截图核对展品、控件和下方内容的边界。性能测量记录视口、设备、浏览器、是否启用 GPU、首帧耗时和交互帧时间。软件渲染适合验证基本可用性，真机数据用于判断帧率。

## 整站发布

第三阶段完成后，核对当前绑定 `xmzf.space` 的 GitHub 仓库与 Cloudflare Pages 生产分支。Pages 的构建命令为 `npm run build`，输出目录为 `dist`。构建根目录以官网在目标仓库中的实际位置为准。先验收静态构建，再将最终代码推送到已绑定的生产分支。部署后检查主域名、四个作品的直接访问、资源路径和站外产品入口。
