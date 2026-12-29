import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { load } from "js-yaml";
import { describe, expect, it } from "vitest";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const reportModuleUrl = pathToFileURL(join(ROOT, ".github/fork-checks/report.mjs")).href;

const report = (await import(reportModuleUrl)) as {
  COMMENT_MARKER: string;
  COMMENT_AUTHOR: string;
  VALIDATE_WORKFLOW_NAME: string;
  TRACKED_CHECKS: string[];
  sanitizeInline: (value: unknown) => string;
  safeGitHubUrl: (raw: unknown) => string | null;
  isForkPullRequest: (pr: any) => boolean;
  classifyUpstreamValidate: (runs: any[]) => string;
  evaluateChecks: (runsByName: Record<string, any[]>) => {
    state: string;
    checks: Array<{ name: string; state: string; label: string; url: string | null }>;
  };
  formatComment: (repo: string, pr: any, result: any) => string;
  parseNextLink: (header: string | null) => string | null;
  reconcilePullRequest: (api: any, repo: string, listed: any, options?: any) => Promise<any>;
  main: (options?: any) => Promise<void>;
  GitHubError: new (status: number, message: string) => Error & { status: number };
};

function makePr(overrides: Record<string, any> = {}) {
  return {
    number: 550,
    state: "open",
    author_association: "CONTRIBUTOR",
    user: { login: "alice", type: "User" },
    head: {
      sha: "10581b8e9f8597084ca18555bbe0cbc95a006046",
      ref: "fix/replay-fallback",
      repo: { full_name: "alice/easy-floorplan" },
    },
    base: {
      repo: { full_name: "irori-org/easy-floorplan", default_branch: "main" },
    },
    ...overrides,
  };
}

function makeCheckRun(overrides: Record<string, any> = {}) {
  return {
    id: 100,
    status: "completed",
    conclusion: "success",
    started_at: "2026-12-29T01:30:00Z",
    html_url: "https://github.com/alice/easy-floorplan/actions/runs/1/job/100",
    app: { slug: "github-actions" },
    ...overrides,
  };
}

function makeWorkflowRun(overrides: Record<string, any> = {}) {
  return {
    id: 500,
    name: "Validate",
    event: "pull_request",
    status: "completed",
    conclusion: "action_required",
    ...overrides,
  };
}

describe("fork-checks workflow invariants", () => {
  const workflowRaw = readFileSync(join(ROOT, ".github/workflows/fork-checks.yml"), "utf8");
  const validateRaw = readFileSync(join(ROOT, ".github/workflows/validate.yml"), "utf8");
  const workflow = load(workflowRaw) as any;
  const validate = load(validateRaw) as any;

  it("uses least privilege and runs only on the upstream repo", () => {
    expect(workflow.permissions).toEqual({
      actions: "read",
      contents: "read",
      "pull-requests": "write",
    });
    expect(workflow.jobs.report.if).toBe("github.repository == 'irori-org/easy-floorplan'");
  });

  it("checks out only the trusted default branch script without persisted credentials", () => {
    const checkout = workflow.jobs.report.steps.find(
      (step: any) => typeof step.uses === "string" && step.uses.startsWith("actions/checkout@"),
    );
    expect(checkout).toBeDefined();
    expect(checkout.with.ref).toBe("${{ github.event.repository.default_branch }}");
    expect(checkout.with["persist-credentials"]).toBe(false);
    expect(checkout.with["sparse-checkout"]).toBe(".github/fork-checks");
  });

  it("matches validate.yml name, non-HACS job ids, and Node major", () => {
    expect(report.VALIDATE_WORKFLOW_NAME).toBe(validate.name);
    for (const checkName of report.TRACKED_CHECKS) {
      expect(validate.jobs).toHaveProperty(checkName);
    }
    expect(report.TRACKED_CHECKS).not.toContain("validate-hacs");

    const validateNode = validate.jobs.build.steps.find((s: any) =>
      String(s.uses ?? "").startsWith("actions/setup-node@"),
    )?.with?.["node-version"];
    const forkNode = workflow.jobs.report.steps.find((s: any) =>
      String(s.uses ?? "").startsWith("actions/setup-node@"),
    )?.with?.["node-version"];
    expect(forkNode).toBe(validateNode);
  });

  it("never interpolates untrusted PR fields into shell run blocks", () => {
    for (const step of workflow.jobs.report.steps) {
      if (typeof step.run === "string") {
        expect(step.run).not.toContain("${{");
      }
    }
  });
});

