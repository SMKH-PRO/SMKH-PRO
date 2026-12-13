#!/bin/bash
# Daily on the owner's Mac (LinkedIn is signed in there, in ego-browser): finds his newest LinkedIn
# posts, writes their ids to the `cards` branch (data/linkedin.json) and asks the Live cards
# workflow to redraw. LinkedIn has no public API for a member's own posts and blocks plain requests,
# so only finding the ids needs the signed-in browser; the cards are drawn in GitHub Actions.
# Install: scripts/install-linkedin-job.sh. Log: ~/Library/Logs/linkedin-latest.log
set -euo pipefail
REPO=SMKH-PRO/SMKH-PRO
WT="$HOME/.cache/smkh-pro-cards"

IDS=$(ego-browser nodejs <<'JS' | grep '^IDS ' | cut -c5-
const task = await taskSpace("linkedin latest posts (daily)");
try {
  const page = task.page("p1");
  await page.goto("https://www.linkedin.com/in/kashanhaider/recent-activity/shares/", { timeout: 60000 });
  await page.waitForTimeout(6000);
  const ids = await page.evaluate(() =>
    [...new Set([...(document.querySelector("main")?.innerHTML ?? "").matchAll(/urn:li:activity:(\d+)/g)].map((m) => m[1]))]);
  ids.sort((a, b) => (BigInt(b) > BigInt(a) ? 1 : -1));
  console.log("IDS " + JSON.stringify(ids.slice(0, 2)));
} finally {
  await task.finish({ keep: [] });
}
JS
)
[ -n "$IDS" ] && [ "$IDS" != "[]" ] || { echo "$(date) no post ids found (signed out of LinkedIn?)"; exit 1; }

if [ ! -d "$WT/.git" ]; then git clone -q --branch cards "https://github.com/$REPO.git" "$WT"; fi
cd "$WT" && git fetch -q origin cards && git reset -q --hard origin/cards
mkdir -p data
NEW="{\"ids\":$IDS}"
[ "$(cat data/linkedin.json 2>/dev/null)" = "$NEW" ] && { echo "$(date) unchanged $IDS"; exit 0; }
echo "$NEW" > data/linkedin.json
git -c user.name="KASHAN HAIDER" -c user.email="smkh.kashan@gmail.com" commit -q -am "cards: newest LinkedIn posts" 2>/dev/null \
  || { git add data/linkedin.json && git -c user.name="KASHAN HAIDER" -c user.email="smkh.kashan@gmail.com" commit -q -m "cards: newest LinkedIn posts"; }
git push -q origin HEAD:cards
gh workflow run cards.yml -R "$REPO"
echo "$(date) new posts $IDS, redraw started"
