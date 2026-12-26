export const works = [
  {
    id: 'clerkbox', name: 'ClerkBox', label: '本地 AI 工作台', mark: '/brands/clerkbox.png',
    summary: '在同一个工作区里，让多个 AI 助手分工处理本地文件。',
    detail: '分配核对任务，再把结果汇总到一起。',
    action: '编排工作流', href: 'https://clerkbox.xmzf.space/',
  },
  {
    id: 'joule', name: 'Joule', label: 'AI 编程订阅', mark: '/brands/joule.png',
    summary: '给日常 AI 编程一个固定月费，每月 9 元起。',
    detail: '根据模型用量，比较月费和按量花费。',
    action: '试算月费', href: 'https://joule.xmzf.space/',
  },
  {
    id: 'podforge', name: 'PodForge', label: '播客制作', mark: '/brands/podforge.svg',
    summary: '从一个选题开始，写下两位主持人的对话，做成一期播客。',
    detail: '分配台词、逐段改稿，合成双人播客。',
    action: '编辑双人稿', href: 'https://pf.xmzf.space/',
  },
  {
    id: 'learn', name: 'vAI Learn', label: '学习辅导', mark: '/brands/learn.png',
    summary: '拍下题目，跟着公式和图解，一步步看懂解题过程。',
    detail: '通过抛物线理解配方与最小值的关系。',
    action: '试一道题', href: 'https://learn.xmzf.space/',
  },
  {
    id: 'search', name: 'vAI Search', label: '多引擎搜索', mark: '/brands/search.png',
    summary: '一次搜索，汇集多个来源。用 AI 追问，沿着引用找到原文。',
    detail: '跨来源查找网页、图片、论文和代码。',
    action: '试试搜索', href: 'https://s.xmzf.space/',
  },
] as const;

const englishCopy = {
  clerkbox: {
    label: 'Local AI workspace', summary: 'Give AI assistants different jobs on your local files in one workspace.',
    detail: 'Split a review into tasks and bring the findings together.', action: 'Build a workflow',
  },
  joule: {
    label: 'AI coding plans', summary: 'Code with AI for a flat monthly fee, starting at ¥9.',
    detail: 'Compare a subscription with pay-as-you-go pricing.', action: 'Estimate costs',
  },
  podforge: {
    label: 'Podcast production', summary: 'Turn a topic into a conversation between two hosts, then produce an episode.',
    detail: 'Assign lines, edit the script and generate voices.', action: 'Edit a script',
  },
  learn: {
    label: 'Study companion', summary: 'Take a photo of a problem and follow the solution with formulas and diagrams.',
    detail: 'Find the minimum of a parabola by completing the square.', action: 'Try a problem',
  },
  search: {
    label: 'Multi-engine search', summary: 'Search across sources, ask AI follow-ups and trace answers back to the originals.',
    detail: 'Find web pages, images, papers and code in one place.', action: 'Try a search',
  },
};

export function catalog(en: boolean) {
  return works.map(work => en ? { ...work, ...englishCopy[work.id] } : work);
}
