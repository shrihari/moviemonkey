// How many times each release has been downloaded, from GitHub's own counts.
//
//   npm run downloads
//
// The website's download button links straight to the latest GitHub release,
// so GitHub sees every download (website analytics only see the click):
//   Movie-Monkey.dmg         new downloads (from the website or GitHub)
//   Movie-Monkey.app.tar.gz  updates installed by the app
//   latest.json              update checks: each copy that checks automatically
//                            asks once a day, so this grows with copies in use
// Counts include our own test downloads, and a count can't be split by date.

const repo = 'shrihari/moviemonkey';
const releases = [];
for (let page = 1; ; page++) {
  const res = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=100&page=${page}`, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'movie-monkey-downloads' },
  });
  if (!res.ok) throw new Error(`GitHub said ${res.status}: ${await res.text()}`);
  const batch = await res.json();
  releases.push(...batch);
  if (batch.length < 100) break;
}

const count = (r, name) => r.assets.find((a) => a.name === name)?.download_count ?? 0;
const rows = releases
  .filter((r) => !r.draft && r.tag_name.startsWith('v2'))
  .map((r) => ({
    release: r.tag_name,
    date: r.published_at.slice(0, 10),
    downloads: count(r, 'Movie-Monkey.dmg'),
    updates: count(r, 'Movie-Monkey.app.tar.gz'),
    checks: count(r, 'latest.json'),
  }));

const total = (k) => rows.reduce((n, r) => n + r[k], 0);
console.table(rows);
console.log(
  `Total: ${total('downloads')} downloads, ${total('updates')} updates installed, ${total('checks')} update checks.`,
);
