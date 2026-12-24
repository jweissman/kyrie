/// <reference lib="dom" />
// Contact sheets of the arcana's first proof (doc/design/arcana-2026-11-29.md (archived: docs-prune-2026-12-28);
// AGENTS.md: every change to the page is
// looked at, at 1280 and 390): creation's card step, the character's page with a card set in the book, and Fog at the
// first town's table, a hand dealt, each painted and in the Spectrum. One PNG a page a size a dress, and a captioned
// sheet of each size (SheetCompose).
// The cards drawn as cards (OR-8188): the card step's three turned over, a card carried chosen in the pack, and opened
// whole, a black card and a major arcanum each.
//   bun scripts/arcana-sheets.ts [--out dir] [--site built-site] [--dress painted|spectrum] [--cards: the cards alone]
// Needs a Playwright Chromium (KYRIE_CHROMIUM may name it) and, on this machine, LD_LIBRARY_PATH for NSS.
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { Browser, Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from '../test/support/mono-browser';
import type { SheetShot } from './contact-sheet-camera';
import { SheetCompose } from './contact-sheet-compose';

interface Walked { site: string; size: string; dress: string; out: string; shots: SheetShot[]; cards?: boolean }
interface Row { label: string; command?: string; id: string; children?: Row[] }
class ArcanaSheets {
  static readonly sizes = ['1280x800', '390x844'];
  static readonly dresses = ['painted', 'spectrum'];
  static async main(args: string[]): Promise<void> {
    const out = resolve(ArcanaSheets.flag(args, '--out') ?? 'arcana-sheets'), given = ArcanaSheets.flag(args, '--site');
    await rm(out, { recursive: true, force: true });
    const site = given ? resolve(given) : await mkdtemp(join(tmpdir(), 'kyrie-arcana-sheets-'));
    if (!given) { await SiteBuild.site(site, {}); }
    const browser = await MonoBrowser.launch(['--allow-file-access-from-files']), shots: SheetShot[] = [];
    try {
      const dresses = ArcanaSheets.flag(args, '--dress')?.split(',') ?? ArcanaSheets.dresses;
      for (const size of ArcanaSheets.sizes) {
        for (const dress of dresses) {
          const cards = args.includes('--cards');
          await ArcanaSheets.walk(browser, { site, size, dress, out, shots, cards });
          if (dress === 'painted') { await ArcanaSheets.major(browser, { site, size, dress, out, shots }); }
        }
      }
      await SheetCompose.write(browser, out, { sizes: ArcanaSheets.sizes, shots, misses: [],
        meta: `The arcana, ${new Date().toISOString().slice(0, 16)}: a card to begin with, the book, Fog at the first `
          + 'town\'s table' });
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
      file, caption: `${caption} (${at.dress})`, walk: 'arcana' });
  }
  static async walk(browser: Browser, at: Walked) {
    const [width, height] = at.size.split('x').map(Number) as [number, number], phone = width < 600;
    await mkdir(join(at.out, at.size), { recursive: true });
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: phone ? 3 : 1,
      hasTouch: phone });
    await page.goto(`file://${join(at.site, 'mono.html')}?render=${at.dress}&opening&world=s0`);
    await page.waitForFunction(() => 'kyrieMono' in window, null, { timeout: 120000 });
    await ArcanaSheets.making(page, at.dress);
    // A card is drawn only by a mystical life (CardDraw): a mage's.
    await page.evaluate('window.kyrieMono.make("calling", "mage")');
    await page.waitForTimeout(700);
    await page.evaluate('window.kyrieMono.step("card")');
    await ArcanaSheets.shoot(page, at, 'card-step', 'A card to begin with');
    if (at.dress === 'painted') {
      await ArcanaSheets.turned(page);
      await ArcanaSheets.shoot(page, at, 'card-faces', 'The three turned over, each drawn as a card');
    }
    await ArcanaSheets.play(page);
    if (at.dress === 'painted') {
      await ArcanaSheets.character(page);
      await ArcanaSheets.carried(page, at, /Masked Heart/i, 'masked-heart');
      if (at.cards) { await page.close(); return; }
    } else { await ArcanaSheets.click(page, /^Your character/); }
    await ArcanaSheets.act(page, /Set the Masked Heart in bonds/);
    await ArcanaSheets.shoot(page, at, 'book', 'The character, a card set in the book');
    await page.evaluate(() => {
      for (const e of [document.scrollingElement, ...document.querySelectorAll('*')]) {
        if (e && e.scrollHeight > e.clientHeight + 4) { e.scrollTop = e.scrollHeight; }
      }
    });
    await ArcanaSheets.shoot(page, at, 'book-rows', 'The character\'s page, its rows: the card set in bonds');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(1500);
    if (await ArcanaSheets.press(page, /^Back to the scene|^Back$|the landing at Oakhythe/)) {
      await page.waitForTimeout(1500);
    }
    await ArcanaSheets.act(page, /^To Finnan's house/);
    await ArcanaSheets.shoot(page, at, 'at-the-fire', 'At the fire in Finnan\'s house: Morwen Ashlock');
    await ArcanaSheets.table(page, 'sit');
    await ArcanaSheets.shoot(page, at, 'the-table', 'Fog at the window table, a hand dealt: its moves the four');
    // From here as a player plays it, by the rows (OR-6160: the sheets had sent the moves' commands, and never saw that
    // the table's rows were the cards' look, the way out and the character, each doing nothing in the Spectrum).
    await ArcanaSheets.click(page, /^Play the trick straight/);
    await ArcanaSheets.shoot(page, at, 'a-trick', 'Fog, a trick played from its row');
    await ArcanaSheets.click(page, /^Your character/);
    await ArcanaSheets.shoot(page, at, 'table-character', 'The character\'s page, opened from the table');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(1500);
    await ArcanaSheets.press(page, /^Back to the scene|^Back$/);
    await page.waitForTimeout(1500);
    await ArcanaSheets.shoot(page, at, 'table-again', 'Back at the table, the hand as it was');
    await ArcanaSheets.click(page, /^To the landing at Oakhythe/);
    await ArcanaSheets.shoot(page, at, 'walked-out', 'Walked out on the hand: the landing, as the way out said');
    await page.close();
  }
  // Every card of the draw turned over by a press on it, as a player turns them (CardDraw: face down until pressed).
  static async turned(page: Page) {
    for (let i = 0; i < 3; i++) {
      const down = page.locator('.draw-card[data-down]').first();
      if (!await down.count()) { break; }
      await down.click();
      await page.waitForTimeout(900);
    }
  }
  // A card carried, chosen from the menu's list of what is carried and then opened whole from its page, and put away.
  static async carried(page: Page, at: Walked, name: RegExp, id: string) {
    const carries = page.locator('.sheet-menu [data-choice="carries"]');
    if (await carries.count()) { await carries.click(); }
    const row = page.locator('.sheet-menu .choice-row').filter({ hasText: name }).first();
    if (!await row.count()) { console.log(`no row ${name}`); return; }
    await row.click();
    await ArcanaSheets.shoot(page, at, `${id}-chosen`, `The character's pack, ${id} chosen: drawn as a card`);
    await page.locator('.sheet-menu [data-choice^="whole:"]').first().click();
    await ArcanaSheets.shoot(page, at, `${id}-whole`, `${id} opened whole, over the page`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(800);
  }
  // The character's page, by its key (the book's mark: data-key c), or its mark on the rail.
  static async character(page: Page) {
    await page.waitForTimeout(1200);
    const mark = page.locator('[data-action="mode"][data-key="c"], [data-action="keep"]').first();
    if (await mark.count()) { await mark.click(); } else { await page.keyboard.press('c'); }
    await page.waitForSelector('.character', { timeout: 30000 }).catch(() => console.log('no character page'));
    await page.waitForTimeout(1200);
  }
  // A life set out with a major arcanum carried (the Star), its card chosen and opened whole.
  static async major(browser: Browser, at: Walked) {
    const [width, height] = at.size.split('x').map(Number) as [number, number], phone = width < 600;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: phone ? 3 : 1,
      hasTouch: phone });
    await page.goto(`file://${join(at.site, 'mono.html')}?render=${at.dress}&opening&world=s0`);
    await page.waitForFunction(() => 'kyrieMono' in window, null, { timeout: 120000 });
    await ArcanaSheets.making(page, at.dress);
    await ArcanaSheets.play(page, 'arcanum_star', 'mage');
    await ArcanaSheets.character(page);
    await ArcanaSheets.carried(page, at, /Star/i, 'the-star');
    await page.close();
  }
  // Into making a life: the title's New Game, as a player begins one.
  static async making(page: Page, dress: string) {
    if (dress === 'spectrum') {
      // The console boots once a visit: any key lets it go.
      await page.waitForTimeout(1500);
      await page.keyboard.press('Space');
      // The title's first way in (its rows the engine's: OR-4850), a new life where none is kept.
      await page.waitForSelector('.zx .zx-row', { timeout: 120000 });
      await page.locator('.zx .zx-row').first().click();
    } else {
      await page.getByText('New Game', { exact: false }).first().click({ timeout: 120000 });
    }
    await page.waitForFunction(() => /how do you present/i.test(document.body.innerText), null, { timeout: 180000 });
  }
  // Set out with a warrior carrying the Masked Heart, as creation's card step makes one.
  static async play(page: Page, charm = 'masked_heart', classId = 'warrior') {
    await page.evaluate(`window.kyrieMono.begin(${JSON.stringify({ campaign: 'world', seed: 's0',
      party: [{ name: 'Wenna', raceId: 'human', classId, pronouns: 'she', charm }],
      opening: 'none' })})`);
    await page.waitForFunction('window.kyrieMono.inspect().mode === "explore"', null, { timeout: 180000 });
  }
  // A row of the page by its words, pressed as a player would (by the element's own click, a press), turning
  // Something else… or Yourself until it is shown; then, where the press only read it, pressed again to take it.
  static async click(page: Page, words: RegExp) {
    for (let i = 0; i < 6; i++) {
      if (await ArcanaSheets.press(page, words)) {
        await page.waitForTimeout(1200);
        if (await ArcanaSheets.press(page, words)) { await page.waitForTimeout(1200); }
        return;
      }
      if (!await ArcanaSheets.press(page, /^(Yourself|Something else…|More…|Back to the first)/)) { break; }
      await page.waitForTimeout(800);
    }
    console.log(`no row ${words} to click`);
  }
  static press(page: Page, re: RegExp): Promise<boolean> {
    return page.evaluate(([source, flags]) => {
      const words = new RegExp(source, flags);
      const el = [...document.querySelectorAll<HTMLElement>('.zx-row, [data-act], [data-control], button, a')]
        .find(e => words.test((e.innerText || '').trim()));
      el?.click();
      return !!el;
    }, [re.source, re.flags] as const);
  }
  static rows(rows: Row[]): Row[] {
    return rows.flatMap(r => [r, ...ArcanaSheets.rows(Array.isArray(r.children) ? r.children : [])]);
  }
  // A move at the table, by its command: the table's rows are under the cards (a subject the page opens), its
  // commands the template's (data/generation/town/neighbours.kyrt's table: <town>_cards_sit(party,<town>_taproom)).
  static async table(page: Page, move: string) {
    const got: unknown = await page.evaluate('window.kyrieMono.inspect().choices');
    const cards = (Array.isArray(got) ? got as Row[] : []).find(c => /_cards\b/.test(c.id))?.id.replace(/#.*$/, '');
    if (!cards) { console.log('no table here'); return; }
    const command = `${cards}_${move}(party,${cards.replace(/_cards$/, '_taproom')})`;
    await page.evaluate(`window.kyrieMono.act(${JSON.stringify(command)}, ${JSON.stringify(move)})`);
    await page.waitForFunction('!window.kyrieMono.inspect().pending', null, { timeout: 60000 });
  }
  // A row by its words, done by its command.
  static async act(page: Page, words: RegExp) {
    const got: unknown = await page.evaluate('window.kyrieMono.inspect().choices');
    const all = ArcanaSheets.rows(Array.isArray(got) ? got as Row[] : []);
    const row = all.find(c => words.test(c.label) && (c.command || c.id.startsWith('view:')));
    if (!row) { console.log(`no row ${words} among ${all.map(c => c.label).slice(0, 40).join(' | ')}`); return; }
    await page.evaluate(`window.kyrieMono.act(${JSON.stringify(row.command ?? row.id)}, ${JSON.stringify(row.label)})`);
    await page.waitForFunction('!window.kyrieMono.inspect().pending', null, { timeout: 60000 });
  }
}
await ArcanaSheets.main(process.argv.slice(2));
