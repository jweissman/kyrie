/// <reference lib="dom" />
import { chromium, type Page } from 'playwright-core';
import { join, resolve } from 'node:path';
import { MonoDriver } from './mono-driver';

// Opens the built Mono client in a real browser for tests and recorders. Requires `bun run web:build` and a
// Playwright Chromium (KYRIE_CHROMIUM may name the executable).
export class MonoBrowser {
  static async launch(args: string[] = []) {
    const path = process.env.KYRIE_CHROMIUM;
    return chromium.launch({ ...path ? { executablePath: path } : {}, args });
  }
  static async page(browser: Awaited<ReturnType<typeof MonoBrowser.launch>>, size: { width: number; height: number },
    options: { site?: string; pointer?: boolean; query: string; reduced?: boolean }) {
    const page = await browser.newPage({ viewport: size, ...(options.pointer ? { hasTouch: true } : {}),
      ...(options.reduced ? { reducedMotion: 'reduce' as const } : {}) });
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`file://${join(options.site ?? resolve(import.meta.dir, '../../out/site'), 'mono.html')}`
      + MonoBrowser.dressed(options.query));
    await page.evaluate(() => { try { localStorage.clear(); } catch { /* file:// may refuse storage */ } });
    await page.reload();
    return { page, errors, driver: new MonoDriver(page, options.pointer) };
  }
  // A life set out as a spec scripts it (kyrieMono.begin, as a kept walk is played again): one with no birth sign
  // meets on its way in what the country alone draws (Origins.meeting), never what a life made at creation draws by
  // who it is, so its first scene stands still when names or the making change (OR-8722: a1's kin's default life,
  // renamed, met the pedlar and the robbers where the specs had met the wagoner and his cart).
  static async scripted(page: Page, seed: string, origin?: string, classId = 'warrior') {
    await page.waitForFunction(() => 'kyrieMono' in window, null, { timeout: 120000 });
    await page.evaluate(`window.kyrieMono.begin(${JSON.stringify({ campaign: 'world', seed, ...origin ? { origin } : {},
      party: [{ name: 'Wenna', raceId: 'human', classId }] })})`);
    await page.waitForFunction('window.kyrieMono.inspect().mode === "explore"', null, { timeout: 180000 });
  }
  // The address with the painted page asked for, where it asks for no rendering: the Spectrum is the default (the
  // owner, 29 November), and these specs test the painted dress.
  static dressed(query: string): string {
    if (/[?&]render=/.test(query)) { return query; }
    return query ? `${query}&render=painted` : '?render=painted';
  }
  static async metrics(page: Page) {
    return page.evaluate(() => {
      const doc = document.documentElement;
      const panes = Array.from(document.querySelectorAll('.pane')).map(p => p.getBoundingClientRect());
      const area = panes.reduce((sum, r) => sum + r.width * r.height, 0);
      return { scroll: doc.scrollHeight > innerHeight || doc.scrollWidth > innerWidth,
        paneCoverage: Math.round((area / (innerWidth * innerHeight)) * 100),
        visibleRows: document.querySelectorAll('.row').length, words: document.body.innerText.split(/\s+/).length };
    });
  }
}
