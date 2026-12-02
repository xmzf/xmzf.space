export type ProductId = "clerk" | "joule" | "learn" | "pf";

export interface Product {
  id: ProductId;
  index: string;
  name: string;
  kind: string;
  claim: string;
  body: string;
  accent: string;
  /** The app-icon chip: a plate in the product's own colours, so a mark drawn
      for a dark ground (ClerkBox) still reads on a light one. */
  logo: string;
  backdrop: string;
  site: string;
  cta: string;
  specs: { dt: string; dd: string }[];
  links: { label: string; href: string }[];
}

export const PRODUCTS: Product[] = [
  {
    id: "clerk",
    index: "01",
    name: "ClerkBox",
    kind: "AI 桌面工作台",
    claim: "你的 AI 同事，运行在自己的电脑上。",
    body: "开源、本地优先的 AI 桌面工作台。多模型对话、工具执行、子 Agent 与技能放在同一个窗口里，会话与记忆都留在本地。",
    accent: "#C8F169",
    logo: "/img/chip-clerk.png",
    backdrop: "/img/bd-clerk.jpg",
    site: "https://clerkbox.xmzf.space/",
    cta: "下载 ClerkBox",
    specs: [
      { dt: "工具循环", dd: "ReAct，每轮最多 100 步" },
      { dt: "安全", dd: "危险命令需确认，写文件自动备份，可撤回与回滚" },
      { dt: "扩展", dd: "子 Agent、技能市场、目标模式" },
      { dt: "平台", dd: "Windows · macOS · Linux" },
    ],
    links: [
      { label: "下载", href: "https://clerkbox.xmzf.space/#download" },
      { label: "产品站", href: "https://clerkbox.xmzf.space/" },
    ],
  },
  {
    id: "joule",
    index: "02",
    name: "Joule",
    kind: "Token Plan",
    claim: "一个 Key，接进国产模型。",
    body: "AI 编程订阅。一个 Key 接进 DeepSeek、GLM、Kimi、MiniMax 的在售模型，兼容 OpenAI 与 Anthropic 协议。按月购买，到期就停，没有隐式自动扣费。",
    accent: "#F07A0A",
    logo: "/img/chip-joule.png",
    backdrop: "/img/bd-joule.jpg",
    site: "https://joule.xmzf.space/",
    cta: "查看订阅",
    specs: [
      { dt: "额度", dd: "5 小时窗口、周上限、月额度三层，重置时间可见" },
      { dt: "透明", dd: "模型广场与控制台，每笔用量逐笔可查" },
      { dt: "免费", dd: "MiniMax M3 Free、M3.1 Flash 限时免费，按日 token 独立计" },
    ],
    links: [
      { label: "查看订阅", href: "https://joule.xmzf.space/#pricing" },
      { label: "接入文档", href: "https://joule.xmzf.space/docs" },
      { label: "使用约定", href: "https://joule.xmzf.space/agreement.html" },
    ],
  },
  {
    id: "learn",
    index: "03",
    name: "vAI Learn",
    kind: "AI 学习导师",
    claim: "拍一道题，学会一道题。",
    body: "上传题目照片或直接输入问题。AI 分步讲解、画图演示、语音陪读，讲完还会反过来问你，确认你真的懂了。",
    accent: "#2F5BEA",
    logo: "/img/chip-learn.png",
    backdrop: "/img/bd-learn.jpg",
    site: "https://learn.xmzf.space/",
    cta: "开始使用",
    specs: [
      { dt: "学科", dd: "数学、物理、化学等" },
      { dt: "讲解", dd: "图形可视化与语音提问" },
      { dt: "记录", dd: "学习记录云端保存，跨设备同步" },
    ],
    links: [
      { label: "开始使用", href: "https://learn.xmzf.space/api/login" },
      { label: "了解功能", href: "https://learn.xmzf.space/#features" },
    ],
  },
  {
    id: "pf",
    index: "04",
    name: "PodForge",
    kind: "播客工坊",
    claim: "把想法，锻造成能听的播客。",
    body: "说出主题、上传资料，工坊替你联网研究、写稿、配音，几分钟交付一条可下载的完整播客。把内容交给工具，把判断留给自己。",
    accent: "#FF7A29",
    logo: "/img/chip-pf.png",
    backdrop: "/img/bd-pf.jpg",
    site: "https://pf.xmzf.space/",
    cta: "开始创作",
    specs: [
      { dt: "研究", dd: "动笔前先检索、读资料，来源可追溯" },
      { dt: "把关", dd: "文稿先给你看，确认满意才配音，随时打回重写" },
      { dt: "成品", dd: "逐段配音、拼接、响度统一，导出完整 MP3；多种音色可选" },
      { dt: "使用", dd: "当前免费开放核心功能，热土账号登录；作品版权归你" },
    ],
    links: [
      { label: "开始创作", href: "https://pf.xmzf.space/app" },
      { label: "先听一段", href: "https://pf.xmzf.space/#listen" },
      { label: "产品站", href: "https://pf.xmzf.space/" },
    ],
  },
];

