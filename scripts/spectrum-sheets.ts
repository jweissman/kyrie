/// <reference lib="dom" />
// Contact sheets of the Spectrum (OR-2222), for looking at its every page as a player meets it (AGENTS.md: every
// change to the page is looked at, at 1280 and 390): its first hour as the census walks it (test/support/zx-hour: the
// title and Options, a life made step by step, the opening, the first scene, a talk, a trade with a ware bought and a
// thing sold, the character's page, the barrow's stair and its first fight), at a desk's size by the keys and at a
// phone's by touch (three device pixels to one, as a phone has them). One PNG a page a size, a captioned sheet of each
// size (SheetCompose); and two frame sequences at each size, two frames a second, of the trade (from Trade to Back)
// and of the fight (from its first round to its end): frames/<size>/trade-NN.png and fight-NN.png.
// --fight: the first fight alone, from the first scene straight to the barrow (no town), for the fight's frames.
// --site: a site built already (another tree's, for the sheets before), else this tree's.
// --board: and after the store, the tally-board's house, its keeper asked for work and about the Company.
// --sizes: the sizes to walk, comma-separated (1280x800,1024x768,820x1180,390x844 for the foe card's four: OR-3301).
//   bun scripts/spectrum-sheets.ts [--out dir] [--fight] [--site dir] [--sizes WxH,...]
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

interface Run { page: Page; size: string; out: string; shots: SheetShot[] }
class SpectrumSheets {
  static readonly sizes = ['1280x800', '390x844'];
  static async main(args: string[]): Promise<void> {
    const at = args.indexOf('--out'), out = resolve(at >= 0 && args[at + 1] ? args[at + 1]! : 'spectrum-sheets');
    await rm(out, { recursive: true, force: true });
    const given = args.indexOf('--site'), built = given >= 0 ? args[given + 1] : undefined;
    const site = built ? resolve(built) : await mkdtemp(join(tmpdir(), 'kyrie-spectrum-sheets-'));
    if (!built) { await SiteBuild.site(site, {}); }
    // The page is opened from files: Chromium is let read them as one origin, so the canvas may read the paintings.
    const browser = await MonoBrowser.launch(['--allow-file-access-from-files']), shots: SheetShot[] = [];
    const listed = args.indexOf('--sizes'), sizes = listed >= 0 && args[listed + 1] ? args[listed + 1]!.split(',')
      : SpectrumSheets.sizes;
    try {
      for (const size of sizes) {
        await SpectrumSheets.walk(browser, { site, size, out, shots, town: !args.includes('--fight'),
          board: args.includes('--board') });
      }
      await SheetCompose.write(browser, out, { sizes, shots, misses: [],
        meta: `The Spectrum, ${new Date().toISOString().slice(0, 16)}: its first hour, the title to the barrow's first fight` });
    } finally { await browser.close(); if (!built) { await rm(site, { recursive: true, force: true }); } }
    console.log(`${shots.length} pictures in ${out}`);
  }
  static async walk(browser: Browser,
    at: { site: string; size: string; out: string; shots: SheetShot[]; town: boolean; board?: boolean }) {
    const [width, height] = at.size.split('x').map(Number) as [number, number], phone = width < 600;
    await mkdir(join(at.out, at.size), { recursive: true });
    await mkdir(join(at.out, 'frames', at.size), { recursive: true });
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: phone ? 3 : 1,
      hasTouch: phone });
    await page.goto(`file://${join(at.site, 'mono.html')}?render=spectrum&opening`);
    await page.evaluate(() => { try { localStorage.clear(); } catch { /* file:// may refuse storage */ } });
    await page.reload();
    const run: Run = { page, size: at.size, out: at.out, shots: at.shots };
    const frames = { trade: undefined as { going: boolean; done: Promise<void> } | undefined,
      fight: undefined as { going: boolean; done: Promise<void> } | undefined };
    const hour = new ZxHour(page, phone, async where => {
      await SpectrumSheets.shot(run, where);
      if (where === 'the trade') { frames.trade = SpectrumSheets.record(page, join(at.out, 'frames', at.size), 'trade'); }
      if (where === 'a thing sold' && frames.trade) { frames.trade.going = false; await frames.trade.done; }
      if (where === 'the fight, 1') { frames.fight = SpectrumSheets.record(page, join(at.out, 'frames', at.size), 'fight'); }
    });
    await hour.begin();
    await hour.opening();
    if (at.town) { await hour.town(); }
    if (at.board) { await hour.board(); }
    await hour.fight();
    if (frames.fight) { frames.fight.going = false; await frames.fight.done; }
    const left = hour.pages.filter(p => p.fallback || p.blank || !p.diamond || p.overflow.length);
    console.log(`${at.size}: ${hour.pages.length} pages, ${left.length} fallen back, blank, without the diamond or overflowing`
      + `${left.length ? `: ${left.map(p => p.at).join('; ')}` : ''}`);
    await page.close();
  }
  static async shot(run: Run, caption: string) {
    const n = run.shots.filter(s => s.size === run.size).length, name = caption.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    const file = `${run.size}/${String(n).padStart(2, '0')}-${name}.png`;
    await run.page.screenshot({ path: join(run.out, file) });
    run.shots.push({ size: run.size, n, name, file, caption, walk: 'spectrum' });
  }
  // Two frames a second, until stopped (at most a minute).
  static record(page: Page, dir: string, name: string): { going: boolean; done: Promise<void> } {
    const state = { going: true, done: Promise.resolve() };
    state.done = (async () => {
      for (let i = 0; state.going && i < 120; i++) {
        await page.screenshot({ path: join(dir, `${name}-${String(i).padStart(2, '0')}.png`) }).catch(() => undefined);
        await page.waitForTimeout(500);
      }
    })();
    return state;
  }
}
await SpectrumSheets.main(process.argv.slice(2));
