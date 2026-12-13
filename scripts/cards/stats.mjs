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
