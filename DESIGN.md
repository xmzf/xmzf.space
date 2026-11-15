# XMZF vAI — 主站设计规范（2026 改版）

## 定位
一本可交互的产品目录。暖米色纸张底、黑色文字、细微纸纹；每个产品一个点缀色。
不用深色玻璃与霓虹，用印刷品的克制换取质感。

## 视觉令牌
- 纸 `--paper #ECE9E2` / 深纸 `--paper-2 #E3DFD6` / 墨 `--ink #141412`
- 产品色：ClerkBox `#6E9A12`、Joule `#F07A0A`、Learn `#2F5BEA`、PodForge `#FF7A29`
- 字体：DM Sans（本地 ttf）+ 系统中英文字体；等宽用 ui-monospace
- 版心 1440，页面留白 `--g: clamp(20px,4vw,56px)`

## 页面结构
1. 首屏：巨型中文标题「把 AI 做成〔胶囊〕趁手的工具。」胶囊内轮播四个产品标志；点阵画布随指针散开；右上角广州实时时间。
2. 产品目录：四栏，编号 + 标志 + 名称 + 类别，悬停时底部色条推进。
3. 四个产品跨页：左文案右演示，文案与演示左右交替。
   - ClerkBox：桌面应用窗口，逐条播放 ReAct 工具循环。
   - Joule：能量表，切换三档时价格与三层额度、模型请求数同步更新。
   - vAI Learn：作业纸，勾股三角形自动描线，三步话术轮播。
   - PodForge：节目卡片，三步流程依次亮起，声波条错落升起，播放线扫过。
4. 工作室：四项服务超大字列表，悬停整行反色。
5. 关于：旧名「XMZF Studio」「vAI」被橙线依次划去。
6. Fluxion：全黑章节，成员名绕轨缓转，治理数字滚动计数。
7. 联系：大字邮箱 + 复制按钮；页脚为巨型字标。

## 交互约定
- 档位与步骤都用 `role=radio` / `role=tab`，支持方向键。
- 所有演示在进入视口时触发一次（`enter` 事件），不循环打扰。
- `prefers-reduced-motion` 时全部退化为静态可见。
- 关闭 JS 时所有内容与外链仍完整可读。

## 部署清单
- 上线文件：`index.html`、`styles.css`、`app.js`、`fonts.css`、`404.html`、`sitemap.xml`
- 新增资源：`assets/joule-glyph.png`、`assets/podforge.svg`、`assets/podforge-glyph.svg`
- 已废弃：`fluid.js`（旧流体画布）、`fluid-test.html`、`index-en.html`
