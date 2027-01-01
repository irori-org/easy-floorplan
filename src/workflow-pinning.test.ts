import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { load } from "js-yaml";
import { describe, expect, it } from "vitest";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const WORKFLOWS_DIR = join(ROOT, ".github/workflows");
const PINNED_SHA = /^[^@]+@[0-9a-f]{40}$/;
const PINNED_IMAGE = /^docker:\/\/[^@]+@sha256:[0-9a-f]{64}$/;

function isPinned(ref: string): boolean {
  if (ref.startsWith("./")) return true;
  return (ref.startsWith("docker://") ? PINNED_IMAGE : PINNED_SHA).test(ref);
}

function collectUses(workflow: any): string[] {
  const refs: string[] = [];
  for (const job of Object.values<any>(workflow?.jobs ?? {})) {
    if (typeof job?.uses === "string") refs.push(job.uses);
    for (const step of job?.steps ?? []) {
      if (typeof step?.uses === "string") refs.push(step.uses);
    }
  }
  return refs;
}

describe("GitHub Actions supply-chain hygiene", () => {
  const workflowFiles = readdirSync(WORKFLOWS_DIR)
    .filter((f) => f.endsWith(".yml") || f.endsWith(".yaml"))
    .sort();

  it("pins every third-party workflow action to a full 40-character commit SHA", () => {
    expect(workflowFiles.length).toBeGreaterThan(0);
    const unpinned: string[] = [];
    for (const file of workflowFiles) {
      const parsed = load(readFileSync(join(WORKFLOWS_DIR, file), "utf8"));
      for (const ref of collectUses(parsed)) {
        if (!isPinned(ref)) {
          unpinned.push(`${file}: ${ref}`);
        }
      }
    }
    expect(unpinned).toEqual([]);
  });

  it("requires a digest on docker:// images", () => {
    expect(isPinned("docker://ghcr.io/example/action:main")).toBe(false);
    expect(isPinned(`docker://ghcr.io/example/action:main@sha256:${"a".repeat(64)}`)).toBe(true);
  });

  it("configures Dependabot to keep pinned GitHub Actions updated", () => {
    const dependabot = load(readFileSync(join(ROOT, ".github/dependabot.yml"), "utf8")) as any;
    expect(dependabot?.version).toBe(2);
    expect(
      dependabot?.updates?.some((u: any) => u["package-ecosystem"] === "github-actions"),
    ).toBe(true);
  });
});
