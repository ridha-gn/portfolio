#!/usr/bin/env node
// Reads the public GitHub activity of the last year and writes content/activity.json, which the home page draws.
//   node activity.mjs     uses GITHUB_TOKEN when it is set (GitHub Actions), otherwise the GitHub CLI you are signed in to
// Only counts and the names of public repositories are kept. If anything looks wrong, the old file stays as it is.
import { writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import config from './site.config.mjs';

const QUERY = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar { totalContributions weeks { contributionDays { date contributionCount contributionLevel } } }
    }
    repositories(first: 12, privacy: PUBLIC, isFork: false, ownerAffiliations: OWNER, orderBy: { field: PUSHED_AT, direction: DESC }) {
      nodes { name url pushedAt isArchived primaryLanguage { name } }
    }
  }
}`;
const LEVELS = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'];

async function ask() {
  if (process.env.GITHUB_TOKEN) {
    const answer = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, 'content-type': 'application/json', 'user-agent': 'portfolio-build' },
      body: JSON.stringify({ query: QUERY, variables: { login: config.githubUser } }),
      signal: AbortSignal.timeout(20000),
    });
    if (!answer.ok) throw new Error(`GitHub answered ${answer.status}`);
    return answer.json();
  }
  const { stdout } = await promisify(execFile)('gh', ['api', 'graphql', '-f', `query=${QUERY}`, '-f', `login=${config.githubUser}`], { maxBuffer: 1 << 24 });
  return JSON.parse(stdout);
}

try {
  const { data, errors } = await ask();
  if (errors?.length || !data?.user) throw new Error(errors?.[0]?.message || 'no such user');
  const calendar = data.user.contributionsCollection.contributionCalendar;
  const days = calendar.weeks.flatMap((week) => week.contributionDays)
    .map((d) => [d.date, d.contributionCount, LEVELS.indexOf(d.contributionLevel)]);
  const sum = days.reduce((n, d) => n + d[1], 0);
  if (days.length < 360 || sum !== calendar.totalContributions || days.some((d) => !/^\d{4}-\d\d-\d\d$/.test(d[0]) || d[2] < 0)) throw new Error('the calendar is not complete');
  const repos = data.user.repositories.nodes
    .filter((r) => !r.isArchived && r.name !== 'portfolio' && r.name !== config.githubUser)
    .slice(0, 4)
    .map((r) => ({ name: r.name, url: r.url, pushed: r.pushedAt.slice(0, 10), language: r.primaryLanguage?.name || '' }));
  const out = { read: new Date().toISOString().slice(0, 10), total: calendar.totalContributions, days, repos };
  const file = path.join(path.dirname(fileURLToPath(import.meta.url)), 'content/activity.json');
  // One day per line would be long, one week per line reads well in a diff.
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) weeks.push('    ' + days.slice(i, i + 7).map((d) => JSON.stringify(d)).join(','));
  await writeFile(file, `{\n  "read": "${out.read}",\n  "total": ${out.total},\n  "days": [\n${weeks.join(',\n')}\n  ],\n  "repos": ${JSON.stringify(repos, null, 2).replace(/\n/g, '\n  ')}\n}\n`);
  console.log(`GitHub activity: ${out.total} contributions from ${days[0][0]} to ${days.at(-1)[0]}, ${repos.length} repositories`);
} catch (error) {
  console.error(`GitHub activity not updated: ${error.message}. The page keeps the numbers of the last good reading.`);
  process.exitCode = 1;
}