export interface Plan {
  id: string;
  name: string;
  price: string;
  win: string;
  week: string;
  quota: string;
  conc: string;
  rates: { model: string; req: string; cap: string }[];
}

export const PLANS: Plan[] = [
  {
    id: "lite",
    name: "Lite",
    price: "约 $1.3",
    win: "$1.5",
    week: "$4",
    quota: "$8",
    conc: "3",
    rates: [
      { model: "Kimi K3.1 Pro", req: "27", cap: "$2" },
      { model: "GLM-5.3", req: "46", cap: "$2" },
      { model: "DeepSeek V4.1 Flash", req: "482", cap: "$8" },
      { model: "Kimi K2.6", req: "58", cap: "$4" },
    ],
  },
  {
    id: "plus",
    name: "Plus",
    price: "约 $5.6",
    win: "$10",
    week: "$25",
    quota: "$50",
    conc: "5",
    rates: [
      { model: "Kimi K3.1 Pro", req: "181", cap: "$12" },
      { model: "GLM-5.3", req: "307", cap: "$12" },
      { model: "DeepSeek V4.1 Flash", req: "3,217", cap: "$50" },
      { model: "Kimi K2.6", req: "392", cap: "$25" },
    ],
  },
  {
    id: "pro",
    name: "Pro",
    price: "约 $19",
    win: "$30",
    week: "$75",
    quota: "$150",
    conc: "10",
    rates: [
      { model: "Kimi K3.1 Pro", req: "543", cap: "$37" },
      { model: "GLM-5.3", req: "921", cap: "$37" },
      { model: "DeepSeek V4.1 Flash", req: "9,652", cap: "$150" },
      { model: "Kimi K2.6", req: "1,178", cap: "$75" },
    ],
  },
];

export const SERVICES = [
  { no: "S—01", name: "网站", desc: "信息架构、设计、开发与部署", mail: "网站项目" },
  { no: "S—02", name: "品牌", desc: "字标、配色、基础识别与延展", mail: "品牌项目" },
  { no: "S—03", name: "交互", desc: "产品界面、动效与叙事体验", mail: "交互项目" },
  { no: "S—04", name: "维护", desc: "上线后的内容更新与功能迭代", mail: "维护项目" },
];

export const MEMBERS = [
  { no: "01", name: "XMZF vAI", desc: "AI 产品 · 创意服务", href: "/" },
  { no: "02", name: "热土工作室", desc: "IT / 科技团队", href: "https://rtstu.com/" },
  { no: "03", name: "新启年工作室", desc: "系统软件 · 网站开发", href: "https://newera2625.top/" },
  { no: "04", name: "LaswI 工作室", desc: "独立开发 · 应用与文创", href: "https://laswi.com.cn/" },
  { no: "05", name: "源点开箱 · NexaBox", desc: "开发 · 视频 · 文学", href: "https://nexabox.de/" },
  { no: "06", name: "TX 工作室", desc: "桌面工具 · PE 维护", href: "https://txgzsgw.mysxl.cn/" },
  { no: "07", name: "星数流光工作室", desc: "Web · 数据可视化 · 开源", href: "https://xslg.qnawa.cn/" },
];

export const SOCIALS = [
  { label: "Bilibili", href: "https://b23.tv/89YwEi4" },
  { label: "X / Twitter", href: "https://x.com/xmzfstudio?s=21" },
  { label: "YouTube", href: "https://www.youtube.com/@XMZFstudio" },
  { label: "GitHub", href: "https://github.com/XMZF-vAI" },
];
