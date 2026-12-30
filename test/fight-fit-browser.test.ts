/// <reference lib="dom" />
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SiteBuild } from '../src/cli/site-build';
import { MonoBrowser } from './support/mono-browser';
import { FightSave } from './support/fight-save';
import { FightFit } from './support/fight-fit';
import { HowStands } from './support/how-stands';
import { OverReport } from './support/over-report';
import { Rail } from './support/rail';
import { WholeLines } from './support/whole-lines';

// A fight fits its window (OR-4280, OR-4281, OR-4282; the owner, 29 November, at about 1744 by 887: "lots of things
// being cut off on the right", a thief and an elf ranger against three zombies, the company's cards, the telling and
// the rows run past the edge; and the foes' cards "should be 'the same' as the player card sizes … so we can pack more
// in for larger fights"). Companies of one to four against one to six, as the page first draws them, at a laptop's
// sizes and the owner's, at the Options' Size larger too, and on a phone: every word, card, bar, tag and row inside the
// window and inside each box that clips it (words cut by a hiding box are a fault, as the window's edge is), every face
// inside its card, one card's box for all of a side and the foes' the larger (DR-482: each of three at least a sixth
// of the screen's height, one or two more, six an eighth on the lowest laptop), two lines at the least of what is told,
// no empty panel under it, no card under the field's fold from 1366 by 650 up, and the field as wide as its cards, not
// an empty track (the hand's column the frame's own, the painting between them); and the fight in the app's own dark
// value,
// the painting held far down under it (the owner, 2 December, after the folio of OR-4285).
// And its report, once it has ended, leaves the party's aside its use (the owner, 28 December, OR-11070: "the aside
// seems broken when you're in the after-action battle report (I couldn't click or use anything?)"), in both clients,
// standing beside the scene and over it: a face opens the character and the aim the page their aims are kept on, each
// closed back onto the report, which waits. The engine's half is test/small/party-aside.
const wide = [[1366, 650], [1536, 730], [1744, 887], [1920, 960], [1920, 1440], [1280, 800]] as const;
// A phone's, and a tablet's held upright: an empty sliver of a log had stood there over the newest line, told twice,
// and at 768 by 1024 the hand's last row under the page's foot (27 December).
const upright = [[820, 1180], [768, 1024], [390, 844]] as const;

