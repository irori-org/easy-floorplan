import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { load } from "js-yaml";
import { describe, expect, it } from "vitest";
import { checkBanner, releaseVersion } from "../.github/scripts/release-checks";

describe("draft release checks", () => {
  it("derives the bundle version from a stable tag", () => {
    expect(releaseVersion("v10.0.12")).toBe("10.0.12");
  });

  it.each(["3.6.0", "v3.6", "v03.6.0", "v3.6.0-rc.1", "v3x6x0", "v3.6.0\n"])(
    "rejects invalid tag %j",
    (tag) => expect(() => releaseVersion(tag)).toThrow("Expected a stable tag"),
  );

  it("requires an exact version in the card's console banner", () => {
    const messages = ["Loading", "%c EASY-FLOORPLAN %c 3.6.10 "];
    checkBanner(messages, "3.6.10");
    expect(() => checkBanner(messages, "3.6.1")).toThrow("Expected");
    expect(() => checkBanner([], "3.6.10")).toThrow("Expected");
  });

  it("skips the published-release build for an attached card and disables overwrites", () => {
    const workflow = load(readFileSync(".github/workflows/release.yml", "utf8")) as any;
    const build = workflow.jobs.build;
    expect(build.if).toBe("${{ !contains(github.event.release.assets.*.name, 'easy-floorplan-card.js') }}");
    const upload = build.steps.find((step: { uses?: string }) => step.uses?.startsWith("softprops/action-gh-release@"));
    expect(upload.with.overwrite_files).toBe(false);
  });
});

describe("draft creation", () => {
  const workflow = load(readFileSync(".github/workflows/draft.yml", "utf8")) as any;
  const script = workflow.jobs.draft.steps.find((step: { run?: string }) => step.run?.includes("gh release create")).run;

  // Use Git Bash on Windows, where bash on PATH may point to WSL.
  const bash = process.platform === "win32"
    ? resolve(execFileSync("git", ["--exec-path"], { encoding: "utf8" }).trim(), "../../../bin/bash.exe")
    : "bash";

  // Simulate the filtered gh api output and record any attempt to create a draft.
  function runDraft(refs: string, drafts: string, failLookup = false) {
    const stub = `
      gh() {
        case "$1 $2" in
          "api repos/owner/repo/git/matching-refs/tags/$TAG") echo "$REFS" ;;
          "api repos/owner/repo/releases?per_page=100")
            [[ "$*" == *--paginate* ]] || return 2
            [[ "$FAIL" == true ]] && return 1
            echo "$DRAFTS" ;;
          "release create") echo "create $3" ;;
          *) return 2 ;;
        esac
      }
    `;
    return spawnSync(bash, ["-ec", stub + script], {
      encoding: "utf8",
      env: {
        PATH: process.env.PATH,
        GH_REPO: "owner/repo",
        TAG: "v3.6.0",
        REFS: refs,
        DRAFTS: drafts,
        FAIL: String(failLookup),
      },
    });
  }

  it("refuses a matching draft even without a Git tag", () => {
    const result = runDraft("", "v3.5.0\nv3.6.0");
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("Draft already exists");
    expect(result.stdout).not.toContain("create v3.6.0");
  });

  it("still refuses an existing Git tag", () => {
    const result = runDraft("refs/tags/v3.6.0", "");
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("Tag already exists");
  });

  it("creates a draft when there are no tags or drafts", () => {
    const result = runDraft("", "");
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe("create v3.6.0");
  });

  it("allows distinct tags that share a prefix", () => {
    const result = runDraft("refs/tags/v3.6.01", "v3.6.0-rc.1");
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe("create v3.6.0");
  });

  it("stops when the release lookup fails", () => {
    const result = runDraft("", "", true);
    expect(result.status).toBe(1);
    expect(result.stdout).not.toContain("create v3.6.0");
  });
});
