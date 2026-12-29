// Advisory fork check reporter for fork pull requests whose upstream Validate
// workflow is held for maintainer approval (`action_required`).
//
// Reads the Validate workflow's `build` and `browser-tests` check runs on the
// contributor's fork for the PR's current head commit and maintains one
// updating comment on the PR. Never checks out or runs pull request code,
// never posts a blocking status check, and resets to "Not run yet" after every
// new push until checks run on the new commit.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const COMMENT_MARKER = "<!-- easy-floorplan-fork-checks -->";
export const COMMENT_AUTHOR = "github-actions[bot]";

// Matches `name:` and job IDs in `.github/workflows/validate.yml`.
// `validate-hacs` checks the repository and release assets, so it is omitted.
export const VALIDATE_WORKFLOW_NAME = "Validate";
export const TRACKED_CHECKS = ["build", "browser-tests"];

const DEFAULT_RETRY_DELAYS_MS = [3000, 5000, 7000];

/**
 * Strip control characters and backticks so untrusted branch or repository
 * names cannot break inline Markdown code spans or inject lines.
 */
export function sanitizeInline(value) {
  return String(value ?? "")
    .replace(/[\r\n\t`]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Allow only https://github.com links and escape parentheses so Markdown link
 * syntax cannot be broken.
 */
export function safeGitHubUrl(raw) {
  if (typeof raw !== "string" || !raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" || parsed.hostname !== "github.com") {
      return null;
    }
    return parsed.href.replace(/\(/g, "%28").replace(/\)/g, "%29");
  } catch {
    return null;
  }
}

export function isForkPullRequest(pr) {
  return (
    pr?.state === "open" &&
    pr.user?.type !== "Bot" &&
    Boolean(pr.head?.repo?.full_name) &&
    pr.head.repo.full_name !== pr.base?.repo?.full_name
  );
}

/**
 * Pick the newest GitHub Actions check run by numeric id, ignoring non-Actions
 * apps so third-party checks cannot spoof Validate jobs.
 */
export function pickLatestActionsRun(runs) {
  let newest = null;
  for (const run of runs ?? []) {
    if (run?.app?.slug !== "github-actions") continue;
    if (!newest || Number(run.id) > Number(newest.id)) {
      newest = run;
    }
  }
  return newest;
}

export function pickLatestWorkflowRun(runs, workflowName = VALIDATE_WORKFLOW_NAME) {
  let newest = null;
  for (const run of runs ?? []) {
    if (run?.name !== workflowName) continue;
    if (!newest || Number(run.id) > Number(newest.id)) {
      newest = run;
    }
  }
  return newest;
}

export function classifyUpstreamValidate(runs) {
  const latest = pickLatestWorkflowRun(runs, VALIDATE_WORKFLOW_NAME);
  if (!latest) return "missing";
  if (latest.status === "action_required" || latest.conclusion === "action_required") {
    return "held";
  }
  return "running";
}

export function evaluateCheckRun(name, runs) {
  const latest = pickLatestActionsRun(runs);
  if (!latest) {
    return { name, state: "not_run", label: "Not run yet", url: null };
  }
  const url = safeGitHubUrl(latest.html_url);
  if (latest.status !== "completed") {
    return { name, state: "running", label: "Running", url };
  }
  if (latest.conclusion === "success") {
    return { name, state: "passed", label: "Passed", url };
  }
  if (latest.conclusion === "skipped") {
    return { name, state: "skipped", label: "Skipped", url };
  }
  if (latest.conclusion === "neutral") {
    return { name, state: "skipped", label: "Neutral", url };
  }
  if (latest.conclusion === "cancelled") {
    return { name, state: "failed", label: "Cancelled", url };
  }
  if (latest.conclusion === "failure") {
    return { name, state: "failed", label: "Failed", url };
  }
  const detail = sanitizeInline(latest.conclusion || "unknown");
  return { name, state: "failed", label: `Failed (${detail})`, url };
}

export function evaluateChecks(runsByName) {
  const checks = TRACKED_CHECKS.map((name) => evaluateCheckRun(name, runsByName?.[name]));
  const has = (state) => checks.some((check) => check.state === state);

  let state = "not_run";
  if (has("failed")) state = "failed";
  else if (has("running")) state = "running";
  else if (checks.every((check) => check.state === "passed")) state = "passed";
  else if (has("skipped")) state = "incomplete";

  return { state, checks };
}

function formatDetailsCell(check) {
  if (!check.url) return "—";
  if (check.state === "failed") return `[View failure](${check.url})`;
  return `[View job](${check.url})`;
}

export function formatComment(repo, pr, result) {
  const sha = sanitizeInline(pr.head?.sha).slice(0, 7) || "unknown";
  const baseBranch = sanitizeInline(pr.base?.repo?.default_branch) || "main";
  const safeRepo = sanitizeInline(repo);
  const guideUrl = `https://github.com/${safeRepo}/blob/${encodeURIComponent(baseBranch)}/CONTRIBUTING.md#check-a-branch-on-your-fork`;

  if (result.state === "upstream") {
    return [
      COMMENT_MARKER,
      `### Fork checks (\`${sha}\`)`,
      "",
      `Upstream checks are running for \`${sha}\`, so fork check reporting is no longer needed for this commit.`,
      "",
    ].join("\n");
  }

  const fork = sanitizeInline(pr.head?.repo?.full_name) || "your fork";
  const branch = sanitizeInline(pr.head?.ref) || "your branch";

  const lines = [COMMENT_MARKER, `### Fork checks (\`${sha}\`)`, ""];

  if (result.state === "passed") {
    lines.push(
      `Both fork checks passed on \`${fork}\` for \`${sha}\`. Upstream checks still require maintainer approval.`,
    );
  } else if (result.state === "failed") {
    lines.push(
      `One or more fork checks failed on \`${fork}\` for \`${sha}\`. See the failed job links below.`,
    );
  } else if (result.state === "running") {
    lines.push(
      `Fork checks are running on \`${fork}\` for \`${sha}\`. This comment updates automatically.`,
    );
  } else if (result.state === "incomplete") {
    lines.push(
      `Not all fork checks ran on \`${fork}\` for \`${sha}\`. Check the job links below.`,
    );
  } else if (result.state === "unreadable") {
    lines.push(
      `Could not read fork check results for \`${sha}\`. This check is advisory only — maintainers can still review and approve upstream checks.`,
    );
  } else {
    lines.push(
      `GitHub is holding upstream checks for \`${sha}\` until a maintainer approves them. You can run **Validate** on your fork to catch failures before the first review.`,
    );
  }

  if (result.checks?.length) {
    lines.push("", "| Check | Status | Details |", "| --- | --- | --- |");
    for (const check of result.checks) {
      lines.push(`| \`${check.name}\` | ${check.label} | ${formatDetailsCell(check)} |`);
    }
  }

  if (result.state !== "passed") {
    lines.push(
      "",
      "**How to run Validate on your fork:**",
      `1. Open **Actions** in \`${fork}\` and enable workflows if needed.`,
      `2. Push to \`${branch}\`, or select **Actions → Validate → Run workflow** and choose \`${branch}\`.`,
      "3. Ignore `validate-hacs` on a fork without releases — only `build` and `browser-tests` apply here.",
      "",
      `Advisory only: if you cannot run Actions on your fork, a maintainer can still help and approve upstream checks here. Pushing a new commit resets results to "Not run yet" until checks run on that commit. See [CONTRIBUTING.md](${guideUrl}).`,
    );
  } else {
    lines.push(
      "",
      `Advisory only: upstream checks and maintainer approval still apply. Pushing a new commit resets these results to "Not run yet" until checks run on that commit. See [CONTRIBUTING.md](${guideUrl}).`,
    );
  }

  return `${lines.join("\n")}\n`;
}

export class GitHubError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "GitHubError";
    this.status = status;
  }
}

