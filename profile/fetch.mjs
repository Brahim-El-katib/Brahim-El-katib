import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');
const OUT_DIR = path.join(ROOT, 'profile', 'data');
const OUT_PATH = path.join(OUT_DIR, 'github.json');

const GRAPHQL_ENDPOINT = 'https://api.github.com/graphql';

const QUERY = `
query ProfileStats($login: String!) {
  user(login: $login) {
    login
    name
    followers {
      totalCount
    }
    following {
      totalCount
    }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: { field: UPDATED_AT, direction: DESC }) {
      totalCount
      nodes {
        name
        stargazerCount
        forkCount
        isPrivate
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
    pullRequests {
      totalCount
    }
    issues {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      totalPullRequestContributions
      totalIssueContributions
      totalRepositoryContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
`;

function computeStreaks(days) {
  let longest = { length: 0, start: null, end: null };
  let run = 0;
  let runStart = null;

  for (const day of days) {
    if (day.contributionCount > 0) {
      if (run === 0) runStart = day.date;
      run += 1;
      if (run > longest.length) {
        longest = { length: run, start: runStart, end: day.date };
      }
    } else {
      run = 0;
      runStart = null;
    }
  }

  // Current streak: allow today to be 0 if yesterday had a contribution.
  let current = { length: 0, start: null, end: null };
  if (days.length > 0) {
    let idx = days.length - 1;
    if (days[idx].contributionCount === 0 && idx > 0 && days[idx - 1].contributionCount > 0) {
      idx -= 1;
    }
    if (days[idx].contributionCount > 0) {
      const end = days[idx].date;
      let start = end;
      let len = 0;
      while (idx >= 0 && days[idx].contributionCount > 0) {
        start = days[idx].date;
        len += 1;
        idx -= 1;
      }
      current = { length: len, start, end };
    }
  }

  return { longest, current };
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.log(
      'No GITHUB_TOKEN found in environment — skipping live GitHub fetch.\n' +
        'Cards will render using clearly marked sample data until GITHUB_TOKEN is provided (e.g. in GitHub Actions).'
    );
    return;
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const username = config.username;
  if (!username) {
    throw new Error('Missing "username" in profile/config.json');
  }

  const res = await fetch(GRAPHQL_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': `${username}-profile-cards`,
    },
    body: JSON.stringify({
      query: QUERY,
      variables: { login: username },
    }),
  });

  if (!res.ok) {
    throw new Error(`GitHub GraphQL API HTTP error ${res.status}: ${await res.text()}`);
  }

  const payload = await res.json();
  if (payload.errors?.length) {
    throw new Error(`GitHub GraphQL errors: ${JSON.stringify(payload.errors)}`);
  }

  const user = payload.data?.user;
  if (!user) {
    throw new Error(`GitHub user "${username}" not found.`);
  }

  const repoNodes = user.repositories?.nodes ?? [];
  const totalStars = repoNodes.reduce((sum, r) => sum + (r.stargazerCount ?? 0), 0);

  const langTotals = new Map();
  for (const repo of repoNodes) {
    if (repo.isPrivate) continue;
    for (const edge of repo.languages?.edges ?? []) {
      const name = edge.node.name;
      const color = edge.node.color || '#E1141A';
      const prev = langTotals.get(name) ?? { name, color, size: 0 };
      prev.size += edge.size;
      langTotals.set(name, prev);
    }
  }

  const totalLangBytes = [...langTotals.values()].reduce((s, l) => s + l.size, 0);
  const languages = [...langTotals.values()]
    .sort((a, b) => b.size - a.size)
    .map((l) => ({
      name: l.name,
      color: l.color,
      size: l.size,
      percent: totalLangBytes > 0 ? Number(((l.size / totalLangBytes) * 100).toFixed(1)) : 0,
    }));

  const calendar = user.contributionsCollection.contributionCalendar;
  const days = calendar.weeks.flatMap((w) => w.contributionDays);
  const streaks = computeStreaks(days);

  const cc = user.contributionsCollection;
  const totalCommits = (cc.totalCommitContributions ?? 0) + (cc.restrictedContributionsCount ?? 0);

  const data = {
    isSample: false,
    fetchedAt: new Date().toISOString(),
    username: user.login,
    stats: {
      commits: totalCommits,
      prs: user.pullRequests?.totalCount ?? 0,
      issues: user.issues?.totalCount ?? 0,
      stars: totalStars,
      repos: user.repositories?.totalCount ?? 0,
      followers: user.followers?.totalCount ?? 0,
    },
    languages,
    calendar: {
      totalContributions: calendar.totalContributions ?? 0,
      weeks: calendar.weeks,
    },
    streaks,
  };

  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.writeFile(OUT_PATH, JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log(`Saved GitHub data for @${username} to profile/data/github.json`);
}

main().catch((err) => {
  console.error('fetch.mjs failed:', err.message);
  process.exit(1);
});
