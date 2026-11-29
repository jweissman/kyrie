/// <reference lib="dom" />
// Frame sequences of the Spectrum's cuts and sweeps (OR-3058; the owner, 29 November: "slow color sweeps, dramatic
// cuts/fades with light and day"), at 1280 and 390, ten frames a second, for looking at: the reference country's
// first scene (s0) under held atmospheres (kyrieMono.spectrumSky, a capture's): dawn (night to day), dusk (day to
// dusk), night falling (day to night), a door (out under a roof), going under the ground, and coming up into daylight;
// each in its own folder, frames/<size>/<name>-NN.png. --motion names Options' Motion (swept, cut, none).
//   bun scripts/spectrum-motion-frames.ts [--out dir] [--motion swept]
// Needs a Playwright Chromium (KYRIE_CHROMIUM may name it) and, on this machine, LD_LIBRARY_PATH for NSS.
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { Browser, Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from '../test/support/mono-browser';
import { ZxHour } from '../test/support/zx-hour';
import type { Atmosphere } from '../src/presentation/atmosphere';

class MotionFrames {
  static readonly sizes = ['1280x800', '390x844'];
  static at(a: Partial<Atmosphere>): Atmosphere {
    const out: Atmosphere = { weather: 'clear', wind: false, light: 'day', sky: 'open', words: [], ...a };
    out.words = out.light !== 'day' ? [out.light] : [];
    return out;
  }
  // Each sequence: its name, the sky it begins from, the one it goes to, and how many frames (a tenth of a second
  // each).
  static readonly runs: [string, Partial<Atmosphere>, Partial<Atmosphere>, number][] = [
    ['dawn', { light: 'night' }, {}, 48], ['dusk', {}, { light: 'dusk' }, 48], ['night', {}, { light: 'night' }, 48],
    ['door', { sky: 'roofed' }, {}, 12], ['under', {}, { sky: 'under', light: 'dusk' }, 18],
    ['up', { sky: 'under', light: 'dusk' }, {}, 30]];
  static option(args: string[], name: string): string | undefined {
    const at = args.indexOf(`--${name}`);
    return at >= 0 ? args[at + 1] : undefined;
  }
  static async main(args: string[]): Promise<void> {
    const out = resolve(MotionFrames.option(args, 'out') ?? 'spectrum-motion-frames');
    const motion = MotionFrames.option(args, 'motion') ?? 'swept';
    await rm(out, { recursive: true, force: true });
    const site = await mkdtemp(join(tmpdir(), 'kyrie-spectrum-motion-'));
    await SiteBuild.site(site, {});
    const browser = await MonoBrowser.launch(['--allow-file-access-from-files']);
    try {
      for (const size of MotionFrames.sizes) { await MotionFrames.walk(browser, { site, size, out, motion }); }
    } finally { await browser.close(); await rm(site, { recursive: true, force: true }); }
    console.log(`frames in ${out}`);
  }
  static async walk(browser: Browser, at: { site: string; size: string; out: string; motion: string }) {
    const [width, height] = at.size.split('x').map(Number) as [number, number], phone = width < 600;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: phone ? 3 : 1,
      hasTouch: phone });
    await page.goto(`file://${join(at.site, 'mono.html')}?render=spectrum&opening&motion=${at.motion}`);
    await page.evaluate(() => { try { localStorage.clear(); } catch { /* file:// may refuse storage */ } });
    await page.reload();
    const hour = new ZxHour(page, phone);
    await hour.begin();
    await hour.opening();
    await hour.look('the first scene');
    for (const [name, from, to, n] of MotionFrames.runs) {
      const dir = join(at.out, at.size, name);
      await mkdir(dir, { recursive: true });
      await MotionFrames.sky(page, MotionFrames.at(from));
      await page.waitForTimeout(MotionFrames.settle);
      await MotionFrames.sky(page, MotionFrames.at(to));
      for (let i = 0; i < n; i++) {
        await page.screenshot({ path: join(dir, `${name}-${String(i).padStart(2, '0')}.png`) });
        await page.waitForTimeout(100);
      }
    }
    await MotionFrames.sky(page, null);
    await page.close();
  }
  // Long enough for the sky it begins from to have been drawn and its own change played out.
  static readonly settle = 5000;
  static async sky(page: Page, sky: Atmosphere | null) {
    await page.evaluate(([s]) => (window as unknown as { kyrieMono: { spectrumSky(a: unknown, l: number): void } })
      .kyrieMono.spectrumSky(s, 1000), [sky] as const);
  }
}
await MotionFrames.main(process.argv.slice(2));
