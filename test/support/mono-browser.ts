/// <reference lib="dom" />
import { chromium, webkit, type Page } from 'playwright-core';
import { join, resolve } from 'node:path';
import { MonoDriver } from './mono-driver';

// Opens the built Mono client in a real browser for tests and recorders. Requires `bun run web:build` and a
// Playwright Chromium (KYRIE_CHROMIUM may name the executable); or Playwright's WebKit where KYRIE_ENGINE=webkit
// (nightly's webkit lane, OR-9664): a rehearsal of Safari's engine for the iPad hang (OR-9660), never the iPad: its
// JavaScriptCore runs on Linux threads with Linux's stacks, and Chromium's switches are not its.
export class MonoBrowser {
  // A page opened from its file, let read the pictures beside it: without it the Spectrum's painter is refused their
  // pixels, and every contact sheet of its fight showed no foes (OR-12570).
  static readonly pictures = ['--allow-file-access-from-files'];
  // No error of the page's: a browser's own word that what it was told of a size had changed another, which is told in
  // the next frame. Both engines send it to the window, and Playwright tells of it in WebKit alone (2 January: the
  // gold's walk had been red there on it, and the same page silent in Chromium).
  static readonly resized = 'ResizeObserver loop completed with undelivered notifications.';
  static async launch(args: string[] = []) {
    if (process.env.KYRIE_ENGINE === 'webkit') { return webkit.launch(); }
    const path = process.env.KYRIE_CHROMIUM;
    return chromium.launch({ ...path ? { executablePath: path } : {}, args });
  }
  static async page(browser: Awaited<ReturnType<typeof MonoBrowser.launch>>, size: { width: number; height: number },
    options: { site?: string; pointer?: boolean; query: string; reduced?: boolean; deviceScaleFactor?: number }) {
    const page = await browser.newPage({ viewport: size, deviceScaleFactor: options.deviceScaleFactor,
      ...(options.pointer ? { hasTouch: true } : {}),
      ...(options.reduced ? { reducedMotion: 'reduce' as const } : {}) });
    const errors: string[] = [];
    page.on('pageerror', e => { if (e.message !== MonoBrowser.resized) { errors.push(e.message); } });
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
    await MonoBrowser.entered(page, ['explore'], 180000);
  }
  // Play entered (the modes asked: a scene, or a told opening), or the engine's failure as the page says it, at once: a
  // life whose setting out had failed ("Maximum call stack size exceeded", OR-9640) was waited on for two and three
  // minutes a spec, its words said nowhere. The mode as the page holds it (kyrieMono.inspect), then as it is drawn:
  // the painted page by its mode (data-mode), the Spectrum by its screen's template (Spectrum.template: the opening a
  // page, play another), as it draws no data-mode (way-out's Spectrum cases had waited 30 s on one, entered all along).
  static async entered(page: Page, modes: string[] = ['explore', 'prologue'], timeout = 120000): Promise<void> {
    type Mono = { kyrieMono?: { inspect(): { mode: string; error: string } } };
    await page.waitForFunction(m => {
      const s = (window as unknown as Mono).kyrieMono?.inspect();
      return !!s && (m.includes(s.mode) || !!s.error);
    }, modes, { timeout });
    const error = await page.evaluate(() => (window as unknown as Mono).kyrieMono!.inspect().error);
    if (error) { throw new Error(`play was not entered: the page says "${error}"`); }
    await page.waitForSelector(MonoBrowser.drawn(modes), { timeout: 30000 });
  }
  // What either client draws in these modes of play.
  static drawn(modes: string[]): string {
    const zx: Record<string, string> = { explore: '.zx:not([data-template="page"])', prologue: '.zx[data-template="page"]' };
    return modes.flatMap(m => [`[data-mode="${m}"]`, ...zx[m] ? [zx[m]] : []]).join(', ');
  }
  // The address with the painted page asked for, where it asks for no rendering: the Spectrum is the default (the
  // owner, 29 November), and these specs test the painted dress. And strict: a row whose label holds a sign, or says
  // nothing, throws, so that any walk that meets one fails (DR-218, OR-8547; RowWords.strict).
  static dressed(query: string): string {
    const asked = /[?&]render=/.test(query) ? query : query ? `${query}&render=painted` : '?render=painted';
    return /[?&]strict\b/.test(asked) ? asked : `${asked}&strict`;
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
