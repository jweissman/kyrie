/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Browser } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';

// Play to the first meaningful action on a world made ahead (EngineAhead, OR-2711), measured in the built page as
// test/play-first-act-browser measures a world drawn: the site built with one seed made ahead (so the title names it)
// and served (a page read from a file fetches nothing beside it), Play pressed the moment it shows and A new life, at
// once the moment it is asked; from Play to the first frame of play drawn with its acts. Cold only: the title's roll is
// what a world made ahead spares. Logged with the engine's own phases (none: nothing drawn or placed); the ceiling is
// generous and catches only a world made ahead not taken up (a world drawn cold is 15-18 s here).
const seed = 'pufopude';
describe.skipIf(!process.env.KYRIE_BROWSER)('Play to the first meaningful action, its world made ahead', () => {
  let site = '', browser: Browser, server: ReturnType<typeof Bun.serve>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-play-ahead-'));
    await SiteBuild.site(site);
    const made = Bun.spawnSync(['bun', 'scripts/site-snapshots.ts', join(site, 'snapshots'), '--seeds', seed],
      { cwd: SiteBuild.root, stderr: 'inherit' });
    expect(made.exitCode).toBe(0);
    server = Bun.serve({ port: 0, fetch: SiteBuild.serve.bind(SiteBuild, site) });
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => {
    await browser?.close(); await server?.stop(true); await rm(site, { recursive: true, force: true });
  });
  it.each([[1280, 800], [390, 844]] as const)('at %ix%i, cold', async (width, height) => {
    const totals: number[] = [];
    let engine: Record<string, number> = {};
    for (let i = 0; i < 3; i++) {
      const touch = width < 600;
      const context = await browser.newContext({ viewport: { width, height },
        ...touch ? { hasTouch: true, isMobile: true } : {} });
      const page = await context.newPage();
      await page.goto(`http://localhost:${server.port}/mono.html?render=painted`);
      await page.waitForSelector('[data-action="begin"]', { state: 'visible', timeout: 60000 });
      totals.push(await page.evaluate(() => new Promise<number>(done => {
        const start = performance.now();
        let second = 0;
        const ready = () => document.querySelector('.stage[data-mode="explore"] [data-act], .prologue-page .go-on, '
          + '.prologue-page [data-action="answer"]');
        new MutationObserver((_, watching) => {
          const row = document.querySelector<HTMLElement>('.begin-menu [data-action="set-out-now"]');
          if (!second && row) { second = performance.now(); row.click(); return; }
          if (second && ready()) { watching.disconnect(); done(Math.round(performance.now() - start)); }
        }).observe(document.body, { subtree: true, childList: true, attributes: true });
        document.querySelector<HTMLElement>('[data-action="begin"]')!.click();
      })));
      engine = await page.evaluate(() => (window as unknown as { kyrieMono: { inspect(): { begun?: Record<string,
        number> } } }).kyrieMono.inspect().begun ?? {});
      await context.close();
    }
    const sorted = [...totals].sort((a, b) => a - b);
    console.log(`PLAY AHEAD ${width}x${height} cold p50 ${sorted[1]} max ${sorted[2]} runs=${JSON.stringify(totals)} `
      + `engine=${JSON.stringify(engine)}`);
    expect(engine.draw).toBeUndefined();
    expect(sorted[2]!).toBeLessThan(8000);
  }, 600000);
});
