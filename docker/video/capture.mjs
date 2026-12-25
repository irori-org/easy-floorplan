// Drive the studio dashboard in headless Chromium at 1920x1080.
//
// Usage:
//   node docker/video/capture.mjs probe <out-dir>   -> screenshots of each preview scene
//   node docker/video/capture.mjs cast  <out-dir>   -> full CDP screencast + manifest.json + events.json
//
// Environment:
//   HA_URL        Studio Home Assistant URL (default: http://127.0.0.1:18126)
//   HA_DASHBOARD  Dashboard path (default: /video-studio)
//   HA_TOKEN      Home Assistant access token (or long-lived access token)
//   HA_AUTH_FILE  JSON file with { access_token, refresh_token? } (auto-refreshed if refresh_token is set)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const [mode, out] = process.argv.slice(2);
if (!mode || !out || !['probe', 'cast'].includes(mode)) {
  console.error('Usage: node docker/video/capture.mjs <probe|cast> <out-dir>');
  process.exit(1);
}

mkdirSync(out, { recursive: true });

const url = (process.env.HA_URL || 'http://127.0.0.1:18126').replace(/\/$/, '');
const dashboard = process.env.HA_DASHBOARD || '/video-studio';

async function loadAuth() {
  if (process.env.HA_TOKEN) {
    return { access_token: process.env.HA_TOKEN, refresh_token: '' };
  }
  const authPath = process.env.HA_AUTH_FILE;
  if (!authPath) {
    throw new Error('Set HA_TOKEN or HA_AUTH_FILE to authenticate with the studio Home Assistant.');
  }
  const auth = JSON.parse(readFileSync(authPath, 'utf8'));
  // Verify the access token; if expired and a refresh token exists, renew it automatically.
  const check = await fetch(`${url}/api/`, {
    headers: { Authorization: `Bearer ${auth.access_token}` },
  });
  if (check.ok) return auth;
  if (!auth.refresh_token) {
    throw new Error(`Studio HA rejected HA_AUTH_FILE token (HTTP ${check.status}) and no refresh_token is present.`);
  }
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: auth.refresh_token,
    client_id: `${url}/`,
  });
  const res = await fetch(`${url}/auth/token`, { method: 'POST', body });
  if (!res.ok) {
    throw new Error(`Failed to refresh studio HA token (HTTP ${res.status}).`);
  }
  const refreshed = await res.json();
  const next = { ...auth, access_token: refreshed.access_token };
  writeFileSync(authPath, JSON.stringify(next, null, 2) + '\n');
  return next;
}

const auth = await loadAuth();
const browser = await chromium.launch({
  args: ['--enable-gpu', '--use-angle=vulkan', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 1,
});
const cdp = await page.context().newCDPSession(page);
await cdp.send('Network.enable');
await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });

const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});

await page.addInitScript(
  ([a, u]) =>
    localStorage.setItem(
      'hassTokens',
      JSON.stringify({
        access_token: a.access_token,
        refresh_token: a.refresh_token,
        token_type: 'Bearer',
        expires_in: 1800,
        expires: Date.now() + 1700e3,
        hassUrl: u,
        clientId: `${u}/`,
      }),
    ),
  [auth, url],
);

await page.goto(`${url}${dashboard}`);
const card = page.locator('easy-floorplan-video-card');
try {
  await card.locator('.movie').waitFor({ state: 'attached', timeout: 30000 });
} catch (e) {
  await page.screenshot({ path: `${out}/fail.jpg` });
  console.error(page.url(), errors);
  throw e;
}
await page.waitForTimeout(2500);

if (mode === 'probe') {
  await page.screenshot({ path: `${out}/0-card.jpg`, quality: 90 });
  /** @type {Array<[string, number]>} */
  const probeScenes = [
    ['edit', 2200],
    ['connect', 2200],
    ['sun', 2200],
    ['three', 2800],
  ];
  for (const [id, wait] of probeScenes) {
    await card.locator(`#${id}`).click();
    await page.waitForTimeout(wait);
    await page.screenshot({ path: `${out}/${id}.jpg`, quality: 90 });
  }
} else if (mode === 'cast') {
  /** @type {Array<{ file: string; t: number; epoch: number }>} */
  const take = [];
  let i = 0;
  /** @type {number | null} */
  let t0 = null;
  /** @type {Array<Promise<void>>} */
  const pending = [];
  cdp.on('Page.screencastFrame', (f) => {
    const ts = f.metadata.timestamp ?? Date.now() / 1000;
    t0 ??= ts;
    const file = `${String(i++).padStart(5, '0')}.jpg`;
    pending.push(Promise.resolve().then(() => writeFileSync(`${out}/${file}`, Buffer.from(f.data, 'base64'))));
    take.push({ file, t: Math.round((ts - t0) * 1000), epoch: Math.round(ts * 1000) });
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 92,
    maxWidth: 1920,
    maxHeight: 1080,
    everyNthFrame: 1,
  });
  await page.waitForTimeout(500);
  await card.locator('#play').click();
  const start = Date.now();
  while (Date.now() - start < 75000) {
    const state = await card.locator('.movie').getAttribute('data-state');
    if (state === 'error' || state === 'finished') break;
    await page.waitForTimeout(200);
  }
  await page.waitForTimeout(300);
  await cdp.send('Page.stopScreencast');
  await Promise.all(pending);
  writeFileSync(`${out}/manifest.json`, JSON.stringify(take));
  writeFileSync(`${out}/events.json`, (await card.locator('.debug').textContent()) || '[]');
  const state = await card.locator('.movie').getAttribute('data-state');
  console.log(JSON.stringify({ frames: take.length, seconds: (take.at(-1)?.t ?? 0) / 1000, state }));
  if (state !== 'finished') {
    console.error(`The take did not finish (state: ${state}), so do not encode it. See ${out}/events.json.`);
    process.exitCode = 1;
  }
}

console.log(JSON.stringify({ errors: errors.slice(0, 10) }));
await browser.close();
