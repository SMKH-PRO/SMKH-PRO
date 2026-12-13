// Latest LinkedIn post cards. The post ids come from data/linkedin.json (found daily on the owner's Mac,
// where LinkedIn is signed in); everything else is read from LinkedIn's public embed page for the post,
// which needs no sign-in. A post id's top bits are its time in ms, so the card shows a real date.
import { C, esc, frame, thumb, wrap } from './lib.mjs';

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36';
const unhtml = (s) =>
  s.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'").replace(/\s+/g, ' ').trim();

export const postDate = (id) => new Date(Number(BigInt(id) >> 22n));
export const postUrl = (id) => `https://www.linkedin.com/feed/update/urn:li:activity:${id}/`;

export async function fetchPost(id) {
  const res = await fetch(`https://www.linkedin.com/embed/feed/update/urn:li:activity:${id}`, { headers: { 'user-agent': UA, 'accept-language': 'en' } });
  if (!res.ok) throw new Error(`embed ${res.status} for ${id}`);
  const html = await res.text();
  const meta = (p) => html.match(new RegExp(`property="${p}" content="([^"]*)"`))?.[1];
  const text = unhtml(html.match(/data-test-id="main-feed-activity-embed-card__commentary"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? meta('og:description') ?? '');
  const num = (re) => Number((html.match(re)?.[1] ?? '0').replace(/,/g, ''));
  return {
    id, url: postUrl(id), date: postDate(id), text,
    image: (html.match(/https:\/\/[^"]*videocover[^"]*/)?.[0] ?? meta('og:image'))?.replace(/&amp;/g, '&'),
    video: /<video|videocover/.test(html),
    reactions: num(/social-actions__reaction-count[^>]*>\s*([\d,]+)/),
    comments: num(/(\d[\d,]*)\s+Comments?/),
  };
}

export async function renderPost(p) {
  const w = 580, h = 232;
  const img = p.image ? await thumb(p.image, 180, 200).catch(() => null) : null;
  const date = p.date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  let body = `<text class="f" x="32" y="46" font-size="12" font-weight="700" letter-spacing="1.6" fill="${C.li}">MY LATEST ON LINKEDIN · ${esc(date.toUpperCase())}</text>`;
  wrap(p.text, 38, 5).forEach((l, i) => (body += `<text class="f" x="32" y="${78 + i * 22}" font-size="15.5" fill="${C.text}">${esc(l)}</text>`));
  const social = [p.reactions && `${p.reactions} reactions`, p.comments && `${p.comments} comment${p.comments === 1 ? '' : 's'}`].filter(Boolean).join(' · ');
  body += `<text class="f" x="32" y="204" font-size="14" font-weight="600" fill="${C.amber}">Read it on LinkedIn →</text>`;
  if (social) body += `<text class="f" x="360" y="204" text-anchor="end" font-size="13" fill="${C.muted}">${esc(social)}</text>`;
  if (img) {
    body += `<clipPath id="c"><rect x="384" y="16" width="180" height="200" rx="12"/></clipPath><image href="${img}" x="384" y="16" width="180" height="200" clip-path="url(#c)" preserveAspectRatio="xMidYMid slice"/>`;
    if (p.video) body += `<circle cx="474" cy="116" r="22" fill="#08131b" fill-opacity="0.7"/><path d="M466 104 L486 116 L466 128 Z" fill="${C.text}"/>`;
  }
  return frame({ w, h, accent: C.li, label: `My LinkedIn post of ${date}: ${p.text.slice(0, 160)}`, body });
}
