// Draws every live card into --out (the `cards` branch checkout) and writes links.json, which
// kashanhaider.com/go/ reads to send each card's click to its current target.
// Usage: GITHUB_TOKEN=… node scripts/cards/build.mjs --out <dir>
// A card that fails keeps its previous file, so a flaky source never blanks the profile.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fetchStats, summarise, renderStats } from './stats.mjs';
import { fetchArticles, renderArticle } from './articles.mjs';
import { fetchPost, renderPost } from './linkedin.mjs';

const out = process.argv[process.argv.indexOf('--out') + 1];
if (!out || out.startsWith('--')) throw new Error('usage: build.mjs --out <dir>');
mkdirSync(out, { recursive: true });
const linksFile = join(out, 'links.json');
const links = existsSync(linksFile) ? JSON.parse(readFileSync(linksFile, 'utf8')) : {};
const updated = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
let ok = 0, failed = 0;

async function card(name, make) {
  try {
    const { svg, url } = await make();
    writeFileSync(join(out, `${name}.svg`), svg);
    if (url) links[name] = url;
    ok++;
    console.log(`ok   ${name}`);
  } catch (e) {
    failed++;
    console.warn(`kept ${name}: ${e.message}`);
  }
}

await card('stats', async () => ({ svg: renderStats(summarise(await fetchStats(process.env.GITHUB_TOKEN)), updated) }));
const articles = await fetchArticles(4).catch((e) => (console.warn(`feed: ${e.message}`), []));
for (const [i, a] of articles.entries()) await card(`article-${i + 1}`, async () => ({ svg: await renderArticle(a), url: a.url }));
const idsFile = join(out, 'data', 'linkedin.json');
const ids = existsSync(idsFile) ? JSON.parse(readFileSync(idsFile, 'utf8')).ids.slice(0, 2) : [];
for (const [i, id] of ids.entries()) await card(`linkedin-${i + 1}`, async () => { const p = await fetchPost(id); return { svg: await renderPost(p), url: p.url }; });

writeFileSync(linksFile, JSON.stringify(links, null, 2) + '\n');
console.log(`${ok} drawn, ${failed} kept`);
if (!ok) process.exit(1);
