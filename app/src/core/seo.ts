import { catalog } from '../products/catalog';
import { titles, type Chapter } from './state';

export function pageSeo(chapter: Chapter, site: string | URL, en = false) {
  const works = catalog(en);
  const home = new URL('/', site).href;
  const work = works.find((item) => item.id === chapter);
  const canonical = new URL((en ? '/en' : '') + (work ? `/work/${work.id}/` : '/'), home).href;
  const title = en ? (work ? work.name + ' · ' + work.label + ' | XMZF vAI' : 'XMZF vAI · Independent AI Studio') : titles[chapter];
  const description = en
    ? (work ? work.summary + ' ' + work.detail : 'XMZF vAI builds ClerkBox, Joule, PodForge, vAI Learn and vAI Search. We also design websites, brand identities and interactive experiences.')
    : work
    ? `${work.name} 是 XMZF vAI 的${work.label}。${work.summary}${work.detail}`
    : 'XMZF vAI 是独立 AI 产品工作室，开发 ClerkBox 本地 AI 工作台、Joule 编程订阅、PodForge 播客制作工具、vAI Learn 学习辅导工具和 vAI Search 多引擎搜索，也提供网站、品牌与交互设计服务。';
  const image = new URL(work ? `/${work.id}.webp` : '/coast.webp', home).href;
  const organization = {
    '@type': 'Organization',
    '@id': `${home}#organization`,
    name: 'XMZF vAI',
    url: home,
    logo: new URL('/alliance/xmzf.webp', home).href,
    contactPoint: { '@type': 'ContactPoint', contactType: 'general inquiries', email: 'hi@xmzf.space' },
    sameAs: ['https://github.com/XMZF-vAI', 'https://x.com/xmzfstudio', 'https://www.youtube.com/@XMZFstudio'],
  };
  const website = {
    '@type': 'WebSite',
    '@id': `${home}#website`,
    name: 'XMZF vAI',
    url: home,
    inLanguage: ['zh-CN', 'en'],
    publisher: { '@id': organization['@id'] },
  };
  const product = work && {
    '@id': `${work.href}#${work.id === 'clerkbox' ? 'software' : 'product'}`,
    '@type': 'Thing',
    name: work.name,
    url: work.href,
    description: work.summary,
  };
  const page = {
    '@type': 'WebPage',
    '@id': `${canonical}#webpage`,
    url: canonical,
    name: title,
    description,
    inLanguage: en ? 'en' : 'zh-CN',
    isPartOf: { '@id': website['@id'] },
    mainEntity: { '@id': product?.['@id'] ?? organization['@id'] },
  };

  const entities = [organization, website, page];
  const structuredData = (product ? [...entities, product] : entities)
    .map((entity) => ({ '@context': 'https://schema.org', ...entity }));

  return {
    canonical,
    title,
    description,
    openGraph: {
      'og:type': 'website',
      'og:site_name': 'XMZF vAI',
      'og:locale': en ? 'en_US' : 'zh_CN',
      'og:url': canonical,
      'og:title': title,
      'og:description': description,
      'og:image': image,
      'og:image:alt': en ? (work ? work.name + ' in 3D' : 'The XMZF vAI coastline') : work ? `${work.name} 的三维概念图` : 'XMZF vAI 主站的海岸场景',
      'og:image:width': work ? '1000' : '1672',
      'og:image:height': work ? '1000' : '941',
    },
    twitter: {
      'twitter:card': 'summary_large_image',
      'twitter:title': title,
      'twitter:description': description,
      'twitter:image': image,
    },
    jsonLd: JSON.stringify(structuredData).replaceAll('<', '\\u003c'),
  };
}
