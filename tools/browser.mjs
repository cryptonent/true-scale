// Shared by check.mjs and record.mjs: serve engine/ on a free port and open
// a scene in headless Chrome on the GPU, on the page's stepped clock.
import fs from 'fs';
import os from 'os';
import { serve } from './serve.mjs';

let chromium;
try {
  ({ chromium } = await import('playwright-core'));
} catch {
  console.error('true-scale: run `npm install` in tools/ first (it installs playwright-core).');
  process.exit(1);
}

const CANDIDATES = {
  darwin: [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  ],
  linux: ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium'],
  win32: [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ],
};

export function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  return (CANDIDATES[os.platform()] ?? []).find((p) => fs.existsSync(p));
}

// Opens ?scene=<name>&<mode> at the given size. mode: 'clock' (the page
// with its controls) or 'film' (the recording layout with the end card).
export async function openScene(name, { width, height, scale = 1, mode = 'clock', dir }) {
  const server = await serve(0, dir);
  const port = server.address().port;
  const executablePath = findChrome();
  const args = ['--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'];
  if (os.platform() === 'darwin') args.push('--use-angle=metal');
  const browser = await chromium.launch({ executablePath, headless: true, args });
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && errors.push(`${m.type()}: ${m.text()}`));
  await page.goto(`http://127.0.0.1:${port}/?scene=${encodeURIComponent(name)}&${mode}`);
  await page.waitForFunction(() => window.FILMCTL);
  const step = (ms = 1000 / 60) => page.evaluate((v) => FILMCTL.step(v), ms);
  // Run frames until the scene has started and every model has loaded.
  const t0 = Date.now();
  for (;;) {
    await step();
    await page.waitForTimeout(15);
    const state = await page.evaluate(() => (window.TRUESCALE ? (window.TRUESCALE.ready() ? 'ready' : 'loading') : document.querySelector('[role=alert]') ? 'error' : 'starting'));
    if (state === 'ready') break;
    if (state === 'error' || Date.now() - t0 > 90000) {
      const msg = await page.evaluate(() => document.querySelector('[role=alert]')?.textContent ?? 'the page never finished loading');
      await browser.close();
      server.close();
      throw new Error(msg + (errors.length ? '\n' + errors.join('\n') : ''));
    }
  }
  return {
    page,
    errors,
    step,
    async steps(seconds, fps = 60) {
      for (let i = 0; i < Math.round(seconds * fps); i++) await step(1000 / fps);
    },
    async close() {
      await browser.close();
      server.close();
    },
  };
}
