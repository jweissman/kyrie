/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SiteBuild } from '../src/cli/site-build';
import { EncyclopediaBooks } from '../src/handbook/encyclopedia-books';
import { MonoBrowser } from './support/mono-browser';

// The Encyclopedia in parchment and ink (the owner, 14 November, CN-11: "a coherent parchment-and-ink design,
// harmonize its illustrations with that surface, and check readability on tablet"), at an iPad's size either way up:
// it opens, its title page and a chapter read (their body text in ink on the paper at a contrast to read by, at a
// size and a measure to read at), nothing is wider than the leaf, and an illustration is an unframed ink plate.
// Screenshots to KYRIE_ENCYCLOPEDIA_SHOTS where it is given
// (aesthetic/encyclopedia/).
class Book {
  static async shot(page: Page, name: string) {
    const dir = process.env.KYRIE_ENCYCLOPEDIA_SHOTS;
    if (!dir) { return; }
    await mkdir(dir, { recursive: true });
    await page.screenshot({ path: join(dir, `${name}.png`) });
  }
  // The body's reading: its ink against the paper (WCAG's contrast), its size, its measure in characters, and whether
  // anything is wider than the screen.
  static read(page: Page, selector: string) {
    return page.evaluate(sel => {
      const lum = (c: string) => {
        const [r, g, b] = (c.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map(Number).map(v => v / 255)
          .map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
        return .2126 * r! + .7152 * g! + .0722 * b!;
      };
      const p = document.querySelector<HTMLElement>(sel)!, style = getComputedStyle(p);
      const paper = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
      const hex = paper.replace('#', ''), rgb = `rgb(${[0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)).join(',')})`;
      const [a, b] = [lum(style.color), lum(rgb)];
      const ch = p.getBoundingClientRect().width / (parseFloat(style.fontSize) * .5);
      return { contrast: Math.round(((Math.max(a, b) + .05) / (Math.min(a, b) + .05)) * 10) / 10,
        size: parseFloat(style.fontSize), measure: Math.round(ch) };
    }, selector);
  }
  static overflow(page: Page) {
    return page.locator('.leaf').evaluate(leaf => leaf.scrollWidth - leaf.clientWidth);
  }
}

describe.skipIf(!process.env.KYRIE_BROWSER)('the Encyclopedia in parchment and ink', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    site = await mkdtemp(join(tmpdir(), 'kyrie-encyclopedia-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch();
  }, 300000);
  afterAll(async () => { await browser?.close(); await rm(site, { recursive: true, force: true }); });

  it.each([1280, 390])('opens one wonder at %ipx and returns to its place in the chapter', async width => {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    try {
      await page.goto(`file://${join(site, 'encyclopedia', 'wonders.html')}`);
      const article = page.locator('#wonder-celestial-observatory');
      // Not drawn until it is near the screen (OR-12418), as a reader comes to it.
      await article.scrollIntoViewIfNeeded();
      const name = await article.locator('h3').innerText();
      await article.locator('h3').getByRole('link', { name, exact: true }).click();
      expect(await page.locator('main h1').innerText()).toBe(name);
      expect(await page.locator('main article').count()).toBe(1);
      expect(await page.getByRole('navigation', { name: 'Chapters' }).count()).toBe(1);
      const home = page.getByRole('navigation', { name: 'Chapters' }).getByRole('link', { name: 'The Imbarion' });
      await page.locator('.head .sheets').evaluate(el => { el.scrollLeft = el.scrollWidth; });
      expect(await home.evaluate(el => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      })).toBe(true);
      await Book.shot(page, `${width}-wonder-entry`);
      await page.getByRole('link', { name: 'Back to Wonders' }).click();
      expect(new URL(page.url()).hash).toBe('#wonder-celestial-observatory');
      expect(await page.locator('main article').count()).toBeGreaterThan(1);
    } finally { await page.close(); }
  }, 30000);

