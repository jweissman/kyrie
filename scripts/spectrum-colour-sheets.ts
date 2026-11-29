/// <reference lib="dom" />
// Contact sheets of the Spectrum's colour experiments (OR-3051; the owner, 29 November: "I wonder if we could
// experiment with some color effects"; AGENTS.md: every change to the page is looked at, at 1280 and 390): each of
// Options' Colour modes (ZxColour: plain, by the light, by the land, the border) on the same screens, so that one is
// chosen by looking: the reference country's (s0) first scene by day, at dusk, by night and in rain (held by
// kyrieMono.spectrumSky, a capture's), the store's keeper at dusk, and under the ground at the barrow's stair and a
// step below it. One PNG a screen a mode, a captioned sheet of each size.
//   bun scripts/spectrum-colour-sheets.ts [--out dir] [--size 1280x800]
// Needs a Playwright Chromium (KYRIE_CHROMIUM may name it) and, on this machine, LD_LIBRARY_PATH for NSS.
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { Browser, Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from '../test/support/mono-browser';
import { ZxHour } from '../test/support/zx-hour';
import type { SheetShot } from './contact-sheet-camera';
import { SheetCompose } from './contact-sheet-compose';
import type { Atmosphere } from '../src/presentation/atmosphere';

interface Run { page: Page; size: string; out: string; shots: SheetShot[] }
class ColourSheets {
  static readonly sizes = ['1280x800', '390x844'];
  static readonly colours = ['world', 'plain', 'light', 'land', 'border'] as const;
  static at(a: Partial<Atmosphere>): Atmosphere {
    const out: Atmosphere = { weather: 'clear', wind: false, light: 'day', sky: 'open', words: [], ...a };
    out.words = [...out.weather !== 'clear' ? [out.weather] : [], ...out.light !== 'day' ? [out.light] : []];
    return out;
  }
  static async main(args: string[]): Promise<void> {
    const at = args.indexOf('--out'), only = args.indexOf('--size');
    const out = resolve(at >= 0 && args[at + 1] ? args[at + 1]! : 'spectrum-colour-sheets');
    await rm(out, { recursive: true, force: true });
    const site = await mkdtemp(join(tmpdir(), 'kyrie-spectrum-colour-'));
    await SiteBuild.site(site, {});
    const browser = await MonoBrowser.launch(['--allow-file-access-from-files']), shots: SheetShot[] = [];
    const sizes = only >= 0 ? [args[only + 1]!] : ColourSheets.sizes;
    try {
      for (const size of sizes) { await ColourSheets.walk(browser, { site, size, out, shots }); }
      await SheetCompose.write(browser, out, { sizes, shots, misses: [],
        meta: `The Spectrum's colour experiments, ${new Date().toISOString().slice(0, 16)}: each mode on the same screens` });
    } finally { await browser.close(); await rm(site, { recursive: true, force: true }); }
    console.log(`${shots.length} pictures in ${out}`);
  }
  static async walk(browser: Browser, at: { site: string; size: string; out: string; shots: SheetShot[] }) {
    const [width, height] = at.size.split('x').map(Number) as [number, number], phone = width < 600;
    await mkdir(join(at.out, at.size), { recursive: true });
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: phone ? 3 : 1,
      hasTouch: phone });
    await page.goto(`file://${join(at.site, 'mono.html')}?render=spectrum&opening`);
    await page.evaluate(() => { try { localStorage.clear(); } catch { /* file:// may refuse storage */ } });
    await page.reload();
    const run: Run = { page, size: at.size, out: at.out, shots: at.shots }, hour = new ZxHour(page, phone);
    await hour.begin();
    await hour.opening();
    await hour.look('the first scene');
    for (const [caption, sky] of [['by day', ColourSheets.at({})], ['at dusk', ColourSheets.at({ light: 'dusk' })],
      ['by night', ColourSheets.at({ light: 'night' })], ['in rain', ColourSheets.at({ weather: 'rain' })]] as const) {
      await ColourSheets.sky(page, sky);
      await ColourSheets.modes(run, `the first scene ${caption}`);
    }
    await ColourSheets.sky(page, null);
    if (!await hour.find(/store$/)) {
      await hour.find(/^To the (landing|market|green|square|quay)/);
      await hour.find(/store$/);
    }
    if (await hour.find(/^Talk to/)) {
      await ColourSheets.sky(page, ColourSheets.at({ light: 'dusk' }));
      await ColourSheets.modes(run, 'the keeper at dusk');
      await ColourSheets.sky(page, null);
      await hour.take(/^Take your leave|^Leave/);
    }
    await hour.walk.toTheStair();
    // A light lit, so that the painting under the ground is drawn at all (pitch dark draws none).
    await hour.take(/light a (torch|candle)/i);
    await ColourSheets.modes(run, 'the barrow\'s stair');
    const down = (await hour.rows()).find(r => /down|descend|go in|into the|deeper|below/i.test(r.text));
    if (down) {
      await hour.walk.take(down.n);
      await page.waitForTimeout(1500);
      await ColourSheets.modes(run, 'below the stair');
    }
    await page.close();
  }
  // The screen in each mode, its painting drawn afresh.
  static async modes(run: Run, caption: string) {
    for (const mode of ColourSheets.colours) {
      await run.page.evaluate(m => (window as unknown as { kyrieMono: { spectrumColour(m: string): void } })
        .kyrieMono.spectrumColour(m), mode);
      await run.page.waitForTimeout(900);
      await ColourSheets.shot(run, `${caption}, ${mode}`);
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
    run.shots.push({ size: run.size, n, name, file, caption, walk: 'spectrum-colour' });
  }
}
await ColourSheets.main(process.argv.slice(2));
