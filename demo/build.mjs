// Builds the browser demo: Home Assistant's own web demo with Easy Floorplan and
// the home in home.yaml inside it. The result, demo/dist, is plain files that
// need no server. See README.md.
//
//   npm run demo:build
//
// The first run downloads the frontend and its dependencies (about 1.5 GB).

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { load } from "js-yaml";

// The version of Home Assistant's frontend, and the commit it must be. Their
// demo is internal code that can change in any release, so only move this on
// purpose: see "Updating Home Assistant" in README.md.
const TAG = "20261125.7";
const COMMIT = "fdda759a62a4231de9ece48ba06c7b2d26546ecc";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const frontend = join(here, ".frontend");
const output = join(here, "dist");

const run = (command, args, cwd, env = {}) =>
  execFileSync(command, args, {
    cwd,
    stdio: "inherit",
    env: { ...process.env, ...env },
    // npm and npx are .cmd files on Windows.
    shell: process.platform === "win32",
  });
const git = (...args) => execFileSync("git", args, { cwd: frontend, encoding: "utf8" }).trim();

if (!existsSync(join(frontend, ".git"))) {
  mkdirSync(frontend, { recursive: true });
  git("init", "--quiet");
  git("remote", "add", "origin", "https://github.com/home-assistant/frontend.git");
}
let head = "";
try {
  head = git("rev-parse", "HEAD");
} catch {
  // Nothing checked out yet.
}
if (head !== COMMIT) {
  git("fetch", "--quiet", "--depth", "1", "origin", `refs/tags/${TAG}`);
  const fetched = git("rev-parse", "FETCH_HEAD^{commit}");
  if (fetched !== COMMIT) throw new Error(`${TAG} is ${fetched}, expected ${COMMIT}`);
}

// Start from their files every time, so that an old patch is never left behind.
git("checkout", "--quiet", "--force", COMMIT);
git("clean", "--quiet", "-fd", "demo");
git("apply", join(here, "frontend.patch"));

const config = join(frontend, "demo/src/configs/easy-floorplan");
cpSync(join(here, "overlay"), config, { recursive: true });
writeFileSync(join(config, "home.json"), JSON.stringify(load(readFileSync(join(here, "home.yaml"), "utf8"))));

const { packageManager } = JSON.parse(readFileSync(join(frontend, "package.json"), "utf8"));
run("npx", ["--yes", packageManager, "install", "--frozen-lockfile"], frontend, { HUSKY: "0" });
run("node", ["node_modules/gulp/bin/gulp.js", "build-demo"], frontend, {
  // Other languages need a GitHub sign-in to download; the demo is in English.
  SKIP_FETCH_NIGHTLY_TRANSLATIONS: "1",
  NODE_OPTIONS: "--max-old-space-size=6144",
});
run("npm", ["run", "build"], root);

rmSync(output, { recursive: true, force: true });
// Leave out source maps, and what only Home Assistant's own demo pages use.
const unused = new Set(["assets", "components.html", "embed.js", "stub_config"]);
const built = join(frontend, "demo/dist");
cpSync(built, output, {
  recursive: true,
  filter: (path) => !path.endsWith(".map") && !unused.has(relative(built, path)),
});
cpSync(join(root, "dist/easy-floorplan-card.js"), join(output, "easy-floorplan-card.js"));
// Apache-2.0 asks for the licence, and a note that the files were changed.
cpSync(join(frontend, "LICENSE.md"), join(output, "HOME-ASSISTANT-LICENSE.txt"));
writeFileSync(
  join(output, "NOTICE.txt"),
  `This demo is built from the Home Assistant frontend ${TAG}
(https://github.com/home-assistant/frontend, Apache License 2.0, see
HOME-ASSISTANT-LICENSE.txt), changed to show Easy Floorplan
(https://github.com/irori-org/easy-floorplan, under its own licence) with a
made-up home.
It is not an official Home Assistant site.
`,
);
console.log(`\nBuilt ${output}\nOpen it with: npm run demo`);
