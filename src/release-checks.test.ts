import { readFileSync } from "node:fs";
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
