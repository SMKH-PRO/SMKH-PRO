// GitHub contribution stats card. Counts come from GitHub's own contribution calendar, which includes
// private contributions (work in company repos) because the profile shows them; a public-commits-only
// card (github-readme-stats without a private token) showed 11 for the last year.
import { C, esc, frame } from './lib.mjs';

const USER = 'SMKH-PRO';
const FIRST_YEAR = 2018;

async function gql(query, token) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'profile-cards' },
    body: JSON.stringify({ query }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GitHub GraphQL: ${res.status} ${JSON.stringify(json.errors ?? json)}`);
  return json.data;
}

const span = (from, to) =>
  `contributionsCollection(from:"${from}",to:"${to}"){contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}`;

/** Every day since the first year, plus the rolling last-year total GitHub shows on the profile. */
export async function fetchStats(token, now = new Date()) {
  const parts = [`last: ${span(new Date(now - 365 * 864e5).toISOString(), now.toISOString())}`];
  for (let y = FIRST_YEAR; y <= now.getUTCFullYear(); y++) parts.push(`y${y}: ${span(`${y}-01-01T00:00:00Z`, `${y}-12-31T23:59:59Z`)}`);
  const data = await gql(`{ user(login:"${USER}") { ${parts.join(' ')} } }`, token);
  const days = Object.entries(data.user)
    .filter(([k]) => k !== 'last')
    .flatMap(([, v]) => v.contributionCalendar.weeks.flatMap((w) => w.contributionDays))
    .filter((d) => d.date <= now.toISOString().slice(0, 10));
  const lastWeeks = data.user.last.contributionCalendar.weeks.map((w) => w.contributionDays.reduce((s, d) => s + d.contributionCount, 0));
  return { lastYear: data.user.last.contributionCalendar.totalContributions, days, lastWeeks };
}

/** All-time total, longest streak and the current streak (a day with no contributions yet today keeps it). */
export function summarise({ days, lastYear, lastWeeks }) {
  const total = days.reduce((s, d) => s + d.contributionCount, 0);
  let longest = 0, run = 0;
  for (const d of days) { run = d.contributionCount > 0 ? run + 1 : 0; longest = Math.max(longest, run); }
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].contributionCount > 0) current++;
    else if (i === days.length - 1) continue;
    else break;
  }
  return { total, longest, current, lastYear, lastWeeks };
}

const fmt = (n) => n.toLocaleString('en-US');

export function renderStats(s, updated) {
  const w = 1160, h = 250;
  const tiles = [
    [fmt(s.lastYear), 'contributions in the last year', C.amber],
    [fmt(s.total), `contributions since ${FIRST_YEAR}`, C.green],
    [`${s.longest} days`, 'longest streak', C.blue],
    [`${s.current} days`, 'current streak', C.amber],
  ];
  let body = `<text class="f" x="40" y="52" font-size="13" font-weight="700" letter-spacing="2" fill="${C.amber}">ON GITHUB · PRIVATE COMPANY WORK INCLUDED</text>`;
  tiles.forEach(([v, l, c], i) => {
    const x = 40 + i * 270;
    body += `<text class="f" x="${x}" y="104" font-size="40" font-weight="800" fill="${C.text}">${esc(v)}</text>`;
    body += `<rect x="${x}" y="116" width="28" height="3" rx="1.5" fill="${c}"/>`;
    body += `<text class="f" x="${x}" y="140" font-size="15" fill="${C.muted}">${esc(l)}</text>`;
  });
  const max = Math.max(...s.lastWeeks, 1), bw = 1080 / s.lastWeeks.length;
  s.lastWeeks.forEach((n, i) => {
    const bh = Math.max(2, (n / max) * 56);
    body += `<rect class="b" style="animation-delay:${(i * 0.015).toFixed(2)}s" x="${(40 + i * bw).toFixed(1)}" y="${(222 - bh).toFixed(1)}" width="${(bw - 3).toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="${C.amber}" fill-opacity="${(0.35 + 0.65 * (n / max)).toFixed(2)}"/>`;
  });
  body += `<text class="f" x="1120" y="52" text-anchor="end" font-size="12" fill="${C.muted}">last 52 weeks · updated ${esc(updated)}</text>`;
  return frame({
    w, h, accent: C.amber,
    label: `On GitHub: ${fmt(s.lastYear)} contributions in the last year, ${fmt(s.total)} since ${FIRST_YEAR}, longest streak ${s.longest} days, current streak ${s.current} days. Private company work included.`,
    style: `.b { transform-box: fill-box; transform-origin: bottom; animation: grow .8s ease-out both; } @keyframes grow { from { transform: scaleY(0); } }`,
    body,
  });
}
