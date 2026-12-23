import { defineConfig } from "vitest/config";

/**
 * The browser suite: tests that need real layout, a live `getScreenCTM()`,
 * and pointer handling (issue #233). jsdom has none of these and happy-dom
 * fakes them (an identity CTM, zero layout), which lets a regression test pass
 * against the very bug it was written for — so these run in Chromium, via
 * Playwright.
 *
 * Kept out of `npm test` on purpose: the node suite stays fast, and this one
 * runs separately (`npm run test:browser`) and in its own CI job.
 *
 * Tests dispatch synthetic `PointerEvent`s from the page so they can scroll
 * the canvas between a move and the frame that applies it; if a change needs
 * real mouse input (such as pointer capture across elements), use a Playwright
 * script instead. `@vitest/browser` peer-depends on one exact `vitest` version,
 * so both stay pinned without a caret in `package.json` and must be bumped
 * together.
 */
export default defineConfig({
  test: {
    name: "browser",
    include: ["src/**/*.browser.test.ts"],
    browser: {
      enabled: true,
      provider: "playwright",
      name: "chromium",
      headless: true,
      screenshotFailures: false,
    },
  },
});