describe("fork PR selection and check evaluation", () => {
  it("considers any open non-bot fork PR regardless of author association", () => {
    expect(report.isForkPullRequest(makePr({ author_association: "FIRST_TIME_CONTRIBUTOR" }))).toBe(
      true,
    );
    expect(report.isForkPullRequest(makePr({ author_association: "CONTRIBUTOR" }))).toBe(true);
    expect(report.isForkPullRequest(makePr({ author_association: "MEMBER" }))).toBe(true);

    expect(report.isForkPullRequest(makePr({ state: "closed" }))).toBe(false);
    expect(
      report.isForkPullRequest(makePr({ user: { login: "dependabot[bot]", type: "Bot" } })),
    ).toBe(false);
    expect(
      report.isForkPullRequest(makePr({ head: { sha: "abc", ref: "main", repo: null } })),
    ).toBe(false);
    expect(
      report.isForkPullRequest(
        makePr({
          head: { sha: "abc", ref: "fix", repo: { full_name: "irori-org/easy-floorplan" } },
        }),
      ),
    ).toBe(false);
  });

  it("classifies upstream Validate runs from the newest run only", () => {
    expect(report.classifyUpstreamValidate([])).toBe("missing");
    expect(
      report.classifyUpstreamValidate([makeWorkflowRun({ id: 1, name: "Other workflow" })]),
    ).toBe("missing");
    expect(
      report.classifyUpstreamValidate([
        makeWorkflowRun({ id: 10, status: "completed", conclusion: "action_required" }),
      ]),
    ).toBe("held");
    expect(
      report.classifyUpstreamValidate([
        makeWorkflowRun({ id: 10, status: "action_required", conclusion: null }),
      ]),
    ).toBe("held");
    expect(
      report.classifyUpstreamValidate([
        makeWorkflowRun({ id: 10, status: "completed", conclusion: "action_required" }),
        makeWorkflowRun({ id: 20, status: "in_progress", conclusion: null }),
      ]),
    ).toBe("running");
  });

  it("reports not_run when neither job has run for the current commit", () => {
    const result = report.evaluateChecks({ build: [], "browser-tests": [] });
    expect(result.state).toBe("not_run");
    expect(result.checks.map((c) => c.label)).toEqual(["Not run yet", "Not run yet"]);
  });

  it("picks the newest GitHub Actions run and ignores third-party apps", () => {
    const result = report.evaluateChecks({
      build: [
        makeCheckRun({ id: 10, conclusion: "failure" }),
        makeCheckRun({ id: 20, conclusion: "success" }),
        makeCheckRun({ id: 99, conclusion: "failure", app: { slug: "other-app" } }),
      ],
      "browser-tests": [
        makeCheckRun({ id: 30, conclusion: "failure" }),
        makeCheckRun({ id: 40, conclusion: "success" }),
      ],
    });
    expect(result.state).toBe("passed");
    expect(result.checks.map((c) => c.state)).toEqual(["passed", "passed"]);
  });

  it("treats skipped checks as incomplete rather than passed", () => {
    const result = report.evaluateChecks({
      build: [makeCheckRun({ id: 1, conclusion: "success" })],
      "browser-tests": [makeCheckRun({ id: 2, conclusion: "skipped" })],
    });
    expect(result.state).toBe("incomplete");
    expect(result.checks[1].label).toBe("Skipped");
  });

  it("sanitizes untrusted branch names and rejects non-GitHub URLs", () => {
    expect(report.safeGitHubUrl("https://evil.example/run/1")).toBeNull();
    expect(report.safeGitHubUrl("javascript:alert(1)")).toBeNull();
    expect(report.safeGitHubUrl("https://github.com/alice/repo/runs/1(2)")).toBe(
      "https://github.com/alice/repo/runs/1%282%29",
    );

    const pr = makePr({
      head: {
        sha: "deadbeef1234567",
        ref: "fix/`rm -rf`\n## spoof",
        repo: { full_name: "alice/easy-floorplan" },
      },
    });
    const body = report.formatComment("irori-org/easy-floorplan", pr, {
      state: "not_run",
      checks: [
        { name: "build", state: "not_run", label: "Not run yet", url: null },
        { name: "browser-tests", state: "not_run", label: "Not run yet", url: null },
      ],
    });
    expect(body).not.toContain("\n## spoof");
    expect(body).toContain("`fix/ rm -rf ## spoof`");
    expect(body).toContain("CONTRIBUTING.md#check-a-branch-on-your-fork");
  });
});

