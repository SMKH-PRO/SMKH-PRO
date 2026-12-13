// Shared drawing helpers for the profile's live cards, in the same style as assets/*.svg.
import sharp from 'sharp';

export const C = {
  bg0: '#0d1d28', bg1: '#102331', line: '#bedcf0', text: '#eaf2f7', muted: '#93a8b7',
  amber: '#ffb547', green: '#5be3a6', blue: '#3bccff', li: '#4a9fe8',
};
export const FONT = "-apple-system, 'Segoe UI', Inter, Helvetica, Arial, sans-serif";

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Greedy word wrap to at most `lines` lines of about `max` characters; the last line ends in … if cut. */
export function wrap(text, max, lines) {
  const words = String(text).replace(/\s+/g, ' ').trim().split(' ');
  const out = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > max) {
      out.push(cur.trim());
      cur = w;
      if (out.length === lines) break;
    } else cur += ' ' + w;
  }
  if (out.length < lines && cur.trim()) out.push(cur.trim());
  const cut = out.join(' ').length < String(text).replace(/\s+/g, ' ').trim().length;
  if (cut && out.length) out[out.length - 1] = out[out.length - 1].replace(/[\s,.;:–-]*\S*$/, '') + '…';
  return out;
}

/** A remote image as a small JPEG data URI (cover-cropped), so the card needs no other request. */
export async function thumb(url, w, h) {
  const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36' } });
  if (!res.ok) throw new Error(`thumb ${res.status} ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const jpg = await sharp(buf).resize(w * 2, h * 2, { fit: 'cover', position: 'attention' }).jpeg({ quality: 70 }).toBuffer();
  return `data:image/jpeg;base64,${jpg.toString('base64')}`;
}

/** The card frame every live card shares: gradient panel, hairline border, accent bar, glow. */
export function frame({ w, h, accent, label, body, style = '' }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.bg0}"/><stop offset="1" stop-color="${C.bg1}"/></linearGradient>
    <radialGradient id="h" cx="0.1" cy="0.15" r="0.8"><stop offset="0" stop-color="${accent}" stop-opacity="0.14"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>
    <style>.f { font-family: ${FONT}; } ${style} @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }</style>
  </defs>
  <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="18" fill="url(#g)" stroke="${C.line}" stroke-opacity="0.14"/>
  <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="18" fill="url(#h)"/>
  <rect x="1" y="30" width="4" height="56" rx="2" fill="${accent}"/>
${body}
</svg>
`;
}
