export const chapters = ['overview', 'clerkbox', 'joule', 'podforge', 'learn'] as const;
export type Chapter = typeof chapters[number];

export const titles: Record<Chapter, string> = {
  overview: 'XMZF vAI · 独立 AI 产品工作室',
  clerkbox: 'ClerkBox · 工作流剖面 | XMZF vAI',
  joule: 'Joule · 订阅与用量账单 | XMZF vAI',
  podforge: 'PodForge · 双人文稿 | XMZF vAI',
  learn: 'vAI Learn · 函数剖面 | XMZF vAI',
};

export function chapterForPath(path: string): Chapter {
  const match = /^\/work\/([^/]+)\/?$/.exec(path);
  return chapters.find((chapter) => chapter === match?.[1]) ?? 'overview';
}

export type StageState = {
  chapter: Chapter;
  lanes: number;
  step: number;
  steps: string[];
  bill: { listUSD: number; listCNY: number; planCNY: number | null; planLabel: string | null; savingCNY: number | null; note: string };
  reducedMotion: boolean;
};
