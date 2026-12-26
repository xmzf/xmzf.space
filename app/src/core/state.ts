export const chapters = ['overview', 'clerkbox', 'joule', 'podforge', 'learn', 'search'] as const;
export type Chapter = typeof chapters[number];

export const titles: Record<Chapter, string> = {
  overview: 'XMZF vAI · 独立 AI 产品工作室',
  clerkbox: 'ClerkBox · 本地 AI 工作台 | XMZF vAI',
  joule: 'Joule · 订阅与用量账单 | XMZF vAI',
  podforge: 'PodForge · 双人文稿 | XMZF vAI',
  learn: 'vAI Learn · 分步解题 | XMZF vAI',
  search: 'vAI Search · 多引擎搜索 | XMZF vAI',
};

export function chapterForPath(path: string): Chapter {
  const match = /^\/work\/([^/]+)\/?$/.exec(path.replace(/^\/en(?=\/)/, ''));
  return chapters.find((chapter) => chapter === match?.[1]) ?? 'overview';
}