// The least part of the screen's height a figure stands, by how many there are, at a desk and on a phone; one alone,
// where it is no great one, as large as one of two (DR-547).
const least: Record<number, readonly [number, number]> = { 1: [0.18, 0.14], 3: [0.13, 0.1], 6: [0.08, 0.08] };
// Read in a browser only (KYRIE_BROWSER): each case says nothing where there is none.
const asked = !!process.env.KYRIE_BROWSER;
describe('a fight that fits its window', () => {
  let site = '', browser: Awaited<ReturnType<typeof MonoBrowser.launch>>;
  beforeAll(async () => {
    if (!asked) { return; }
    site = await mkdtemp(join(tmpdir(), 'kyrie-fight-fit-'));
    await SiteBuild.site(site, {});
    browser = await MonoBrowser.launch(MonoBrowser.pictures);
  }, 300000);
  afterAll(async () => { await browser?.close(); if (site) { await rm(site, { recursive: true, force: true }); } });

  // A company against a band, as first drawn, at every size (each shape a test of its own, named for the feature map).
  const fits = async (company: number, foes: number, by: 'time' | 'rounds' = 'rounds') => {
    if (!asked) { return; }
    const text = await FightSave.text(company, foes);
    const { page, driver: d, errors } = await MonoBrowser.page(browser, { width: 1366, height: 650 }, { site, query: '' });
    await page.waitForFunction(() => 'kyrieMono' in window);
    await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(text)})`);
    await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
    await d.settle();
    await d.pick(c => /^light:.*candle/.test(c.id), 'a candle');
    await page.waitForTimeout(400);
    if (!await page.locator('.fight').count()) { await d.pick(c => /:Attack$/.test(c.id) && !c.id.startsWith('exit:'), 'the attack'); }
    await page.waitForSelector('.fight .hand-menu > *', { timeout: 30000 });
    await d.engage(by);
    expect([await page.locator('.fight .ours .fighter').count(), await page.locator('.fight .foes .fighter').count()])
      .toEqual([company, foes]);
    const faults: string[] = [];
    // In the app's own value (the owner, 2 December: "Why are we parchment …?"; it had been the folio, OR-4285): the
    // place's painting held far down under the fight, the cards dark glass and their words light, no light leaf in a
    // dark app.
    const value = await page.evaluate(() => {
      const ambient = document.querySelector('.ambient'), card = document.querySelector('.fight .fighter');
      const lum = (c: string) => { const [r, g, b] = (c.match(/[\d.]+/g) ?? []).map(Number);
        return Math.round((0.2126 * r! + 0.7152 * g! + 0.0722 * b!) / 2.55); };
      const held = !ambient || getComputedStyle(ambient).display === 'none'
        || /brightness\(0\.[0-4]/.test(getComputedStyle(ambient).filter);
      return { dimmed: held,
        ground: card ? lum(getComputedStyle(card).backgroundColor) < 25 : false,
        ink: card ? lum(getComputedStyle(card.querySelector('.n b')!).color) > 70 : false };
    });
    expect(value).toEqual({ dimmed: true, ground: true, ink: true });
    const look = async (width: number, height: number, size: string) => {
      await page.setViewportSize({ width, height });
      await page.evaluate(s => { document.documentElement.dataset.size = s; }, size);
      await d.settle(); await page.waitForTimeout(250);
      const at = `${width}x${height}${size === 'normal' ? '' : ` ${size}`}`;
      // On a phone the field scrolls: what is past its fold is not cut (its fade says it goes on).
      faults.push(...(await FightFit.faults(page, width >= 900)).map(f => `${at}: ${f}`));
      faults.push(...(await FightFit.pictures(page)).map(f => `${at}: ${f}`));
      if (size !== 'normal') { return; }
      // Every foe in view as first drawn, on a phone as on a desk (OR-11132): six stand two and two over the hand.
      faults.push(...(await FightFit.scrolled(page)).map(f => `${at}: ${f}`));
      const told = await FightFit.told(page);
      if (told.seen < Math.min(2, told.lines)) { faults.push(`${at}: ${told.seen} of the telling's ${told.lines} lines in view`); }
      if (width < 900) { faults.push(...(await FightFit.hand(page)).map(f => `${at}: ${f}`)); return; }
      for (const side of ['foes', 'ours'] as const) {
        const sizes = await FightFit.sizes(page, side);
        if (side === 'foes' ? sizes.length !== 1 : FightFit.uneven(sizes)) { faults.push(`${at}: ${side} of ${sizes.length} sizes (${sizes.join(' ')})`); }
      }
      const gap = await FightFit.gap(page), tall = await FightFit.tall(page), empty = await FightFit.empty(page);
      if (tall < (foes < 3 ? 1 / 4 : foes < 5 ? 1 / 6 : 1 / 8)) { faults.push(`${at}: a foe ${tall.toFixed(2)} of the screen's height`); }
      if (empty > 48) { faults.push(`${at}: ${empty} px of the telling's box under its last line`); }
      if (gap > 72) { faults.push(`${at}: ${gap} px of the field's track past its cards`); }
    };
    for (const [width, height] of wide) { await look(width, height, 'normal'); }
    await look(1744, 887, 'larger'); await look(1366, 650, 'larger');
    for (const [width, height] of upright) { await look(width, height, 'normal'); }
    expect(faults).toEqual([]);
    expect(errors).toEqual([]);
    await page.close();
  };
  it('a company of 1 against 1, at every size', () => fits(1, 1), 300000);
  it('a company of 2 against 3, at every size', () => fits(2, 3), 300000);
  it('a company of 3 against 5, at every size', () => fits(3, 5), 300000);
  it('a company of 4 against 6, at every size', () => fits(4, 6), 300000);
  it('a company of 1 against 6, at every size', () => fits(1, 6), 300000);
  it('a company of 4 against 1, at every size', () => fits(4, 1), 300000);
  it('a company of 5 against 3, at every size', () => fits(5, 3), 300000);
  // In active time (DR-441, DR-482): the same page, how near each is to acting a bar on its card.
  it.each([[1, 1], [2, 3], [4, 6], [4, 1]] as const)('in active time, %i against %i, at every size',
    (ours, foes) => fits(ours, foes, 'time'), 300000);
  // The Spectrum's foes are the picture of its fight too (DR-482, OR-12541): each drawn, lit out of the dark, as large
  // as its region allows and none of its words cut or over another's; and drawn on a page opened from its file, as the
  // contact sheets open them, whose every fight in this dress had shown no foes (OR-12570: MonoBrowser.pictures).
  it.each([[1, 1], [2, 3], [4, 6]] as const)('the Spectrum\'s foes stand in the light, %i against %i', async (company, foes) => {
    if (!asked) { return; }
    const { page, driver: d, errors } = await MonoBrowser.page(browser, { width: 1280, height: 800 }, { site,
      query: '?render=spectrum' });
    const press = (words: RegExp) => page.locator('.zx [data-row]', { hasText: words }).first().click();
    await page.waitForFunction(() => 'kyrieMono' in window);
    await page.evaluate(`window.kyrieMono.resume(${JSON.stringify(await FightSave.text(company, foes))})`);
    await page.waitForSelector('.zx [data-row]', { timeout: 120000 });
    await d.settle();
    await press(/light a candle/i);
    const came = await page.waitForSelector('.zx-fight', { timeout: 4000 }).then(() => true, () => false);
    if (!came) { await press(/^\s*Attack/); }
    await page.waitForSelector('.zx-fight .zx-rows li');
    await press(/Engage/);
    const faults: string[] = [];
    for (const [width, height] of [[1280, 800], [1366, 650], [1920, 960], [390, 844]] as const) {
      await page.setViewportSize({ width, height });
      await d.settle(); await page.waitForTimeout(600);
      const tall = await FightFit.figures(page), floor = least[foes]![width < 900 ? 1 : 0];
      if (tall.length !== foes || Math.min(...tall) < floor) {
        faults.push(`${width}x${height}: figures of ${tall.map(t => t.toFixed(2)).join(' ')} of the screen's height`);
      }
      faults.push(...(await FightFit.faults(page, false, '.zx-fight')).map(f => `${width}x${height}: ${f}`));
    }
    expect([faults, errors]).toEqual([[], []]);
    await page.close();
  }, 240000);
  const answers = async (stands: 'beside' | 'over') => {
    if (!asked) { return; }
    const size = stands === 'beside' ? { width: 1440, height: 900 } : { width: 390, height: 844 };
    const { page, driver: d, errors } = await MonoBrowser.page(browser, size, { site, query: '?render=painted' });
    page.setDefaultTimeout(20000);
    await OverReport.fought(page, d);
    expect(await OverReport.told(d)).toBe(true);
    await Rail.aside(page, true);
    expect(await page.evaluate(() => document.documentElement.dataset.aside)).toBe(stands);
    expect(await page.locator(Rail.face).count()).toBe(4);
    expect(await OverReport.opened(page, d, Rail.face)).toBe('hero');
    // They hold no aim and have no journal: there is no page of either to open (OR-11561).
    expect(await page.locator(Rail.book).count()).toBe(0);
    // The game's own rows: Options opened from the foot, and left.
    await Rail.aside(page, true);
    await page.locator('.aside-foot [data-action="options"]').click();
    await page.waitForSelector('[data-action="options:settings"]');
    await page.keyboard.press('Escape');
    await Rail.aside(page, false);
    // The report still says how it ended, and its one row goes on.
    await page.locator('[data-choice="onward"], .zx [data-row="onward"]').first().click();
    await page.waitForFunction(() => (window as unknown as { kyrieMono: { inspect(): { mode: string } } })
      .kyrieMono.inspect().mode !== 'combat');
    expect(errors).toEqual([]);
    await page.close();
  };
  it('its report leaves the aside its use, beside the scene', () => answers('beside'), 240000);
  it('its report leaves the aside its use, over it', () => answers('over'), 240000);
  // The Spectrum has no aside (DR-630): the page of how the company stands, by the bar, over the same report.
  it('its report is read past to how the company stands, in the Spectrum', async () => {
    if (!asked) { return; }
    const { page, driver: d, errors } = await MonoBrowser.page(browser, { width: 390, height: 844 },
      { site, query: '?render=spectrum' });
    page.setDefaultTimeout(20000);
    await OverReport.fought(page, d);
    // Four of them; and no aim held and no journal had, there is no page of either to open (OR-11561).
    expect(await OverReport.stood(page, d)).toEqual({ members: 4, aims: 0, told: true });
    await page.locator(HowStands.row('onward')).click();
    await page.waitForFunction(() => (window as unknown as { kyrieMono: { inspect(): { mode: string } } })
      .kyrieMono.inspect().mode !== 'combat');
    expect(errors).toEqual([]);
    await page.close();
  }, 240000);
  // What is told of it, and what the foes mean to do, line by line (Scrolled), in both dresses.
  it.each([[1280, 800, 'painted', 4], [390, 844, 'painted', 4], [1280, 800, 'spectrum', 4], [390, 844, 'spectrum', 4],
    [1280, 800, 'spectrum', 3], [390, 844, 'spectrum', 3]] as const)(
    'has every line whole at %i by %i, %s, against %i, turn after turn', async (width, height, render, foes) => {
      if (!asked) { return; }
      const { page, driver: d, errors } = await MonoBrowser.page(browser, { width, height }, { site,
        query: `?render=${render}` });
      expect(await WholeLines.turns(page, d, render === 'spectrum', foes)).toEqual([]);
      expect(errors).toEqual([]);
      await page.close();
    }, 240000);
});
