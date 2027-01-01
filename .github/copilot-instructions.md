# Instructions for automated code review

Easy Floorplan is a Home Assistant Lovelace custom card (TypeScript, Lit, SVG/3D rendering,
and a visual editor). Maintainers review your comments, so precision matters more than volume:
one verified finding beats five guesses.

## Before reporting

- **CI decides whether code type-checks, builds, and passes existing tests.** Don't report
  compile, TypeScript, or formatting issues when CI ran and passed for that commit. If CI
  failed — or is pending or unavailable (for example, a fork PR awaiting workflow approval) —
  only report compilation or type errors you have independently reproduced. `Validate` runs
  `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:browser` (Chromium).
- **Check files before claiming what they contain.** Quote the actual file and line rather than
  inferring behaviour.
- **Don't repeat resolved threads.** If a thread on the same code was answered and resolved,
  don't raise the same point again unless the relevant code changed.
- **Give a concrete reproduction.** For behaviour bugs, state the exact inputs, config, or user
  steps that trigger the failure.

## Decisions already made (don't flag these)

- **`tsconfig.json` and `tsconfig.node.json` are intentionally split.** `tsconfig.json` covers
  browser code (`src/`, `demo/overlay`); `tsconfig.node.json` covers root configs and Node
  scripts (`docker/`, `demo/*.mjs`), and `src/tsconfig-coverage.test.ts` enforces that no file
  escapes both. Don't propose merging the two configs.
- **`dist/easy-floorplan-card.js` is built on release, not committed to `main`.** `src/index.ts`
  bundles everything (including `lit`) into one ES module for Home Assistant custom card
  loading.
- **`validate-hacs` is skipped on fork pull requests on purpose.** Forks have no release asset
  for HACS validation to check (`validate.yml`).
- **YAML examples in `docs/` quote `'y':` on purpose.** `src/config-coordinates.test.ts` parses
  docs examples under YAML 1.1, where an unquoted `y` parses as boolean `true`.
- **Browser gesture tests (`*.browser.test.ts`) are separate from the node suite (`*.test.ts`).**
  Pointer handling, layout, and SVG CTM behaviour run in Chromium (`vitest.browser.config.ts`)
  so `npm test` stays fast. Don't suggest moving pure logic tests into Chromium or vice versa
  without a layout/CTM reason.
- **Do not add new dependencies lightly.** The card ships as a single browser bundle; prefer
  small local helpers over runtime npm packages.

## What's most useful (review every PR regardless of author)

- **Reproducible bugs** in 2D/3D rendering, roof geometry, editor undo/save/drag flows, Area
  card source handling, or Replay history playback.
- **Missing regression tests** for bug fixes or behaviour changes, especially edge cases
  (empty/malformed YAML, multi-floor state, rapid Save/Apply/Undo races).
- **Supply-chain and security issues** on any PR (including repeat contributors and
  maintainers):
  - Unpinned GitHub Actions (`@main` or mutable version tags instead of full 40-char SHAs).
  - Unsafe `pull_request_target` workflows checking out PR head code or interpolating untrusted
    PR fields into shell commands.
  - Unexpected changes to `package.json`, `package-lock.json`, build/release scripts,
    `docker/`, `demo/`, or test fixtures that weaken checks or introduce hidden execution.
  - Unsafe HTML/SVG/CSS injection from user-supplied Home Assistant entity states, labels, or
    YAML strings.
