export const SITE_ORIGIN = 'https://research.ehaastore.com';

export function applyMarketingSeo(options: {
  title: string;
  description: string;
  path: string;
  lang: 'ar' | 'en';
}): void {
  const path = options.path.startsWith('/') ? options.path : `/${options.path}`;
  const url = `${SITE_ORIGIN}${path === '/' ? '/' : path}`;

  document.title = options.title;
  document.documentElement.lang = options.lang === 'ar' ? 'ar' : 'en';

  const setAttr = (selector: string, attr: string, value: string) => {
    const node = document.querySelector(selector);
    if (node) node.setAttribute(attr, value);
  };

  setAttr('meta[name="description"]', 'content', options.description);
  setAttr('meta[property="og:title"]', 'content', options.title);
  setAttr('meta[property="og:description"]', 'content', options.description);
  setAttr('meta[property="og:url"]', 'content', url);
  setAttr('meta[property="og:locale"]', 'content', options.lang === 'ar' ? 'ar_SA' : 'en_US');
  setAttr('meta[name="twitter:title"]', 'content', options.title);
  setAttr('meta[name="twitter:description"]', 'content', options.description);

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', url);
}
