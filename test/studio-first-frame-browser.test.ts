/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// The first frame the page paints is dark, the studio's mark in it (OR-37; the owner, 16 November: "a white flash and
// a long wait before the studio's mark"). Served as Pages serves it, with its stylesheets slow to come (as
// test/studio-mark-browser serves them) and as they come at once: at the first animation frame, which the browser runs
// only as it is about to paint, the ground of the page and of its body is dark, and the mark is in the page and
// drawn, never a blank page under it first. The cheap half (the head's own dark, the mark first in the body) is
// test/small/studio-mark-dark's. Opt in with KYRIE_BROWSER=1.
interface First { ground: string; body: string; mark: boolean; at: number }
const probe = () => {
  const w = window as unknown as { __first?: First };
  const tick = () => {
    if (!document.body) { requestAnimationFrame(tick); return; }
    const mark = document.getElementById('pre-ident'), box = mark?.getBoundingClientRect();
    w.__first ??= { ground: getComputedStyle(document.documentElement).backgroundColor,
      body: getComputedStyle(document.body).backgroundColor, at: performance.now(),
      mark: !!mark && getComputedStyle(mark).display !== 'none' && !!box && box.width > 0 && box.height > 0 };
  };
  requestAnimationFrame(tick);
};
// The relative luminance of a computed rgb() colour.
const luminance = (rgb: string): number => {
  const [r, g, b] = (rgb.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map(Number).map(c => c / 255)
    .map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

describe.skipIf(!process.env.KYRIE_BROWSER)('the first frame before the studio\'s mark', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>, server: ReturnType<typeof Bun.serve>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-first-frame-'));
    await SiteBuild.site(site, {});
    server = Bun.serve({ port: 0, fetch: r => SiteBuild.serve(site, r) });
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => {
    await browser?.close(); server?.stop(true); await rm(site, { recursive: true, force: true });
  });
  for (const slow of [900, 0]) {
    it(`is dark with the mark in it, the stylesheets ${slow ? `${slow} ms slow` : 'at once'}`, async () => {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await context.newPage();
      if (slow) {
        await page.route('**/*.css', async route => { await new Promise(r => setTimeout(r, slow)); await route.continue(); });
      }
      await page.addInitScript(`(${probe.toString()})()`);
      await page.goto(`http://localhost:${server.port}/mono.html?ident&render=painted`);
      await page.waitForFunction(() => !!(window as unknown as { __first?: First }).__first, null, { timeout: 30000 });
      const first = await page.evaluate(() => (window as unknown as { __first: First }).__first);
      console.log(`  first frame: ${JSON.stringify(first)}`);
      expect([first.ground, luminance(first.ground) < 0.01]).toEqual([first.ground, true]);
      expect([first.body, luminance(first.body) < 0.01]).toEqual([first.body, true]);
      expect(first.mark).toBe(true);
      await context.close();
    }, 120000);
  }
});
