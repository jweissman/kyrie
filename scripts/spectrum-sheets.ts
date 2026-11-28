/// <reference lib="dom" />
// Contact sheets of the Spectrum (OR-2222), for looking at its every page as a player meets it (AGENTS.md: every
// change to the page is looked at, at 1280 and 390): at a desk's size by the keys, the dress chosen in Options and a
// life made step by step; at a phone's (three device pixels to one, as a phone has them) by touch, the dress asked by
// the address and a life set out at once; each from the title through the opening to the stair under the fallen
// stones, and the character's page. One PNG a page a size, a captioned sheet of each size (SheetCompose), and a frame
// a second of the first minute at the phone's size (frames/), the title to the first scene.
//   bun scripts/spectrum-sheets.ts [--out dir]
// Needs a Playwright Chromium (KYRIE_CHROMIUM may name it) and, on this machine, LD_LIBRARY_PATH for NSS.
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { Browser, Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from '../test/support/mono-browser';
import { ZxWalk } from '../test/support/zx-walk';
import type { SheetShot } from './contact-sheet-camera';
import { SheetCompose } from './contact-sheet-compose';

interface Run { page: Page; size: string; out: string; shots: SheetShot[] }
class SpectrumSheets {
  static readonly sizes = ['1280x800', '390x844'];
  static async main(args: string[]): Promise<void> {
    const at = args.indexOf('--out'), out = resolve(at >= 0 && args[at + 1] ? args[at + 1]! : 'spectrum-sheets');
    await rm(out, { recursive: true, force: true });
    await mkdir(join(out, 'frames'), { recursive: true });
    const site = await mkdtemp(join(tmpdir(), 'kyrie-spectrum-sheets-'));
    await SiteBuild.site(site, {});
    // The page is opened from files: Chromium is let read them as one origin, so the canvas may read the paintings.
    const browser = await MonoBrowser.launch(['--allow-file-access-from-files']), shots: SheetShot[] = [];
    try {
      for (const size of SpectrumSheets.sizes) { await SpectrumSheets.walk(browser, { site, size, out, shots }); }
      await SheetCompose.write(browser, out, { sizes: SpectrumSheets.sizes, shots, misses: [],
        meta: `The Spectrum, ${new Date().toISOString().slice(0, 16)}: the title to the barrow's stair` });
    } finally { await browser.close(); await rm(site, { recursive: true, force: true }); }
    console.log(`${shots.length} pictures in ${out}`);
  }
  static async walk(browser: Browser, at: { site: string; size: string; out: string; shots: SheetShot[] }) {
    const [width, height] = at.size.split('x').map(Number) as [number, number], phone = width < 600;
    await mkdir(join(at.out, at.size), { recursive: true });
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: phone ? 3 : 1,
      hasTouch: phone });
    const query = phone ? '?render=spectrum&opening' : '?opening';
    await page.goto(`file://${join(at.site, 'mono.html')}${query}`);
    await page.evaluate(() => { try { localStorage.clear(); } catch { /* file:// may refuse storage */ } });
    await page.reload();
    const run: Run = { page, size: at.size, out: at.out, shots: at.shots }, walk = new ZxWalk(page, phone);
    const frames = phone ? SpectrumSheets.frames(page, at.out) : undefined;
    if (phone) { await SpectrumSheets.asked(run, walk); } else { await SpectrumSheets.chosen(run, walk); }
    await walk.opening(async i => { await SpectrumSheets.shot(run, `opening-${i}`, 'the opening'); });
    await walk.toTheStair(async (i, template) => { await SpectrumSheets.shot(run, `walk-${i}`, template); });
    if (frames) { frames.state.going = false; await frames.done; }
    await SpectrumSheets.book(run, walk);
    await page.close();
  }
  // At a desk: the dress chosen in Options, then a life made step by step, each held choice read and then taken.
  private static async chosen(run: Run, walk: ZxWalk) {
    const page = run.page;
    await page.waitForSelector('[data-action="options"]', { timeout: 120000 });
    await page.click('[data-action="options"]');
    await page.click('[data-action="option"][data-key="render"]');
    await page.waitForSelector('.zx [data-row="option:render:painted"]');
    await SpectrumSheets.shot(run, 'options', 'Options, the Spectrum chosen');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.zx [data-row="begin"]');
    await SpectrumSheets.shot(run, 'title', 'the title');
    await walk.take(1);
    await page.waitForSelector('.zx [data-row="build"]');
    await SpectrumSheets.shot(run, 'begin', 'how a new game begins');
    await walk.take(1);
    for (let i = 0; i < 12; i++) {
      await page.waitForSelector('.zx-row', { timeout: 120000 });
      const go = page.locator('.zx-row[data-row="set-out"]');
      if (await go.count()) { await SpectrumSheets.shot(run, 'set-out', 'the life made'); await go.click(); return; }
      await SpectrumSheets.shot(run, `make-${i}`, (await page.locator('.zx-title').textContent()) ?? '');
      const held = await page.locator('.zx-row[data-n="1"][data-press="hold"]').count();
      await walk.take(1);
      if (held) { await SpectrumSheets.shot(run, `make-${i}-read`, 'a held choice read, armed'); await walk.take(1); }
      await page.waitForTimeout(700);
    }
  }
  // On a phone: the dress asked by the address, and a life set out at once.
  private static async asked(run: Run, walk: ZxWalk) {
    await run.page.waitForSelector('.zx [data-row="begin"]', { timeout: 120000 });
    await SpectrumSheets.shot(run, 'title', 'the title');
    await walk.take(1);
    await run.page.waitForSelector('.zx [data-row="set-out-now"]');
    await SpectrumSheets.shot(run, 'begin', 'how a new game begins');
    await walk.take(2);
  }
  // The character's page: the question's pages turned to Yourself, and the character opened.
  private static async book(run: Run, walk: ZxWalk) {
    for (let i = 0; i < 6 && !await run.page.locator('.zx[data-template="book"]').count(); i++) {
      const rows = await walk.rows();
      const row = rows.find(r => /^Your character$/.test(r.text)) ?? rows.find(r => /^Yourself/.test(r.text))
        ?? rows.find(r => /Something else/.test(r.text));
      if (!row) { break; }
      await walk.take(row.n);
      await run.page.waitForTimeout(900);
    }
    await SpectrumSheets.shot(run, 'book', 'your character');
  }
  static async shot(run: Run, name: string, caption: string) {
    await run.page.waitForTimeout(500);
    const n = run.shots.filter(s => s.size === run.size).length;
    const file = `${run.size}/${String(n).padStart(2, '0')}-${name}.png`;
    await run.page.screenshot({ path: join(run.out, file) });
    run.shots.push({ size: run.size, n, name, file, caption, walk: 'spectrum' });
  }
  // A frame a second for the first minute, until stopped.
  static frames(page: Page, out: string): { state: { going: boolean }; done: Promise<void> } {
    const state = { going: true };
    return { state, done: SpectrumSheets.record(page, out, state) };
  }
  private static async record(page: Page, out: string, state: { going: boolean }) {
    for (let i = 0; state.going && i < 60; i++) {
      await page.screenshot({ path: join(out, 'frames', `${String(i).padStart(2, '0')}.png`) }).catch(() => undefined);
      await page.waitForTimeout(1000);
    }
  }
}
await SpectrumSheets.main(process.argv.slice(2));