export class GitHubClient {
  constructor(token, baseUrl = "https://api.github.com") {
    if (!token) throw new Error("GH_TOKEN is required");
    this.token = token;
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  async request(path, options = {}) {
    const { method = "GET", data, paginate = false } = options;
    const headers = {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${this.token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "easy-floorplan-fork-checks",
    };
    const init = { method, headers };
    if (data !== undefined) {
      headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(data);
    }

    const fetchPage = async (url) => {
      const response = await fetch(url, init);
      const text = await response.text();
      let payload = null;
      if (text) {
        try {
          payload = JSON.parse(text);
        } catch {
          payload = text;
        }
      }
      if (!response.ok) {
        const detail = typeof payload === "object" && payload?.message ? payload.message : text;
        throw new GitHubError(
          response.status,
          `GitHub API ${method} ${url} failed (${response.status}): ${detail}`,
        );
      }
      const next = parseNextLink(response.headers.get("link"));
      return { payload, next };
    };

    const startUrl = path.startsWith("https://")
      ? path
      : `${this.baseUrl}/${path.replace(/^\//, "")}`;

    if (!paginate) {
      const { payload } = await fetchPage(startUrl);
      return payload;
    }

    const items = [];
    let nextUrl = startUrl;
    while (nextUrl) {
      const { payload, next } = await fetchPage(nextUrl);
      if (Array.isArray(payload)) items.push(...payload);
      nextUrl = next;
    }
    return items;
  }
}

export function parseNextLink(linkHeader) {
  if (!linkHeader) return null;
  for (const part of linkHeader.split(",")) {
    const match = /<([^>]+)>;\s*rel="next"/.exec(part);
    if (match) return match[1];
  }
  return null;
}

const defaultSleep = (ms) => new Promise((resolveTimer) => setTimeout(resolveTimer, ms));

async function fetchCheckRuns(api, repository, sha, checkName) {
  const query = new URLSearchParams({
    check_name: checkName,
    filter: "all",
    per_page: "100",
  });
  const page = await api.request(`repos/${repository}/commits/${sha}/check-runs?${query}`);
  return page?.check_runs ?? [];
}

async function fetchUpstreamValidateRuns(api, repo, sha) {
  const query = new URLSearchParams({
    head_sha: sha,
    event: "pull_request",
    per_page: "100",
  });
  const page = await api.request(`repos/${repo}/actions/runs?${query}`);
  return page?.workflow_runs ?? [];
}

export async function detectUpstreamValidateState(api, repo, sha, options = {}) {
  const { retryDelaysMs = [], sleep = defaultSleep } = options;
  for (let attempt = 0; attempt <= retryDelaysMs.length; attempt += 1) {
    const runs = await fetchUpstreamValidateRuns(api, repo, sha);
    const state = classifyUpstreamValidate(runs);
    if (state !== "missing" || attempt === retryDelaysMs.length) {
      return state;
    }
    await sleep(retryDelaysMs[attempt]);
  }
  return "missing";
}

async function findOwnComment(api, repo, prNumber) {
  const comments = await api.request(`repos/${repo}/issues/${prNumber}/comments?per_page=100`, {
    paginate: true,
  });
  return (
    comments.find(
      (comment) =>
        comment?.user?.login === COMMENT_AUTHOR &&
        typeof comment.body === "string" &&
        comment.body.startsWith(COMMENT_MARKER),
    ) ?? null
  );
}

export async function reconcilePullRequest(api, repo, listed, options = {}) {
  const { retryDelaysMs = [], sleep = defaultSleep } = options;
  // On sweeps `listed` is a full PR summary; on manual `pr_number` dispatch it
  // only has `{ number }`, so fetch the live PR when `state` is absent.
  if (listed?.state !== undefined && !isForkPullRequest(listed)) return null;

  const pr = await api.request(`repos/${repo}/pulls/${listed.number}`);
  if (!isForkPullRequest(pr)) return null;

  const sha = pr.head.sha;
  const upstreamState = await detectUpstreamValidateState(api, repo, sha, {
    retryDelaysMs,
    sleep,
  });

  if (upstreamState === "missing") return null;

  if (upstreamState === "running") {
    const own = await findOwnComment(api, repo, pr.number);
    if (!own) return { state: "upstream", sha, action: "skipped" };
    const body = formatComment(repo, pr, { state: "upstream", checks: [] });
    if (own.body === body) return { state: "upstream", sha, action: "unchanged" };
    await api.request(`repos/${repo}/issues/comments/${own.id}`, {
      method: "PATCH",
      data: { body },
    });
    return { state: "upstream", sha, action: "updated" };
  }

  let result;
  try {
    const runsByName = {};
    for (const name of TRACKED_CHECKS) {
      runsByName[name] = await fetchCheckRuns(api, pr.head.repo.full_name, sha, name);
    }
    result = evaluateChecks(runsByName);
  } catch (error) {
    if (error instanceof GitHubError && (error.status === 403 || error.status === 404)) {
      result = { state: "unreadable", checks: [] };
    } else {
      throw error;
    }
  }

  const own = await findOwnComment(api, repo, pr.number);
  const body = formatComment(repo, pr, result);

  if (own) {
    if (own.body === body) return { ...result, sha, action: "unchanged" };
    await api.request(`repos/${repo}/issues/comments/${own.id}`, {
      method: "PATCH",
      data: { body },
    });
    return { ...result, sha, action: "updated" };
  }

  await api.request(`repos/${repo}/issues/${pr.number}/comments`, {
    method: "POST",
    data: { body },
  });
  return { ...result, sha, action: "created" };
}

export async function main(options = {}) {
  const env = options.env ?? process.env;
  const api = options.api ?? new GitHubClient(env.GH_TOKEN);
  const sleep = options.sleep ?? defaultSleep;
  const repo = env.GITHUB_REPOSITORY;
  if (!repo) throw new Error("GITHUB_REPOSITORY is required");

  const event = env.GITHUB_EVENT_PATH
    ? JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, "utf8"))
    : {};

