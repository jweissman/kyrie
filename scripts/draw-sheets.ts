/// <reference lib="dom" />
// Contact sheets of creation's draw (CardDraw, OR-6087; the owner, 1 December: "a clean picker"; AGENTS.md: every
// change to the page is looked at, at 1280 and 390): a mage dealt three of the Major Arcana face down, the three turned
// over, a necromancer's hand with its darker card, and a commoner's three black cards, each painted and in the
// Spectrum. Each page's lines measured against what is behind them (SheetContrast); one PNG a page a size a dress, and
// a captioned sheet of each size (SheetCompose).
//   bun scripts/draw-sheets.ts [--out dir] [--site built-site]
// Needs a Playwright Chromium (KYRIE_CHROMIUM may name it) and, on this machine, LD_LIBRARY_PATH for NSS.
import '../src/boot/preload';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { Browser, Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from '../test/support/mono-browser';
import type { SheetShot } from './contact-sheet-camera';
import { SheetCompose } from './contact-sheet-compose';
import { SheetContrast } from './contact-sheet-contrast';

interface Walked { site: string; size: string; dress: string; out: string; shots: SheetShot[] }
class DrawSheets {
  static readonly sizes = ['1280x800', '390x844'];
  static readonly dresses = ['painted', 'spectrum'];
  static async main(args: string[]): Promise<void> {
    const out = resolve(DrawSheets.flag(args, '--out') ?? 'draw-sheets'), given = DrawSheets.flag(args, '--site');
    await rm(out, { recursive: true, force: true });
    const site = given ? resolve(given) : await mkdtemp(join(tmpdir(), 'kyrie-draw-sheets-'));
    if (!given) { await SiteBuild.site(site, {}); }
    const browser = await MonoBrowser.launch(['--allow-file-access-from-files']), shots: SheetShot[] = [];
    try {
      for (const size of DrawSheets.sizes) {
        for (const dress of DrawSheets.dresses) { await DrawSheets.walk(browser, { site, size, dress, out, shots }); }
      }
      await SheetCompose.write(browser, out, { sizes: DrawSheets.sizes, shots, misses: [],
        meta: `The draw, ${new Date().toISOString().slice(0, 16)}: a mage's three, turned over; a necromancer's darker `
          + 'card; a commoner\'s black cards' });
    } finally { await browser.close(); if (!given) { await rm(site, { recursive: true, force: true }); } }
    const failing = shots.flatMap(s => (s.contrast?.worst ?? []).filter(l => !l.pass)
      .map(l => `${s.name} ${s.size}: "${l.text}" ${l.ratio}:1`));
    console.log(`${shots.length} pictures in ${out}; ${failing.length} lines below AA`);
    for (const line of failing) { console.log(`  ${line}`); }
  }
  static flag(args: string[], name: string): string | undefined {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
  }
  static async shoot(page: Page, at: Walked, name: string, caption: string) {
    // The Spectrum lights its first row, as the hand coming to it does, so that what the card does is said under it.
    if (at.dress === 'spectrum') { await page.locator('.zx .zx-row').first().hover().catch(() => undefined); }
    await page.waitForTimeout(1800);
    const file = join(at.out, at.size, `${at.dress}-${name}.png`);
    await page.screenshot({ path: file });
    const contrast = at.dress === 'painted' ? await SheetContrast.measure(page) : undefined;
    at.shots.push({ size: at.size, n: at.shots.filter(x => x.size === at.size).length + 1, name: `${at.dress}-${name}`,
      file, caption: `${caption} (${at.dress})`, walk: 'draw', ...contrast ? { contrast } : {} });
  }
  static async walk(browser: Browser, at: Walked) {
    const [width, height] = at.size.split('x').map(Number) as [number, number], phone = width < 600;
    await mkdir(join(at.out, at.size), { recursive: true });
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: phone ? 3 : 1,
      hasTouch: phone });
    await page.goto(`file://${join(at.site, 'mono.html')}?render=${at.dress}&opening&world=s0`);
    await page.waitForFunction(() => 'kyrieMono' in window, null, { timeout: 120000 });
    await DrawSheets.making(page, at.dress);
    await DrawSheets.make(page, [['calling', 'mage'], ['specialty', 'evoker']]);
    await DrawSheets.at(page, 'card');
    await DrawSheets.shoot(page, at, 'dealt', 'A mage is dealt three of the Major Arcana, face down');
    await DrawSheets.turn(page, 1);
    await DrawSheets.shoot(page, at, 'one-turned', 'The first card turned over');
    await DrawSheets.turn(page, 3);
    await DrawSheets.shoot(page, at, 'turned', 'All three turned over: gift and drawback said plainly');
    if (phone && at.dress === 'painted') {
      await page.evaluate(() => { const s = document.querySelector('.draw-spread'); s?.scrollBy({ left: 10000 }); });
      await DrawSheets.shoot(page, at, 'turned-last', 'The last card, the spread scrolled across');
    }
    await DrawSheets.make(page, [['specialty', 'necromancer']]);
    await DrawSheets.at(page, 'card');
    await DrawSheets.turn(page, 3);
    await DrawSheets.shoot(page, at, 'darker', 'A necromancer: a darker card among the three');
    await DrawSheets.make(page, [['calling', 'warrior'], ['standing', 'commoner']]);
    await DrawSheets.at(page, 'card');
    await DrawSheets.turn(page, 3);
    await DrawSheets.shoot(page, at, 'black', 'A commoner warrior: three black cards, each its price');
    await page.close();
  }
  // Into making a life: the title's New Game, as a player begins one.
  static async making(page: Page, dress: string) {
    if (dress === 'spectrum') {
      // The console goes into the making by itself where the address asks the opening; else its title's New Game.
      await page.waitForFunction(() => /how do you present/i.test(document.body.innerText)
        || !!document.querySelector('.zx [data-row="begin"]'), null, { timeout: 180000 });
      if (await page.locator('.zx [data-row="begin"]').count()) { await page.locator('.zx [data-row="begin"]').first().click(); }
    } else {
      await page.getByText('New Game', { exact: false }).first().click({ timeout: 120000 });
    }
    await page.waitForFunction(() => /how do you present/i.test(document.body.innerText), null, { timeout: 180000 });
  }
  // Choices of the making, each as its row's hold takes it (kyrieMono.make), the engine answering each in turn.
  static async make(page: Page, choices: [string, string][]) {
    for (const [step, id] of choices) {
      await page.evaluate(`window.kyrieMono.make(${JSON.stringify(step)}, ${JSON.stringify(id)})`);
      await page.waitForTimeout(700);
    }
  }
  static async at(page: Page, step: string) {
    await page.evaluate(`window.kyrieMono.step(${JSON.stringify(step)})`);
    await page.waitForTimeout(900);
  }
  // The first n cards dealt turned over, each as a press on it does (kyrieMono.face, the making's 'face').
  static async turn(page: Page, n: number) {
    const ids = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-card], .zx [data-row]')]
      .map(e => e.dataset.card ?? e.dataset.row ?? '').filter(Boolean));
    const dealt = ids.filter(id => id !== 'none' && !/^(set-out|back|more|roll)/.test(id)).slice(0, n);
    for (const id of dealt) {
      await page.evaluate(`window.kyrieMono.face(${JSON.stringify(id)})`);
      await page.waitForFunction((card: string) => !document.querySelector(`[data-card="${card}"][data-down]`), id,
        { timeout: 20000 }).catch(() => undefined);
      await page.waitForTimeout(400);
    }
  }
}
await DrawSheets.main(process.argv.slice(2));