  it('opens a table entry from play and from search, and keeps its column labels', async () => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const landing = `file://${join(site, 'encyclopedia', 'index.html')}`;
    try {
      await page.goto(`${landing}?id=item-battleaxe`);
      await page.waitForURL('**/arms.html?entry=item-battleaxe');
      expect((await page.locator('main h1').innerText()).trim().toLowerCase()).toBe('battleaxe');
      expect(await page.locator('main dl dt').count()).toBeGreaterThan(0);
      expect(await page.locator('main dl dt').count()).toBe(await page.locator('main dl dd').count());
      await page.goto(landing);
      const search = page.getByRole('searchbox', { name: 'Look something up' });
      await search.fill('zzzxq');
      expect(await page.getByRole('status').innerText()).toBe('No entries match.');
      await search.fill('battleaxe');
      expect(await page.getByRole('status').isVisible()).toBe(false);
      const first = page.locator('#found a').first();
      expect((await first.innerText()).trim().toLowerCase()).toBe('battleaxe');
      await first.click();
      expect(new URL(page.url()).searchParams.get('entry')).toBe('item-battleaxe');
      await page.goto(`file://${join(site, 'encyclopedia', 'arms.html')}`);
      await page.getByRole('searchbox', { name: 'Search chapter' }).fill('battleaxe');
      await page.locator('#chapter-results a').first().click();
      const turn = page.locator('.page-turns a').first(), target = await turn.getAttribute('href');
      await turn.click();
      expect(new URL(page.url()).search).toBe(target!);
      await page.getByRole('link', { name: 'Back to results' }).click();
      await page.locator('.searching #chapter-results a').first().waitFor();
      expect(await page.locator('#find').inputValue()).toBe('battleaxe');
      expect(await page.locator('#chapter-results a').first().innerText()).toMatch(/battleaxe/i);
    } finally { await page.close(); }
  }, 30000);

  it.each([[1280, 800], [390, 844]] as const)('fits every chapter opening in the leaf at %ix%i', async (width, height) => {
    const page = await browser.newPage({ viewport: { width, height } });
    try {
      for (const id of EncyclopediaBooks.books.flatMap(b => b.chapters)) {
        await page.goto(`file://${join(site, 'encyclopedia', `${id}.html`)}`);
        const title = EncyclopediaBooks.title(id);
        expect(await page.locator('.chapter-head h1').innerText()).toBe(title);
        expect(await Book.overflow(page), `${title} overflows the leaf at ${width}px`).toBeLessThanOrEqual(1);
        expect(await page.locator('.sheets [aria-current="page"]').innerText()).toBe(title);
      }
    } finally { await page.close(); }
  }, 60000);

  it('keeps chapter search visible on a phone and opens spells from the contents and the table', async () => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      await page.goto(`file://${join(site, 'encyclopedia', 'magic.html')}`);
      const contents = page.locator('#chapter-contents');
      expect(await contents.getAttribute('open')).toBeNull();
      const field = page.getByRole('searchbox', { name: 'Search chapter' });
      expect(await field.isVisible()).toBe(true);
      const box = await field.boundingBox();
      expect(box!.y + box!.height).toBeLessThan(844);
      await contents.locator('summary').first().click();
      await contents.getByRole('link', { name: 'Spells by calling and level' }).click();
      expect(new URL(page.url()).hash).toBe('#spells-by-calling');
      const spell = page.locator('#spells-by-calling').getByRole('link', { name: 'Charm Person', exact: true }).last();
      // The chapter is long (magic.html, 440 KB): its entry is read out of it once the page has loaded, not while
      // its chapter is still being read in (nightly 50006601706 had read the chapter's h1 mid-load).
      await spell.click();
      await page.waitForURL(u => u.searchParams.get('entry') === 'ability-charm', { waitUntil: 'load' });
      expect(await page.locator('main h1').innerText()).toBe('Charm Person');
      expect(new URL(page.url()).searchParams.get('entry')).toBe('ability-charm');
    } finally { await page.close(); }
  }, 30000);

  it('lets a creature plate and its facts each take their own line on a phone', async () => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      await page.goto(`file://${join(site, 'encyclopedia', 'creatures.html')}?entry=species-tyrant`);
      const plate = await page.locator('article .painting').boundingBox();
      const facts = await page.locator('article .statblock').boundingBox();
      expect(plate).not.toBeNull();
      expect(facts).not.toBeNull();
      expect(facts!.y).toBeGreaterThanOrEqual(plate!.y + plate!.height);
      expect(await Book.overflow(page)).toBeLessThanOrEqual(1);
    } finally { await page.close(); }
  }, 30000);

  it.each([[820, 1180], [1180, 820]] as const)('at %ix%i reads, and holds to the screen', async (width, height) => {
    const page = await browser.newPage({ viewport: { width, height } }), errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`file://${join(site, 'encyclopedia', 'index.html')}`);
    await Book.shot(page, `${width}x${height}-title`);
    // The title page asks which book (OR-8503); a book's page its lede in ink on the paper, then its index.
    const chapters: string[] = [];
    for (const book of ['players', 'bestiary']) {
      await page.goto(`file://${join(site, 'encyclopedia', `${book}.html`)}`);
      const lede = await Book.read(page, '.landing .lede');
      expect(lede.contrast).toBeGreaterThanOrEqual(7);
      expect(await Book.overflow(page)).toBeLessThanOrEqual(1);
      chapters.push(...await page.locator('.contents a.chapter').evaluateAll(as => as.map(a => (a as HTMLAnchorElement).href)));
    }
    // A chapter with pictures: the creatures.
    expect(chapters.length).toBeGreaterThan(2);
    let pictured = '';
    for (const href of chapters) {
      await page.goto(href);
      if (await page.locator('.entry .painting').count()) { pictured = href; break; }
    }
    expect(pictured).not.toBe('');
    const entry = await Book.read(page, '.entry :is(.seen, .text)');
    // Body ink at AA and better, at a reading size, within a reading measure, and nothing past the screen.
    expect(entry.contrast).toBeGreaterThanOrEqual(7);
    expect(entry.size).toBeGreaterThanOrEqual(16);
    expect(entry.measure).toBeLessThanOrEqual(90);
    expect(await Book.overflow(page)).toBeLessThanOrEqual(1);
    // The plate printed on the paper in its ink (OR-8507: scripts/ink-plates.py), laid as it is: no blend or filter,
    // no frame (the owner, 29 November: "bound off with as few borders as we can"), and never faded or feathered at its
    // edge (the owner, 2 December: "should never be faded out/feathered on top").
    const plate = await page.locator('.entry .painting').first().evaluate(e => {
      const s = getComputedStyle(e);
      const ink = /\/paintings\/ink\/.+\.png$/.test((e as HTMLImageElement).src);
      return { blend: s.mixBlendMode, filter: s.filter, ink,
        framed: s.borderTopStyle !== 'none', feathered: /gradient/.test(`${s.maskImage} ${s.webkitMaskImage}`) };
    });
    expect(plate).toEqual({ blend: 'normal', filter: 'none', ink: true, framed: false, feathered: false });
    await page.locator('.entry .painting').first().scrollIntoViewIfNeeded();
    await Book.shot(page, `${width}x${height}-chapter`);
    // Dark mode asked for: the book stays light by design, and as legible.
    await page.emulateMedia({ colorScheme: 'dark' });
    expect((await Book.read(page, '.entry :is(.seen, .text)')).contrast).toBeGreaterThanOrEqual(7);
    expect(errors).toEqual([]);
    await page.close();
  }, 200000);
});
