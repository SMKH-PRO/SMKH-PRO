// Latest-article cards from kashanhaider.com's RSS feed, each with its own diagram as the thumbnail.
import { C, esc, frame, thumb, wrap } from './lib.mjs';

const FEED = 'https://kashanhaider.com/feed/';
const pick = (xml, tag) => (xml.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`)) ?? [])[1]?.trim() ?? '';
const unxml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

export async function fetchArticles(n = 4) {
  const res = await fetch(FEED, { headers: { 'user-agent': 'Mozilla/5.0 (profile cards)' } });
  if (!res.ok) throw new Error(`feed ${res.status}`);
  const xml = await res.text();
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, n).map(([, it]) => ({
    title: unxml(pick(it, 'title')),
    url: pick(it, 'link'),
    topic: unxml(pick(it, 'category')),
    date: new Date(pick(it, 'pubDate')),
  }));
}

/** The article's diagram, or the page's Open Graph image when it has none. */
async function articleImage(url) {
  const slug = new URL(url).pathname.split('/').filter(Boolean).pop();
  const diagram = `https://kashanhaider.com/images/articles/${slug}.webp`;
  if ((await fetch(diagram, { method: 'HEAD' })).ok) return diagram;
  const html = await (await fetch(url)).text();
  return html.match(/property="og:image" content="([^"]+)"/)?.[1];
}

export async function renderArticle(a) {
  const w = 580, h = 188;
  const img = await articleImage(a.url).then((u) => (u ? thumb(u, 196, 156) : null)).catch(() => null);
  const date = a.date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  let body = `<text class="f" x="32" y="48" font-size="12" font-weight="700" letter-spacing="1.6" fill="${C.green}">${esc(`${a.topic} · ${date}`.toUpperCase().slice(0, 44))}</text>`;
  wrap(a.title, 30, 3).forEach((l, i) => (body += `<text class="f" x="32" y="${84 + i * 26}" font-size="20" font-weight="700" fill="${C.text}">${esc(l)}</text>`));
  body += `<text class="f" x="32" y="166" font-size="14" font-weight="600" fill="${C.amber}">Read the article →</text>`;
  if (img) body += `<clipPath id="c"><rect x="368" y="16" width="196" height="156" rx="12"/></clipPath><image href="${img}" x="368" y="16" width="196" height="156" clip-path="url(#c)" preserveAspectRatio="xMidYMid slice"/>`;
  return frame({ w, h, accent: C.green, label: `Article: ${a.title} (${date})`, body });
}
