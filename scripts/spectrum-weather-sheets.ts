/// <reference lib="dom" />
// Contact sheets of the Spectrum's weather and night (the owner, 29 November, night: "make a storm come in or night
// overwhelm you"; AGENTS.md: every change to the page is looked at, at 1280 and 390): the first scene of the
// reference country (s0), come to by the first hour's walk (test/support/zx-hour), drawn under every weather and light
// the engine hints (held by kyrieMono.spectrumSky, a capture's: a clear day, rain, a storm, fog, snow, dusk, night, a
// storm by night), a talk by night (the likeness only dimmed), and the storm still under reduced motion; then two
// frame sequences, two frames a second, its time run faster: rain coming in (a minute and a half in about seven
// seconds) and night falling (twenty seconds in about seven). How long each drawing of the air took is printed.
// --site: a site built already (another tree's, for the sheets before), else this tree's.
//   bun scripts/spectrum-weather-sheets.ts [--out dir] [--site dir]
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
class WeatherSheets {
  static readonly sizes = ['1280x800', '390x844'];
  static at(a: Partial<Atmosphere>): Atmosphere {
    const out: Atmosphere = { weather: 'clear', wind: false, light: 'day', sky: 'open', words: [], ...a };
    out.words = [...out.weather !== 'clear' ? [out.weather] : [], ...out.light !== 'day' ? [out.light] : []];
    return out;
  }
  static readonly skies: [string, Atmosphere][] = [['a clear day', WeatherSheets.at({})],
    ['rain', WeatherSheets.at({ weather: 'rain' })], ['a storm', WeatherSheets.at({ weather: 'storm', wind: true })],
    ['fog', WeatherSheets.at({ weather: 'fog' })], ['snow', WeatherSheets.at({ weather: 'snow' })],
    ['dusk', WeatherSheets.at({ light: 'dusk' })], ['night', WeatherSheets.at({ light: 'night' })],
    ['a storm by night', WeatherSheets.at({ weather: 'storm', wind: true, light: 'night' })]];
  static async main(args: string[]): Promise<void> {
    const at = args.indexOf('--out'), only = args.indexOf('--size'), out = resolve(at >= 0 && args[at + 1] ? args[at + 1]! : 'spectrum-weather-sheets');
    await rm(out, { recursive: true, force: true });
    const given = args.indexOf('--site'), built = given >= 0 ? args[given + 1] : undefined;
    const site = built ? resolve(built) : await mkdtemp(join(tmpdir(), 'kyrie-spectrum-weather-'));
    if (!built) { await SiteBuild.site(site, {}); }
    const browser = await MonoBrowser.launch(['--allow-file-access-from-files']), shots: SheetShot[] = [];
    try {
      const sizes = only >= 0 ? [args[only + 1]!] : WeatherSheets.sizes;
      for (const size of sizes) { await WeatherSheets.walk(browser, { site, size, out, shots }); }
      await SheetCompose.write(browser, out, { sizes, shots, misses: [],
        meta: `The Spectrum's weather and night, ${new Date().toISOString().slice(0, 16)}: the first scene under every sky` });
    } finally { await browser.close(); if (!built) { await rm(site, { recursive: true, force: true }); } }
    console.log(`${shots.length} pictures in ${out}`);
  }
  static async walk(browser: Browser, at: { site: string; size: string; out: string; shots: SheetShot[] }) {
    const [width, height] = at.size.split('x').map(Number) as [number, number], phone = width < 600;
    await mkdir(join(at.out, at.size), { recursive: true });
    await mkdir(join(at.out, 'frames', at.size), { recursive: true });
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: phone ? 3 : 1,
      hasTouch: phone });
    await page.goto(`file://${join(at.site, 'mono.html')}?render=spectrum&opening`);
    await page.evaluate(() => { try { localStorage.clear(); } catch { /* file:// may refuse storage */ } });
    await page.reload();
    const run: Run = { page, size: at.size, out: at.out, shots: at.shots }, hour = new ZxHour(page, phone);
    await hour.begin();
    await hour.opening();
    await hour.look('the first scene');
    for (const [caption, sky] of WeatherSheets.skies) {
      // Come to at once (its time run a thousandfold), as it stands once it has come in.
      await WeatherSheets.sky(page, sky, 1000);
      await page.waitForTimeout(700);
      await WeatherSheets.shot(run, caption);
    }
    await WeatherSheets.still(run);
    await WeatherSheets.sequence(run, 'rain-coming-in', { from: WeatherSheets.at({}),
      to: WeatherSheets.at({ weather: 'storm', wind: true }), lapse: 14 });
    await WeatherSheets.sequence(run, 'night-falling', { from: WeatherSheets.at({}), to: WeatherSheets.at({ light: 'night' }),
      lapse: 3 });
    // A talk by night: the store's keeper (its likeness only dimmed, the weather not drawn on a face).
    if (!await hour.find(/store$/)) {
      await hour.find(/^To the (landing|market|green|square|quay)/);
      await hour.find(/store$/);
    }
    if (await hour.find(/^Talk to/)) {
      await WeatherSheets.sky(page, WeatherSheets.at({ light: 'night' }), 1000);
      await page.waitForTimeout(700);
      await WeatherSheets.shot(run, 'a talk by night');
    }
    type Mono = { kyrieMono: { spectrum(): { air: { timings: number[] } } } };
    const air = await page.evaluate(() => (window as unknown as Mono).kyrieMono.spectrum().air.timings);
    const sorted = [...air].sort((a, b) => a - b), q = WeatherSheets.quantile.bind(undefined, sorted);
    console.log(`${at.size}: the air drawn ${air.length} times, median ${q(0.5).toFixed(2)} ms, p95 ${q(0.95).toFixed(2)} ms,`
      + ` most ${q(1).toFixed(2)} ms`);
    await page.close();
  }
  static quantile(sorted: number[], p: number): number { return sorted[Math.floor(p * (sorted.length - 1))] ?? 0; }
  static async sky(page: Page, sky: Atmosphere | null, lapse: number) {
    await page.evaluate(([s, l]) => (window as unknown as { kyrieMono: { spectrumSky(a: unknown, l: number): void } })
      .kyrieMono.spectrumSky(s, l), [sky, lapse] as const);
  }
  // The storm under reduced motion: the weather a still texture, said in the console's line.
  static async still(run: Run) {
    await run.page.emulateMedia({ reducedMotion: 'reduce' });
    await WeatherSheets.sky(run.page, null, 1);
    await WeatherSheets.sky(run.page, WeatherSheets.at({ weather: 'storm', wind: true, light: 'dusk' }), 1);
    await run.page.waitForTimeout(700);
    await WeatherSheets.shot(run, 'a storm at dusk, reduced motion');
    await run.page.emulateMedia({ reducedMotion: 'no-preference' });
  }
  // From one sky to another, two frames a second for about seven seconds, its time run faster by lapse.
  static async sequence(run: Run, name: string, at: { from: Atmosphere; to: Atmosphere; lapse: number }) {
    // A new sky kind would jump: the place's own sky (open) held, the shown air first let settle at the start.
    await WeatherSheets.sky(run.page, at.from, 1000);
    await run.page.waitForTimeout(300);
    await WeatherSheets.sky(run.page, at.to, at.lapse);
    const dir = join(run.out, 'frames', run.size);
    for (let i = 0; i < 14; i++) {
      await run.page.screenshot({ path: join(dir, `${name}-${String(i).padStart(2, '0')}.png`) });
      await run.page.waitForTimeout(500);
    }
    await WeatherSheets.shot(run, `${name.replace(/-/g, ' ')}, its end`);
    await WeatherSheets.sky(run.page, null, 1);
  }
  static async shot(run: Run, caption: string) {
    const n = run.shots.filter(s => s.size === run.size).length, name = caption.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    const file = `${run.size}/${String(n).padStart(2, '0')}-${name}.png`;
    await run.page.screenshot({ path: join(run.out, file) });
    run.shots.push({ size: run.size, n, name, file, caption, walk: 'spectrum-weather' });
  }
}
await WeatherSheets.main(process.argv.slice(2));
