/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { MonoBrowser } from '../test/support/mono-browser';
import { MonoDriver, type ChoiceShape } from '../test/support/mono-driver';
import { LensPages } from '../test/support/lens-pages';
import type { SheetCamera } from './contact-sheet-camera';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';
import { PlacePages } from '../test/support/place-pages';
import { Rail } from '../test/support/rail';

// The first hour in a1, played by the engine's question, never by a scene expected of it (the walk had gone to
// Millholm's green and asked Bask the salter what the matter is, and broke on its first page once a1's life began
// elsewhere): set out with the life creation offers, the first way the place offers taken, the lenses where they are
// earned, the book's pages, the first person on offer talked with and a check among what can be said to them (else a
// check offered where the company stands), its outcome told; a stall's goods where there is trade; the first fight
// the ways lead to, its end and after; and the map where it is earned.
export class SheetHour {
  // A check's row, by the odds the engine words it with (ChoiceWording.chances): what a talk check is pictured by.
  static readonly check = /· (likely|an even chance|unlikely)\b/;
  private readonly visited = new Set<string>();
  private readonly talked = new Set<string>();
  constructor(readonly page: Page, readonly d: MonoDriver, readonly cam: SheetCamera) {}
  static async walk(run: SheetRun): Promise<void> {
    const { page, driver } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: '?world=a1', reduced: run.reduced });
    page.setDefaultTimeout(30000);
    const hour = new SheetHour(page, driver, SheetWalks.camera(run, page, 'hour', driver));
    // Talked where the life begins, and again in the first place the way leads to where no check was found there.
    await hour.opening();
    const checked = await hour.talk();
    await hour.town();
    await hour.book();
    if (!checked) { await hour.talk(); }
    await hour.fight();
    await hour.map();
    await page.close();
  }
  async opening(): Promise<void> {
    const { page, cam } = this;
    await cam.step('opening', 'The first place, at rest (Set out now)', async () => {
      await page.waitForSelector('[data-mode="create"]', { timeout: 120000 });
      await page.click('[data-action="start"]');
      await page.waitForSelector('[data-mode="explore"]', { timeout: 120000 });
    });
  }
  async town(): Promise<void> {
    const { page, d, cam } = this;
    await cam.step('town', 'The first way the place offers, taken', () => this.onward());
    // The lenses folded at rest into their diamond (OR-1084), taken up, where they are earned.
    if (cam.broken || !await page.locator('[data-action="lenses"]').count()) { return; }
    await cam.step('lenses', 'The lenses unfolded from their diamond', () => Rail.click(page, '[data-action="lenses"]'));
    await page.click('[data-action="lenses"]').catch(SheetHour.none);
    for (const [part, said] of [['go', 'Go… opened'], ['look', 'Look… opened'], ['wait', 'Wait… opened']] as const) {
      const mark = `.rail-mark.opens-${part}:not(:disabled)`;
      if (this.cam.broken || !await page.locator(mark).count()) { continue; }
      await cam.step(`${part}-lens`, said, () => Rail.click(page, mark));
      await d.key('Escape').catch(SheetHour.none);
    }
  }
  async book(): Promise<void> {
    const { page, d, cam } = this;
    for (const [key, name, said] of [['i', 'pack', 'The book: pack'], ['c', 'character', 'The book: character']] as const) {
      await cam.step(name, said, () => d.mode(key));
      // From the pack, a thing's entry in the encyclopedia, opened over the game (EncyclopediaOverlay), then put away.
      const entry = '.sheet-menu [data-choice^="entry:"]';
      if (key === 'i' && !cam.broken) {
        await cam.step('pack-thing', 'A thing carried, chosen from the menu', () => d.click('.sheet-list .choice-row >> nth=0'));
      }
      if (key === 'i' && !cam.broken && await page.locator(entry).count()) {
        await cam.step('encyclopedia-entry', 'The encyclopedia over the game: a thing\'s entry', async () => {
          await page.click(entry); await page.waitForSelector('.enc-overlay .enc-page');
          await page.waitForTimeout(1200);
        });
        await page.keyboard.press('Escape');
      }
      if (!cam.broken) { await page.keyboard.press('e'); await d.settle(); }
    }
  }
  // Someone on offer talked with, and a check among what can be said to them, its outcome told: each person on offer
  // in turn (three at most, none twice), each of their pages read, until one holds a check; else the first person's
  // first reply.
  // Whether a check was pictured.
  async talk(): Promise<boolean> {
    const { page, d, cam } = this;
    let first = !this.talked.size;
    for (let n = 0; n < 3; n++) {
      // Each read again after the last talk: only one the menu now holds is pressed (the boy had been listed while the
      // keeper was talked to, and stood on another page of the place's question after it).
      const held = new Set((await d.inspect()).choices.map(c => c.id));
      const who = (await d.offered()).find(c => /#talk$/.test(c.id) && !this.talked.has(c.id) && held.has(c.id));
      if (!who || cam.broken) { return false; }
      this.talked.add(who.id);
      if (!await cam.step(first ? 'talk' : `talk-${who.id.split('#')[0]!.replace(/\W+/g, '-')}`,
        `A conversation: ${who.label}`, () => d.pick(c => c.id === who.id, who.label))) { return false; }
      const asked = await this.seek(c => SheetHour.check.test(c.label));
      if (asked) {
        await cam.step('talk-check', `A check in a conversation: ${asked.label}`, () => d.pick(c => c.id === asked.id, asked.label));
        if (!cam.broken && await page.locator('[data-action="trade"]').count()) {
          await cam.step('store', "A stall's goods", () => d.click('[data-action="trade"]'));
          if (!cam.broken && await page.locator('[data-action="trade-back"]').count()) { await d.click('[data-action="trade-back"]'); }
        }
        if (!cam.broken) { await d.away().catch(SheetHour.none); }
        return true;
      }
      if (first) {
        const reply = (await d.offered()).find(c => !/#(leave|back)$/.test(c.id) && !c.disabled);
        if (reply) { await cam.step('talk-reply', `A conversation: ${reply.label}`, () => d.pick(c => c.id === reply.id, reply.label)); }
      }
      first = false;
      if (!cam.broken) { await d.away().catch(SheetHour.none); }
    }
    return false;
  }
  // The first fight the engine's leads go to, the company to act in it (the hour's walk and the core sheet's).
  async toFight(): Promise<void> {
    const { page, d } = this;
    const aim = (await d.offered()).find(c => c.id.startsWith('follow:'));
    if (aim) { await d.pick(c => c.id === aim.id, aim.label); }
    for (let n = 0; n < 20; n++) {
      // A led act that opened a conversation (the map-maker's loft) is left, as a player leaves it, to go on.
      await d.away();
      const leave = (await d.offered()).find(c => /#leave$/.test(c.id) && !c.disabled);
      if (leave) { await d.pick(c => c.id === leave.id, leave.label); }
      const offered = await d.offered(), attack = offered.find(c => /\/0:Attack$/.test(c.id) && !c.disabled);
      if (attack) {
        await d.pick(c => c.id === attack.id, attack.label);
        await page.waitForFunction(SheetHour.ours, null, { timeout: 30000 });
        return;
      }
      const led = (await d.inspect()).glance?.acts.find(a => SheetHour.leads.includes(a.why)
        && !this.visited.has(a.choice) && offered.some(c => c.id === a.choice));
      if (led) {
        this.visited.add(led.choice);
        await d.pick(c => c.id === led.choice, led.choice);
        await this.setOut();
        continue;
      }
      await this.onward();
    }
    throw new Error('no fight within a score of steps');
  }
  // A journey led to is the map's, opened on where it goes (view:map): set out on, as a player does who asked for it.
  private async setOut(): Promise<void> {
    const { page, d } = this, go = '.plan [data-action="set-out"]';
    if (!await page.locator('.field-land.board').count()) { return; }
    await page.waitForSelector('.field-land.board[data-board="ready"]', { timeout: 180000 });
    if (await page.locator(go).count()) { await MonoDriver.press(page, go); await d.settle(); }
  }
  // Someone on offer who keeps a stall, talked with until the talk offers their goods: each person on offer in turn
  // (five at most, none twice), the talk's pages turned for its trade; where no one here keeps one, the first way on,
  // once. Left in the talk, its trade on offer.
  async trader(): Promise<void> {
    const { page, d } = this;
    for (let place = 0; place < 2; place++) {
      for (let n = 0; n < 5; n++) {
        const held = new Set((await d.inspect()).choices.map(c => c.id));
        const who = (await d.offered()).find(c => /#talk$/.test(c.id) && !this.talked.has(c.id) && held.has(c.id));
        if (!who) { break; }
        this.talked.add(who.id);
        await d.pick(c => c.id === who.id, who.label);
        for (let turn = 0; turn < 6 && !await page.locator('[data-action="trade"]').count()
          && await page.locator('[data-action="more-talk"]').count(); turn++) { await d.click('[data-action="more-talk"]'); }
        if (await page.locator('[data-action="trade"]').count()) { return; }
        await d.away().catch(SheetHour.none);
      }
      await this.onward();
    }
    throw new Error('no one keeping a stall here or the first way on');
  }
  // A row on offer, the talk's pages turned (Something else…) until one holds it.
  private async seek(test: (c: ChoiceShape) => boolean): Promise<ChoiceShape | undefined> {
    for (let n = 0; n < 6; n++) {
      const found = (await this.d.offered()).find(test);
      if (found || !await this.page.locator('[data-action="more-talk"]').count()) { return found; }
      await this.d.click('[data-action="more-talk"]');
    }
    return undefined;
  }
  // The first fight the engine's leads go to: the aim taken up where one is offered, then at each place a fight row
  // on offer taken, else the row the place leads with toward the aim or deeper in, else a way not yet gone by; a
  // score of steps at most.
  async fight(): Promise<void> {
    const { page, d, cam } = this;
    const found = await cam.step('threshold', 'A fight: at its threshold', () => this.toFight());
    if (!found) { return; }
    await cam.step('fight', 'A fight: engaged, the company to act', () => d.engage());
    if (await page.locator('.moves .act.opens').count()) {
      await cam.step('fight-moves', 'A fight: a kind of move opened', () => page.locator('.moves .act.opens').first().click());
      await d.key('Escape').catch(SheetHour.none);
    }
    await cam.step('fight-end', "A fight's end", () => this.fought());
    await cam.step('after-fight', 'After the fight', () => d.pick(c => c.id === 'onward', 'go on'));
  }
  // What the place leads with that goes on: the aim's next step, a way toward it, deeper into a site, on to somewhere
  // not yet been (glance-types' Why).
  static readonly leads = ['danger', 'advance', 'bound', 'named', 'toward', 'deeper', 'onward', 'leads'];
  // The next way the engine offers, not yet gone by (the first if all have been).
  private async onward(): Promise<void> {
    const ways = (await this.d.offered()).filter(c => /^(exit|travel):/.test(c.id) && !c.disabled);
    const way = ways.find(c => !this.visited.has(c.id)) ?? ways[0];
    if (!way) { throw new Error('no way offered'); }
    this.visited.add(way.id);
    await this.d.pick(c => c.id === way.id, way.label);
  }
  // The map, where it is earned (compactification hides it until a map is found).
  async map(): Promise<void> {
    const { page, d, cam } = this;
    if (cam.broken || !await page.locator('[data-control="map-mark"]').count()) { return; }
    await cam.step('map', 'The map', async () => {
      await d.mode('m');
      await page.waitForSelector('.field-land.board[data-board="ready"]', { timeout: 180000 });
    });
    await cam.step('map-chosen', 'The map: a hex chosen, the journey offered', async () => {
      const you = (await page.locator('.board-you').boundingBox())!;
      await page.mouse.click(you.x - 20, you.y + you.height + 72);
      await page.waitForSelector('.plan [data-action="set-out"]');
    });
    await cam.step('journey', 'A journey made: the next hex', async () => {
      await MonoDriver.press(page, '.plan [data-action="set-out"]');
      await d.settle();
    });
  }
  // The fight let go on by the game's own tactics (T) until it has an outcome.
  private async fought(): Promise<void> {
    for (let guard = 0; guard < 200; guard++) {
      const state = await this.d.inspect();
      if (state.mode !== 'combat') { throw new Error('the fight ended with no outcome shown'); }
      if (state.combat?.outcome) { return; }
      if (state.combat?.ours) { await this.d.key('t'); } else { await this.page.waitForTimeout(20); }
    }
    throw new Error('the fight did not end in 200 turns');
  }
  // Gone to by the places lens, as test/safe-zone-browser goes (CN-01).
  async to(place: string): Promise<void> {
    const { page } = this;
    // The way there among the place's rows (its four, or a page after them: PlacePages), else by the places lens.
    const way = `.glance ol.led :is([data-act="travel:${place}"], [data-act^="exit:${place}"]) >> nth=0`;
    if (await PlacePages.seek(page, way, () => this.d.settle())) { await this.d.click(way); return; }
    await Rail.click(page, '.rail-mark.opens-go');
    const row = `.glance .lens :is([data-act="travel:${place}"], [data-act^="exit:${place}"]) >> nth=0`;
    await LensPages.seek(page, row);
    await this.d.click(row);
  }
  private static ours(): boolean {
    const mono = (window as unknown as { kyrieMono: { inspect(): { combat?: { ours: boolean } } } }).kyrieMono;
    return !!mono.inspect().combat?.ours;
  }
  static none(): void { /* nothing opened to put away */ }
}
