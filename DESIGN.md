# XMZF vAI — 主站设计规范（2026 改版 · React + Liquid Glass）

## 技术栈
- React 19 + Vite 8 + TypeScript，源码在 `app/`
- 界面全部用 [glisse](https://github.com/0kzh/glisse)（iOS 26 Liquid Glass 的 React 实现）搭建
- 首页的镜头飞行用 [scroll-world](https://github.com/oso95/scroll-world) 的 scrub 引擎（`app/src/vendor/scrub-engine.js`）
- 源码在 `app/`，构建产物在仓库根目录（静态托管直接服务根目录）

```sh
cd app && npm ci && npm run build
# 再把 app/dist 的内容复制到仓库根目录，或直接跑根目录的 ./build.sh
```

## 视觉方向
深空底色 + 玻璃。玻璃必须有东西可折射：每个产品舞台与飞行场景都带
`data-glisse-backdrop`，否则玻璃只剩一圈轮廓。颜色只用 `--lg-*` 变量与
产品色，不覆盖组件自身的材质。

| 用途 | 色值 |
| --- | --- |
| 页面底 | `#08080c` |
| ClerkBox | `#C8F169` |
| Joule | `#F07A0A` |
| vAI Learn | `#2F5BEA` |
| PodForge | `#FF7A29` |

## 首页：镜头飞行
scroll-world 引擎负责相机，React 负责玻璃上的字。

1. `Flight.tsx` 挂载引擎（6 个场景，`diveScroll 1.05`），并把引擎自己的
   文案层、导航、进度条藏掉，换成本站的玻璃组件。
2. React 的文案层按引擎同一套数学算每个场景的透明度与位移，所以两者严丝合缝。
3. 场景静帧在 `app/public/img/scene-*.jpg`，由 `app/tools/scenes.py` 生成
   （透视网格地面 + 悬浮积木 + 光晕）。
4. 滑过飞行段后 `.flew` 隐藏引擎的固定层，页面回到普通滚动。

## 产品区
四个产品各占一跨页：左文案右演示。
- ClerkBox：桌面窗口，按钮重放一轮 ReAct 工具循环，遇到危险命令弹出确认。
- Joule：SegmentedControl 切三档，价格、三层额度（Progress）与模型请求数联动。
- vAI Learn：SegmentedControl 切三步，勾股三角形随场景描线。
- PodForge：三步依次亮起，声波条随播放推进。

## 其余
- 工作室：超大字服务列表，每行一个 Menu。
- Fluxion：ScrollArea 装成员列表，治理数字滚动计数，章程摘要用 Dialog。
- 联系：邮箱复制用 Button；写信表单用 Modal（RadioGroup + Input）；常见问题用 Sheet。

## 无障碍
所有无可见文字的控件都带 `aria-label`；Dialog / Modal / Sheet 都有标题；
图标只传 SVG、不在组件内定尺寸定色；减少动效由组件库与 `prefers-reduced-motion` 共同处理。

## 部署清单
- 根目录：`index.html`、`assets/`、`img/`、`build.sh`
- 源码：`app/`（`npm ci && npm run build`）
- 废弃：`styles.css`、`app.js`、`fluid.js`（旧静态版，已移除）
