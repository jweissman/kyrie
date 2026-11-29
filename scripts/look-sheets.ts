/// <reference lib="dom" />
// Contact sheets of looking about (OR-2820; AGENTS.md: every change to the page is looked at, at 1280 and 390): the
// first town's dealer's house at a glance (its telling held past three sentences), the page after the four with Look
// about on it, and the house looked about (its telling whole), each painted and in the Spectrum. One PNG a page a size
// a dress, and a captioned sheet of each size (SheetCompose).
//   bun scripts/look-sheets.ts [--out dir] [--site built-site]
// Needs a Playwright Chromium (KYRIE_CHROMIUM may name it) and, on this machine, LD_LIBRARY_PATH for NSS.
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { Browser, Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from '../test/support/mono-browser';
import type { SheetShot } from './contact-sheet-camera';
import { SheetCompose } from './contact-sheet-compose';

interface Walked { site: string; size: string; dress: string; out: string; shots: SheetShot[] }
interface Row { label: string; command?: string; id: string; children?: Row[] }
class LookSheets {
  static readonly sizes = ['1280x800', '390x844'];
  static readonly dresses = ['painted', 'spectrum'];
  static async main(args: string[]): Promise<void> {
    const out = resolve(LookSheets.flag(args, '--out') ?? 'look-sheets'), given = LookSheets.flag(args, '--site');
    await rm(out, { recursive: true, force: true });
    const site = given ? resolve(given) : await mkdtemp(join(tmpdir(), 'kyrie-look-sheets-'));
    if (!given) { await SiteBuild.site(site, {}); }
    const browser = await MonoBrowser.launch(['--allow-file-access-from-files']), shots: SheetShot[] = [];
    try {
      for (const size of LookSheets.sizes) {
        for (const dress of LookSheets.dresses) { await LookSheets.walk(browser, { site, size, dress, out, shots }); }
      }
      await SheetCompose.write(browser, out, { sizes: LookSheets.sizes, shots, misses: [],
        meta: `Looking about, ${new Date().toISOString().slice(0, 16)}: Finnan's house at a glance, its page after the `
          + 'four, and looked about' });
    } finally { await browser.close(); if (!given) { await rm(site, { recursive: true, force: true }); } }
    console.log(`${shots.length} pictures in ${out}`);
  }
  static flag(args: string[], name: string): string | undefined {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
  }
  static async shoot(page: Page, at: Walked, name: string, caption: string) {
    await page.waitForTimeout(1500);
    const file = join(at.out, at.size, `${at.dress}-${name}.png`);
    await page.screenshot({ path: file });
    at.shots.push({ size: at.size, n: at.shots.filter(x => x.size === at.size).length + 1, name: `${at.dress}-${name}`,
      file, caption: `${caption} (${at.dress})`, walk: 'look' });
  }
  static async walk(browser: Browser, at: Walked) {
    const [width, height] = at.size.split('x').map(Number) as [number, number], phone = width < 600;
    await mkdir(join(at.out, at.size), { recursive: true });
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: phone ? 3 : 1,
      hasTouch: phone });
    await page.goto(`file://${join(at.site, 'mono.html')}?render=${at.dress}&opening&world=s0`);
    await page.waitForFunction(() => 'kyrieMono' in window, null, { timeout: 120000 });
    await LookSheets.making(page, at.dress);
    await page.evaluate(`window.kyrieMono.begin(${JSON.stringify({ campaign: 'world', seed: 's0',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', pronouns: 'she' }], opening: 'none' })})`);
    await page.waitForFunction('window.kyrieMono.inspect().mode === "explore"', null, { timeout: 180000 });
    await LookSheets.act(page, /^To Finnan's house/);
    await LookSheets.shoot(page, at, 'glance', 'Finnan\'s house at a glance, three sentences');
    await LookSheets.press(page, /^Something else…/);
    await LookSheets.shoot(page, at, 'after-four', 'The page after the four: Look about among it');
    // A press on a phone reads a row with more to it, and a second takes it: Look about has nothing more.
    if (!await LookSheets.press(page, /^Look about/)) { console.log('no Look about to press'); }
    await page.waitForFunction('!window.kyrieMono.inspect().pending', null, { timeout: 60000 });
    await LookSheets.shoot(page, at, 'looked', 'Looked about: the house told whole');
    await page.close();
  }
  // Into making a life: the title's New Game, as a player begins one.
  static async making(page: Page, dress: string) {
    if (dress === 'spectrum') {
      await page.waitForTimeout(1500);
      await page.keyboard.press('Space');
      await page.waitForSelector('.zx [data-row="begin"]', { timeout: 120000 });
      await page.locator('.zx [data-row="begin"]').first().click();
    } else {
      await page.getByText('New Game', { exact: false }).first().click({ timeout: 120000 });
    }
    await page.waitForFunction(() => /how do you present/i.test(document.body.innerText), null, { timeout: 180000 });
  }
  // A row of the page by its words, pressed as a player would (the element's own click), once.
  static async press(page: Page, re: RegExp): Promise<boolean> {
    const pressed = await page.evaluate(([source, flags]) => {
      const words = new RegExp(source, flags);
      const el = [...document.querySelectorAll<HTMLElement>('.zx-row, [data-act], [data-control], button, a')]
        .find(e => words.test((e.innerText || '').trim()));
      el?.click();
      return !!el;
    }, [re.source, re.flags] as const);
    await page.waitForTimeout(1200);
    return pressed;
  }
  static rows(rows: Row[]): Row[] {
    return rows.flatMap(r => [r, ...LookSheets.rows(Array.isArray(r.children) ? r.children : [])]);
  }
  // A row by its words, done by its command.
  static async act(page: Page, words: RegExp) {
    const got: unknown = await page.evaluate('window.kyrieMono.inspect().choices');
    const all = LookSheets.rows(Array.isArray(got) ? got as Row[] : []);
    const row = all.find(c => words.test(c.label) && (c.command || c.id.startsWith('view:')));
    if (!row) { console.log(`no row ${words} among ${all.map(c => c.label).slice(0, 40).join(' | ')}`); return; }
    await page.evaluate(`window.kyrieMono.act(${JSON.stringify(row.command ?? row.id)}, ${JSON.stringify(row.label)})`);
    await page.waitForFunction('!window.kyrieMono.inspect().pending', null, { timeout: 60000 });
  }
}
await LookSheets.main(process.argv.slice(2));
