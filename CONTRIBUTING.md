# Contributing

## Everyday commands

```bash
npm install
npm run build         # bundles to dist/easy-floorplan-card.js
npm run watch         # rebuild on change
npm run typecheck     # src/, demo/ and Node tooling configs
npm test              # node suite (jsdom where a test file opts in)
npm run test:browser  # editor gesture tests, in headless Chromium
npm run ha            # a real Home Assistant in Docker — see docker/README.md
npm run demo:build    # the demo that runs in a browser — see demo/README.md
```

Releases are built and attached automatically by GitHub Actions when a GitHub
release is published.

## Checks and tests

| Check | Command | When |
| --- | --- | --- |
| Type check | `npm run typecheck` | Always. Covers `src/` and `demo/overlay` (`tsconfig.json`), and root configs / `docker/*.mjs` / `demo/*.mjs` / `.github/fork-checks/*.mjs` (`tsconfig.node.json`). Add new root configs to `tsconfig.node.json` (`src/tsconfig-coverage.test.ts` catches misses). |
| Node tests | `npm test` | Always. Pure modules; add `// @vitest-environment jsdom` at the top of a test file if it needs a DOM. |
| Browser tests | `npm run test:browser` | When touching editor pointer handling, SVG coordinate mapping/layout, drag queueing, or teardown. Add a `*.browser.test.ts` case for gesture bug fixes. |

First-time setup for the browser suite (downloads Chromium, ~150 MB):

```bash
npx playwright install chromium
```

The rationale behind the split TypeScript projects and test suites lives in
`tsconfig.node.json`, `src/tsconfig-coverage.test.ts`, and
`vitest.browser.config.ts`.

### Check a branch on your fork

You can run [Validate](.github/workflows/validate.yml) before opening a pull request
or while GitHub holds upstream workflow runs for maintainer approval.
In your fork, open **Actions**, enable workflows if needed, then push your branch.
For an existing push, select **Validate → Run workflow** and choose your branch.

Open the run for your latest commit and check **build** and **browser-tests**
separately: **validate-hacs** checks the repository itself and may fail on a fork
without releases. When upstream checks are waiting for approval on a fork pull
request, the advisory [Fork checks](.github/workflows/fork-checks.yml) workflow
summarizes these two jobs in one updating comment and resets to “Not run yet” after
each new push. Fork checks are optional and don't replace the checks on the pull
request.

## Documenting a feature

Describe a new feature or option in the guide it belongs to under `docs/`. The README's
Features list stays at a few grouped lines: link a new guide section from the line it
fits, rather than adding a bullet.

A guide says what the card does and how to set it up, as it is now. Put how the code works,
and why, in `docs/dev/` ([lighting](docs/dev/lighting.md) is an example), and what changed
between versions in the release notes.

## Commit messages

`Topic: a declarative sentence` — see `git log`.