describe("comment lifecycle and reconciliation", () => {
  function createMockApi(state: {
    pr: any;
    upstreamWorkflowRuns?: any[] | ((attempt: number) => any[]);
    forkRuns?: Record<string, any[]>;
    forkErrorStatus?: number;
    comments?: any[];
  }) {
    const calls: Array<{ method: string; path: string; data?: any }> = [];
    const comments = [...(state.comments ?? [])];
    let nextCommentId = 1000;
    let workflowRunAttempts = 0;

    const api = {
      calls,
      comments,
      async request(path: string, options: any = {}) {
        const method = options.method ?? "GET";
        calls.push({ method, path, data: options.data });

        if (method === "GET" && path === `repos/irori-org/easy-floorplan/pulls/${state.pr.number}`) {
          return state.pr;
        }
        if (method === "GET" && path.startsWith("repos/irori-org/easy-floorplan/actions/runs?")) {
          const runs =
            typeof state.upstreamWorkflowRuns === "function"
              ? state.upstreamWorkflowRuns(workflowRunAttempts++)
              : (state.upstreamWorkflowRuns ?? [makeWorkflowRun()]);
          return { workflow_runs: runs };
        }
        if (
          method === "GET" &&
          path.startsWith(`repos/${state.pr.head.repo.full_name}/commits/`)
        ) {
          if (state.forkErrorStatus) {
            throw new report.GitHubError(state.forkErrorStatus, "Not Found");
          }
          const sha = path.split("/commits/")[1].split("/")[0];
          const name = new URLSearchParams(path.split("?")[1]).get("check_name") ?? "";
          return { check_runs: state.forkRuns?.[`${sha}:${name}`] ?? state.forkRuns?.[name] ?? [] };
        }
        if (
          method === "GET" &&
          path.startsWith(`repos/irori-org/easy-floorplan/issues/${state.pr.number}/comments`)
        ) {
          return comments;
        }
        if (
          method === "POST" &&
          path === `repos/irori-org/easy-floorplan/issues/${state.pr.number}/comments`
        ) {
          const created = {
            id: nextCommentId++,
            user: { login: report.COMMENT_AUTHOR },
            body: options.data.body,
          };
          comments.push(created);
          return created;
        }
        if (method === "PATCH" && path.startsWith("repos/irori-org/easy-floorplan/issues/comments/")) {
          const id = Number(path.split("/").pop());
          const target = comments.find((c) => c.id === id);
          if (target) target.body = options.data.body;
          return target;
        }
        throw new Error(`Unexpected request: ${method} ${path}`);
      },
    };
    return api;
  }

  it("works for repeat contributors when Validate is held, updates on results, and resets on push", async () => {
    const sha1 = "1111111aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
    const sha2 = "2222222bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
    const pr = makePr({
      author_association: "CONTRIBUTOR",
      head: { sha: sha1, ref: "fix/a", repo: { full_name: "alice/easy-floorplan" } },
    });
    const state: any = {
      pr,
      forkRuns: {
        [`${sha1}:build`]: [],
        [`${sha1}:browser-tests`]: [],
      },
    };
    const api = createMockApi(state);

    // 1. Initial open while Validate is held: posts "Not run yet"
    const first = await report.reconcilePullRequest(api, "irori-org/easy-floorplan", pr);
    expect(first.state).toBe("not_run");
    expect(first.action).toBe("created");
    expect(api.comments).toHaveLength(1);
    expect(api.comments[0].body).toContain("Not run yet");

    // 2. Re-run with no changes: no PATCH
    const second = await report.reconcilePullRequest(api, "irori-org/easy-floorplan", pr);
    expect(second.action).toBe("unchanged");
    expect(api.calls.filter((c) => c.method === "PATCH")).toHaveLength(0);

    // 3. Fork jobs finish (build passes, browser-tests fails): updates same comment with failure link
    state.forkRuns[`${sha1}:build`] = [
      makeCheckRun({
        id: 1,
        conclusion: "success",
        html_url: "https://github.com/alice/easy-floorplan/actions/runs/1/job/1",
      }),
    ];
    state.forkRuns[`${sha1}:browser-tests`] = [
      makeCheckRun({
        id: 2,
        conclusion: "failure",
        html_url: "https://github.com/alice/easy-floorplan/actions/runs/1/job/2",
      }),
    ];
    const third = await report.reconcilePullRequest(api, "irori-org/easy-floorplan", pr);
    expect(third.state).toBe("failed");
    expect(third.action).toBe("updated");
    expect(api.comments).toHaveLength(1);
    expect(api.comments[0].body).toContain(
      "[View failure](https://github.com/alice/easy-floorplan/actions/runs/1/job/2)",
    );

    // 4. Contributor pushes sha2: resets to "Not run yet" instead of carrying over sha1's result
    state.pr = makePr({
      author_association: "CONTRIBUTOR",
      head: { sha: sha2, ref: "fix/a", repo: { full_name: "alice/easy-floorplan" } },
    });
    const fourth = await report.reconcilePullRequest(api, "irori-org/easy-floorplan", state.pr);
    expect(fourth.state).toBe("not_run");
    expect(fourth.action).toBe("updated");
    expect(api.comments).toHaveLength(1);
    expect(api.comments[0].body).toContain("`2222222`");
    expect(api.comments[0].body).toContain("Not run yet");
    expect(api.comments[0].body).not.toContain("View failure");
  });

  it("retries briefly until GitHub registers the Validate run on pull_request_target", async () => {
    const pr = makePr();
    const sleeps: number[] = [];
    const api = createMockApi({
      pr,
      upstreamWorkflowRuns: (attempt) => (attempt === 0 ? [] : [makeWorkflowRun()]),
    });

    const outcome = await report.reconcilePullRequest(api, "irori-org/easy-floorplan", pr, {
      retryDelaysMs: [10, 20],
      sleep: async (ms: number) => {
        sleeps.push(ms);
      },
    });
    expect(sleeps).toEqual([10]);
    expect(outcome.state).toBe("not_run");
    expect(outcome.action).toBe("created");
  });

  it("ignores spoofed marker comments authored by non-bot users", async () => {
    const pr = makePr();
    const api = createMockApi({
      pr,
      comments: [
        {
          id: 50,
          user: { login: "alice" },
          body: `${report.COMMENT_MARKER}\nspoofed`,
        },
      ],
    });

    const outcome = await report.reconcilePullRequest(api, "irori-org/easy-floorplan", pr);
    expect(outcome.action).toBe("created");
    expect(api.comments).toHaveLength(2);
    expect(api.comments[0].body).toContain("spoofed");
  });

  it("stays silent when upstream Validate runs automatically, or updates an existing comment", async () => {
    const pr = makePr({ author_association: "MEMBER" });
    const apiNoComment = createMockApi({
      pr,
      upstreamWorkflowRuns: [makeWorkflowRun({ status: "in_progress", conclusion: null })],
    });
    const skipped = await report.reconcilePullRequest(apiNoComment, "irori-org/easy-floorplan", pr);
    expect(skipped.action).toBe("skipped");
    expect(apiNoComment.comments).toHaveLength(0);

    const apiWithComment = createMockApi({
      pr,
      upstreamWorkflowRuns: [makeWorkflowRun({ status: "completed", conclusion: "success" })],
      comments: [
        { id: 77, user: { login: report.COMMENT_AUTHOR }, body: `${report.COMMENT_MARKER}\nold` },
      ],
    });
    const updated = await report.reconcilePullRequest(
      apiWithComment,
      "irori-org/easy-floorplan",
      pr,
    );
    expect(updated.action).toBe("updated");
    expect(apiWithComment.comments[0].body).toContain("Upstream checks are running");
  });

  it("reports unreadable forks gracefully as advisory instead of throwing", async () => {
    const pr = makePr();
    const api = createMockApi({ pr, forkErrorStatus: 404 });
    const outcome = await report.reconcilePullRequest(api, "irori-org/easy-floorplan", pr);
    expect(outcome.state).toBe("unreadable");
    expect(outcome.action).toBe("created");
    expect(api.comments[0].body).toContain("Could not read fork check results");
  });

  it("parses Link rel=next headers", () => {
    expect(
      report.parseNextLink(
        '<https://api.github.com/repos/a/b/pulls?page=2>; rel="next", <https://api.github.com/repos/a/b/pulls?page=5>; rel="last"',
      ),
    ).toBe("https://api.github.com/repos/a/b/pulls?page=2");
    expect(
      report.parseNextLink('<https://api.github.com/repos/a/b/pulls?page=1>; rel="prev"'),
    ).toBeNull();
  });

  it("sweeps open fork PRs during scheduled runs and isolates per-PR failures", async () => {
    const sameRepoPr = makePr({
      number: 555,
      head: { sha: "aaa", ref: "feat", repo: { full_name: "irori-org/easy-floorplan" } },
    });
    const failingPr = makePr({ number: 551 });
    const okPr = makePr({ number: 552 });
    const posted: number[] = [];

    const api = {
      async request(path: string, options: any = {}) {
        const method = options.method ?? "GET";
        if (
          method === "GET" &&
          path === "repos/irori-org/easy-floorplan/pulls?state=open&per_page=100"
        ) {
          return [sameRepoPr, failingPr, okPr];
        }
        if (method === "GET" && path === "repos/irori-org/easy-floorplan/pulls/551") {
          throw new report.GitHubError(500, "transient upstream error");
        }
        if (method === "GET" && path === "repos/irori-org/easy-floorplan/pulls/552") {
          return okPr;
        }
        if (method === "GET" && path.startsWith("repos/irori-org/easy-floorplan/actions/runs?")) {
          return { workflow_runs: [makeWorkflowRun()] };
        }
        if (method === "GET" && path.includes("/check-runs?")) {
          return { check_runs: [] };
        }
        if (
          method === "GET" &&
          path === "repos/irori-org/easy-floorplan/issues/552/comments?per_page=100"
        ) {
          return [];
        }
        if (method === "POST" && path === "repos/irori-org/easy-floorplan/issues/552/comments") {
          posted.push(552);
          return { id: 1 };
        }
        throw new Error(`Unexpected request: ${method} ${path}`);
      },
    };

    await expect(
      report.main({ api, env: { GITHUB_REPOSITORY: "irori-org/easy-floorplan" } }),
    ).rejects.toThrow("1 pull request(s) could not be checked");
    expect(posted).toEqual([552]);
  });
});
