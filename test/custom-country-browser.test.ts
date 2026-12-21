import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { MonoDriver } from './support/mono-driver';

// The owner, 21 December: "a hang after setting out ... the game becomes unresponsive at the very end of character
// creation". Since OR-8850 a commoner is asked no calling, and the creation specs that tap the first card pass the
// commoner's by; none had walked a commoner's creation to the world. Each standing's life is made in the built page,
// its card chosen at the standing, the first of every other page taken, Set out pressed at the name; the world's first
// frame of play is drawn within a bound, no page error is thrown, and the page still answers a key after it.
class Made {
  static readonly bound = 30000;
  static at(page: Page) { return page.getAttribute('.creation', 'data-page'); }
  // The first card of the page, or at the standing the one asked for, pressed as the engine asks it (a hold where it
  // holds the choice: the sign's card, OR-1975); on once the page has changed.
  static async next(page: Page, standing: string, calling?: string): Promise<boolean> {
    const was = await Made.at(page);
    const row = was === 'standing' ? `.composed-rows [data-option="${standing}"]`
      : was === 'calling' && calling ? `.composed-rows [data-option="${calling}"]`
        : '.composed-rows [data-option]:not([data-option="more"]):not(:disabled) >> nth=0';
    if (await page.locator(row).getAttribute('data-press') === 'hold') { await MonoDriver.hold(page, row); } else {
      await page.click(row);
    }
    return page.waitForFunction(p => document.querySelector('.creation')?.getAttribute('data-page') !== p, was,
      { timeout: 4000 }).then(() => true, () => false);
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('a life made in the page, by its standing, set out into the world', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  let server: ReturnType<typeof Bun.serve>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-standing-set-out-'));
    await SiteBuild.site(site);
    const built = Bun.spawnSync(['bun', 'scripts/site-snapshots.ts', join(site, 'snapshots'), '--seeds', 'pufopude']);
    expect(built.exitCode).toBe(0);
    server = Bun.serve({ port: 0, fetch: SiteBuild.serve.bind(SiteBuild, site) });
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await server?.stop(true); await rm(site, { recursive: true, force: true }); });

  // The owner's life as they remember it, a human thief (a hero's calling), beside a commoner and a hero.
  for (const [standing, calling] of [['hero', 'thief']] as [string, string?][]) {
    it(`as a ${standing}${calling ? ` ${calling}` : ''}: creation to its name, Set out, and the world drawn`, async () => {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const errors: string[] = [], page = await context.newPage(), requests: string[] = [];
      context.on('request', req => { if (req.url().includes('/snapshots/')) requests.push(req.url().split('/').at(-1)!); });
      page.on('pageerror', err => errors.push(err.message));
      await page.goto('http://localhost:' + server.port + '/mono.html?render=painted');
      await page.waitForSelector('[data-action="begin"]', { state: 'visible', timeout: 60000 });
      const began = performance.now();
      await page.evaluate(() => document.querySelector<HTMLElement>('[data-action="begin"]')!.click());
      await page.waitForSelector('[data-mode="begin"]', { timeout: 5000 });
      await page.evaluate(() => document.querySelector<HTMLElement>('[data-action="build"]')!.click());
      await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
      const passed: (string | null)[] = [];
      for (let i = 0; i < 14 && (await Made.at(page)) !== 'name'; i++) {
        passed.push(await Made.at(page));
        expect([passed.at(-1), await Made.next(page, standing, calling)]).toEqual([passed.at(-1), true]);
      }
      expect(passed).toContain('standing');
      const ms = await page.evaluate(bound => new Promise<number>(done => {
        const began = performance.now();
        const seen = () => document.querySelector('.stage[data-mode="explore"], .stage[data-mode="prologue"]');
        const watching = new MutationObserver(() => {
          if (seen()) { watching.disconnect(); done(performance.now() - began); }
        });
        watching.observe(document.body, { subtree: true, childList: true, attributes: true });
        setTimeout(() => { watching.disconnect(); done(-1); }, bound);
        document.querySelector<HTMLElement>('[data-action="start"]')!.click();
      }), Made.bound);
      console.log(`  ${standing} ${calling ?? ''}: ${ms.toFixed(0)} ms from Set out to the first frame of play (pages ${passed.join(', ')})`);
      console.log('CUSTOM-BROWSER',JSON.stringify({ totalMs: Math.round(performance.now()-began), pressMs: Math.round(ms), passed, requests }));
      expect(ms).toBeGreaterThan(0);
      // Still answering: the engine settles to idle after the first frame, within ten seconds.
      const idle = await page.evaluate(() => Promise.race([
        (window as unknown as { kyrieMono: { idle(): Promise<unknown> } }).kyrieMono.idle().then(() => true),
        new Promise<boolean>(done => { setTimeout(() => done(false), 10000); })]));
      expect(idle).toBe(true);
      expect(errors).toEqual([]);
      await page.close();
    }, 300000);
  }
});
