/// <reference lib="dom" />
import type { Browser, Page } from 'playwright-core';
import type { Frame } from '../../src/creation/protocol';
import { EngineHost } from '../../web/engine/engine-host';
import { FightSave } from '../../test/support/fight-save';
import { MonoBrowser } from '../../test/support/mono-browser';
import { Rail } from '../../test/support/rail';
import { Facts } from './facts';
import type { Fact, Looked, Wait } from './looks';
import { PageRead } from './page-read';

interface Opened { page: Page; dress: string; errors: string[]; shots?: string }
type Known = Record<string, Fact[]>;
type Mono = { kyrieMono: { inspect(): { mode: string; pending: boolean } } };

// The five pages looked at (OR-13797), the same moments in every dress: two games are made headlessly and opened from
// their saves, one in a general store at Porthalen, whose keeper is talked to and traded with, the talk left again, and
// the character's page opened; and one in the deep, where three banshees come on two of a company as a candle is lit.
// The dresses are walked side by side, each in one page, which is made a phone's when a moment has been read at a desk.
export class LookedPages {
  static readonly pages = ['place', 'talk', 'counter', 'fight', 'character'] as const;
  static readonly dresses = ['painted', 'spectrum'] as const;
  static readonly sizes = [{ width: 1280, height: 800 }, { width: 390, height: 844 }] as const;
  static readonly fight = '.zx-fight, .fight';
  static readonly store = ['go(region__s1_q_market_path,region__s1_q_market_way)',
    'go(region__s1_general_door,region__s1_general)'];
  private static readonly keeps = /^Talk to Hawise/;
  private static readonly candle = /^Light a candle/;
  static readonly keeper = 'talk_to(region__s1_general_keeper)';
  static size({ width, height }: { width: number; height: number }): string { return `${width}x${height}`; }
  private static async press(host: EngineHost, command: string): Promise<Frame> {
    return await host.handle({ kind: 'perform', command } as never) as Frame;
  }
  // The game in the store, and what the engine holds of each moment there.
  private static async shop(): Promise<{ save: string; known: Known }> {
    const host = new EngineHost(() => undefined);
    let frame = await host.handle({ kind: 'begin', campaign: 'world', seed: 'iscoed', origin: 'drove', opening: 'none',
      apart: true, party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] } as never) as Frame;
    for (let n = 0; n < 8 && frame.question?.opening; n++) {
      frame = await this.press(host, frame.question.opening.rows.at(-1)!.command!);
    }
    for (const c of this.store) { frame = await this.press(host, c); }
    const save = await host.handle({ kind: 'checkpoint' }) as string, place = Facts.of(frame);
    const talk = Facts.of(await this.press(host, this.keeper)), counter = Facts.of(await this.press(host, 'focus:trade:on'));
    return { save, known: { place, talk, counter, character: Facts.of(frame, true) } };
  }
  private static async deep(): Promise<{ save: string; known: Known }> {
    const save = await FightSave.text(2, 3), host = new EngineHost(() => undefined);
    return { save, known: { fight: Facts.of(await host.handle({ kind: 'resume', saved: save } as never) as Frame, true) } };
  }
  static async all(browser: Browser, site: string, shots?: string): Promise<Looked[]> {
    const shop = await this.shop();
    const each = await Promise.all(this.dresses.map(async (dress): Promise<Opened> => {
      const { page, errors } = await MonoBrowser.page(browser, this.sizes[0], { site, query: `?render=${dress}` });
      page.setDefaultTimeout(60000);
      await this.open(page, shop.save);
      return { page, dress, errors, ...shots ? { shots } : {} };
    }));
    // The second game is made while the pages take up the first.
    const deep = await this.deep(), known = { ...shop.known, ...deep.known };
    return (await Promise.all(each.map(async on => {
      const out = [...await this.walked(on, shop.save, known), ...await this.fought(on, deep.save, known)];
      await on.page.close();
      if (on.errors.length) { throw new Error(`${on.dress}: ${on.errors.join('; ')}`); }
      return out;
    }))).flat();
  }
  private static async walked(on: Opened, save: string, known: Known): Promise<Looked[]> {
    const { page } = on, out: Looked[] = [];
    for (const [i, size] of this.sizes.entries()) {
      // Taken up again for each size: a keeper once talked to gives up their place among the four rows.
      if (i) { await this.open(page, save); }
      await this.entered(page, this.keeps);
      await this.sized(page, size);
      const place = await this.look(on, 'place', known);
      const talk = await PageRead.after(page, () => this.row(page, this.keeps));
      out.push(place, { ...await this.look(on, 'talk', known), wait: talk });
      const counter = await PageRead.after(page, () => this.row(page, /^Trade/));
      out.push({ ...await this.look(on, 'counter', known), wait: counter });
      place.wait = await this.out(page);
      const wait = await this.character(on);
      out.push({ ...await this.look(on, 'character', known), wait });
      await this.out(page);
    }
    return out;
  }
  private static async sized(page: Page, size: { width: number; height: number }): Promise<void> {
    await page.setViewportSize(size); await page.waitForTimeout(2 * PageRead.still);
  }
  private static async look(on: Opened, name: string, known: Known): Promise<Looked> {
    const size = this.size(on.page.viewportSize()!);
    if (on.shots) { await on.page.screenshot({ path: `${on.shots}/${name}-${on.dress}-${size}.png` }); }
    return { page: name, dress: on.dress, size, lines: await PageRead.lines(on.page), facts: known[name]! };
  }
  private static mode(page: Page): Promise<string> {
    return page.evaluate(() => (window as unknown as Mono).kyrieMono.inspect().mode);
  }
  private static met(page: Page): Promise<boolean> {
    return page.waitForSelector(this.fight, { timeout: 8000 }).then(() => true, () => false);
  }
  // Out of whatever is open to the place, a page at a time: how long the last press waited.
  private static async out(page: Page): Promise<Wait> {
    let wait: Wait = { came: 0, read: 0 };
    for (let n = 0; n < 4 && await this.mode(page) !== 'explore'; n++) {
      wait = await PageRead.after(page, () => page.keyboard.press('Escape'));
    }
    return wait;
  }
  private static async open(page: Page, save: string): Promise<void> {
    await page.waitForFunction(() => 'kyrieMono' in window);
    await page.evaluate(`void window.kyrieMono.resume(${JSON.stringify(save)})`);
  }
  // Entered, by a row the place has.
  private static async entered(page: Page, row: RegExp): Promise<void> {
    await MonoBrowser.entered(page, ['explore']);
    await page.locator(PageRead.rows).filter({ hasText: row }).first().waitFor();
    await page.waitForFunction(() => !(window as unknown as Mono).kyrieMono.inspect().pending);
    await page.waitForTimeout(PageRead.still);
  }
  private static async row(page: Page, words: RegExp): Promise<void> {
    await page.locator(PageRead.rows).filter({ hasText: words }).first().click();
  }
  // By the first of the company's faces in the aside, put away again; or, where there is no aside, by the key.
  private static async character(on: Opened): Promise<Wait> {
    if (on.dress === 'spectrum') { return PageRead.after(on.page, () => on.page.keyboard.press('c')); }
    await Rail.aside(on.page, true);
    const wait = await PageRead.after(on.page, () => on.page.locator(Rail.face).first().click());
    await Rail.aside(on.page, false); await on.page.waitForTimeout(PageRead.still);
    return wait;
  }
  // The candle lit brings them on, or the company goes at them; past the threshold, where the company stands to them;
  // the page as an order is asked for, at each size; and the first two presses of the order, one waited at each.
  private static async fought(on: Opened, save: string, known: Known): Promise<Looked[]> {
    const { page } = on, out: Looked[] = [];
    await this.sized(page, this.sizes[0]); await this.open(page, save);
    await this.entered(page, this.candle);
    await this.row(page, this.candle);
    if (!await this.met(page)) { await this.row(page, /^Attack/); await this.met(page); }
    await page.waitForTimeout(2 * PageRead.still);
    if (await page.locator(PageRead.rows).filter({ hasText: /^Engage/ }).count()) {
      await PageRead.after(page, () => this.row(page, /^Engage/));
    }
    for (const size of this.sizes) { await this.sized(page, size); out.push(await this.look(on, 'fight', known)); }
    for (const [i, size] of this.sizes.entries()) {
      await this.sized(page, size);
      out[i]!.wait = await PageRead.after(page, () => this.row(page, /./));
    }
    return out;
  }
}