  let targets = [];
  let retryDelaysMs = [];

  if (event.pull_request) {
    targets = [event.pull_request];
    retryDelaysMs = options.retryDelaysMs ?? DEFAULT_RETRY_DELAYS_MS;
  } else if (event.inputs?.pr_number && String(event.inputs.pr_number).trim() !== "") {
    const rawNumber = String(event.inputs.pr_number).trim();
    if (!/^\d+$/.test(rawNumber)) {
      throw new Error(`Invalid pr_number input: ${sanitizeInline(rawNumber)}`);
    }
    targets = [{ number: Number(rawNumber) }];
  } else {
    targets = await api.request(`repos/${repo}/pulls?state=open&per_page=100`, {
      paginate: true,
    });
  }

  let failed = 0;
  for (const pr of targets) {
    try {
      const outcome = await reconcilePullRequest(api, repo, pr, { retryDelaysMs, sleep });
      if (outcome) {
        console.log(`#${pr.number} ${outcome.sha.slice(0, 7)}: ${outcome.state} (${outcome.action})`);
      }
    } catch (error) {
      failed += 1;
      const detail = error instanceof Error ? error.message : String(error);
      console.error(`::error::#${pr.number}: ${detail.replace(/[\r\n]/g, " ")}`);
    }
  }

  if (failed) {
    throw new Error(`${failed} pull request(s) could not be checked`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    const detail = error instanceof Error ? error.message : String(error);
    console.error(`::error::${detail.replace(/[\r\n]/g, " ")}`);
    process.exitCode = 1;
  });
}
