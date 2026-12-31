/// <reference lib="dom" />
// Contact sheets of the Spectrum's paintings under the moment (the owner, 1 December: the paintings "just rendered in
// black and white, with all coloring coming from environment or effects"; AGENTS.md: every change to the page is
// looked at, at 1280 and 390): the reference country's (s0) first scene, a town by day, in rain, in a storm by night
// and at dusk (held by kyrieMono.spectrumSky, a capture's), the store's keeper at dusk, the barrow's stair under the
// ground with a light lit, and the first fight; in Options' Colour by the world (the default), or in every mode
// (--modes all). Each page's lines are measured against what is drawn behind them (SheetContrast), and the lines below
// AA counted by size.
// --site: a site built already (another tree's, for the sheet before), else this tree's.
//   bun scripts/spectrum-painting-sheets.ts [--out dir] [--size 1280x800] [--site dir] [--modes all]
// Needs a Playwright Chromium (KYRIE_CHROMIUM may name it) and, on this machine, LD_LIBRARY_PATH for NSS.
import '../src/boot/preload';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { Browser, Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from '../test/support/mono-browser';
import { ZxHour } from '../test/support/zx-hour';
import type { SheetShot } from './contact-sheet-camera';
import { SheetCompose } from './contact-sheet-compose';
import { SheetContrast } from './contact-sheet-contrast';
import type { Atmosphere } from '../src/presentation/atmosphere';

interface Run { page: Page; size: string; out: string; shots: SheetShot[]; modes: readonly string[] }
class PaintingSheets {
  static readonly sizes = ['1280x800', '390x844'];
  static readonly colours = ['world', 'light', 'land', 'plain'] as const;
  static at(a: Partial<Atmosphere>): Atmosphere {
    const out: Atmosphere = { weather: 'clear', wind: false, light: 'day', sky: 'open', words: [], ...a };
    out.words = [...out.weather !== 'clear' ? [out.weather] : [], ...out.light !== 'day' ? [out.light] : []];
    return out;
  }
  static async main(args: string[]): Promise<void> {
    const at = args.indexOf('--out'), only = args.indexOf('--size'), given = args.indexOf('--site');
    const out = resolve(at >= 0 && args[at + 1] ? args[at + 1]! : 'spectrum-painting-sheets');
    const modes = args.includes('all') ? PaintingSheets.colours : ['world'];
    await rm(out, { recursive: true, force: true });
    const built = given >= 0 ? args[given + 1] : undefined;
    const site = built ? resolve(built) : await mkdtemp(join(tmpdir(), 'kyrie-spectrum-paintings-'));
    if (!built) { await SiteBuild.site(site, {}); }
    // The page is opened from files: Chromium is let read them as one origin, so the canvas may read the paintings.
    const browser = await MonoBrowser.launch(['--allow-file-access-from-files']), shots: SheetShot[] = [];
    const sizes = only >= 0 ? [args[only + 1]!] : PaintingSheets.sizes;
    try {
      for (const size of sizes) {
        await PaintingSheets.walk(browser, { site, size, out, shots, modes });
        // The first fight in a life of its own, as the census walks to it (ZxHour.fight): a life is drawn afresh each
        // time (its town, its barrow), so walked again, at most thrice, until a fight is met.
        for (let tries = 0; tries < 3; tries++) {
          if (await PaintingSheets.fought(browser, { site, size, out, shots, modes })) { break; }
          console.log(`${size}: the first fight not reached, walked again`);
        }
      }
      await SheetCompose.write(browser, out, { sizes, shots, misses: [],
        meta: `The Spectrum's paintings, ${new Date().toISOString().slice(0, 16)}: a town by day, rain, a dungeon by a`
          + ' light, a fight' });
    } finally { await browser.close(); if (!built) { await rm(site, { recursive: true, force: true }); } }
    for (const size of sizes) {
      const of = shots.filter(s => s.size === size), failing = of.reduce((n, s) => n + (s.contrast?.failing ?? 0), 0);
      console.log(`${size}: ${of.length} pictures, ${failing} lines below AA`);
    }
    console.log(`${shots.length} pictures in ${out}`);
  }
  static async walk(browser: Browser, at: { site: string; size: string; out: string; shots: SheetShot[];
    modes: readonly string[] }) {
    const [width, height] = at.size.split('x').map(Number) as [number, number], phone = width < 600;
    await mkdir(join(at.out, at.size), { recursive: true });
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: phone ? 3 : 1,
      hasTouch: phone });
    await page.goto(`file://${join(at.site, 'mono.html')}?render=spectrum&opening`);
    await page.evaluate(() => { try { localStorage.clear(); } catch { /* file:// may refuse storage */ } });
    await page.reload();
    const run: Run = { page, size: at.size, out: at.out, shots: at.shots, modes: at.modes };
    const hour = new ZxHour(page, phone);
    await hour.begin();
    await hour.opening();
    await hour.look('the first scene');
    for (const [caption, sky] of [['a town by day', PaintingSheets.at({})],
      ['a town in rain', PaintingSheets.at({ weather: 'rain' })],
      ['a town in a storm by night', PaintingSheets.at({ weather: 'storm', wind: true, light: 'night' })],
      ['a town at dusk', PaintingSheets.at({ light: 'dusk' })]] as const) {
      await PaintingSheets.sky(page, sky);
      await PaintingSheets.modes(run, caption);
    }
    await PaintingSheets.sky(page, null);
    if (!await hour.find(/store$/)) {
      await hour.find(/^To the (landing|market|green|square|quay)/);
      await hour.find(/store$/);
    }
    if (await hour.find(/^Talk to/)) {
      await PaintingSheets.sky(page, PaintingSheets.at({ light: 'dusk' }));
      await PaintingSheets.modes(run, 'the keeper at dusk');
      await PaintingSheets.sky(page, null);
      await hour.leaves();
    }
    await hour.walk.toTheStair();
    // A light lit, so that the painting under the ground is drawn at all (pitch dark draws none).
    await hour.take(/light a (torch|candle|lamp|lantern)/i);
    await PaintingSheets.modes(run, 'the barrow\'s stair by a light');
    type Mono = { kyrieMono: { spectrum(): { timings: { filter: number }[] } } };
    const filter = (await page.evaluate(() => (window as unknown as Mono).kyrieMono.spectrum().timings))
      .map(t => t.filter).sort((a, b) => a - b);
    console.log(`${at.size}: ${filter.length} paintings filtered, median ${(filter[filter.length >> 1] ?? 0).toFixed(2)} ms,`
      + ` most ${(filter.at(-1) ?? 0).toFixed(2)} ms`);
    await page.close();
  }
  // A new life walked to the first fight by the census's way (ZxHour.fight), its first and third rounds pictured.
  static async fought(browser: Browser, at: { site: string; size: string; out: string; shots: SheetShot[];
    modes: readonly string[] }): Promise<boolean> {
    const [width, height] = at.size.split('x').map(Number) as [number, number], phone = width < 600;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: phone ? 3 : 1,
      hasTouch: phone });
    await page.goto(`file://${join(at.site, 'mono.html')}?render=spectrum&opening`);
    const run: Run = { page, size: at.size, out: at.out, shots: at.shots, modes: at.modes };
    const hour = new ZxHour(page, phone, async where => {
      if (where === 'the fight, 1' || where === 'the fight, 3') {
        await PaintingSheets.modes(run, where.replace(/, (\d)$/, ', round $1'));
      }
    });
    await hour.begin();
    await hour.opening();
    const rounds = await hour.fight().catch(() => 0);
    await page.close();
    return rounds > 0;
  }
  // The screen in each mode asked, its painting drawn afresh.
  static async modes(run: Run, caption: string) {
    for (const mode of run.modes) {
      await run.page.evaluate(m => (window as unknown as { kyrieMono: { spectrumColour(m: string): void } })
        .kyrieMono.spectrumColour(m), mode);
      await run.page.waitForTimeout(900);
      await PaintingSheets.shot(run, run.modes.length > 1 ? `${caption}, ${mode}` : caption);
    }
  }
  static async sky(page: Page, sky: Atmosphere | null) {
    await page.evaluate(([s]) => (window as unknown as { kyrieMono: { spectrumSky(a: unknown, l: number): void } })
      .kyrieMono.spectrumSky(s, 1000), [sky] as const);
    await page.waitForTimeout(500);
  }
  static async shot(run: Run, caption: string) {
    const n = run.shots.filter(s => s.size === run.size).length, name = caption.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    const file = `${run.size}/${String(n).padStart(2, '0')}-${name}.png`;
    await run.page.screenshot({ path: join(run.out, file) });
    const contrast = await SheetContrast.measure(run.page).catch(() => undefined);
    run.shots.push({ size: run.size, n, name, file, caption, walk: 'spectrum-paintings', ...contrast ? { contrast } : {} });
  }
}
await PaintingSheets.main(process.argv.slice(2));
