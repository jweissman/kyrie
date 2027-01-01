/// <reference lib="dom" />
import { Rail } from './rail';
import { SheetPages } from './sheet-pages';
import { PlacePages } from './place-pages';
import type { Page } from 'playwright-core';
import { LensPages } from './lens-pages';

export interface ChoiceShape { id: string; drawnAs?: string; label: string; command?: string;
  children?: number; disabled?: string }
export interface MonoInspection {
  // seed: the world's, by which a life drawn at random is played again.
  mode: string; seed?: string; place?: { id: string; name: string }; path?: { kind: string; name: string }[];
  sections: { id: string; title: string; choices: ChoiceShape[] }[];
  choices: ChoiceShape[]; selected?: string; trail: string[];
  // The engine's question at a place: the rows it asks (PlaceQuestion), a row the four draw from inside an opener too;
  // and elsewhere, those its other pages hold and what is behind them.
  asked?: ChoiceShape[]; elsewhere?: { id: string; label: string }[];
  // The thing, or the riddle, asked in place of the four, where one is (Focus.asking).
  asking?: string;
  combat?: { ours: boolean; outcome: string | null; actorName: string;
    foes: { name: string; hp: number }[]; allies?: MonoInspection['party'] };
  log: { title: string; lines: string[] }[]; party?: { name: string; hp: number }[]; pending: boolean; error: string;
  talk?: { kind: string; text: string }[];
  // At a place: what its glance leads with and rows, and which sheet draws each other choice (see Raised).
  // frontier: what the glance says stands where nothing is led (the aim's frontier), as a gold walk reads a stop.
  // risked: the row it says is the aim's way at a risk, never drawn gold.
  // continues: the act that carries the followed aim on (the gold); takes: the one that takes an aim up (HeldWay).
  glance?: { arrival: string; sight?: string;
    acts: { choice: string; why: string; marks: string[]; continues?: true; takes?: true }[]; ways: string[];
    frontier?: string; risked?: string };
  sheets?: { look: string[]; ways: string[]; more: string[] };
  armed?: string;
  // Every id the page can do now (the engine's offer as the page holds it), and the aims as the journal draws them.
  observed?: string[];
  aims?: { id: string; text: string; followed?: true; follow?: string }[];
}

// Drives the Mono client through the keyboard (and optionally the pointer) using semantic ids and labels. It never
// calls the simulation directly: every step is a real browser input event. Arrow keys only highlight a choice;
// Enter (or a click) does it.
export class MonoDriver {
  presses = 0;
  // Whether this page's company has been given every surface (Rail.earn), once, before a book or the map is opened.
  private earned = false;
  // heeds: a row that asks before it is done is left asking, for a player to read and press again (OR-14269).
  constructor(readonly page: Page, readonly pointer = false, readonly heeds = false) {}
  inspect(): Promise<MonoInspection> {
    return this.page.evaluate(() =>
      (window as unknown as { kyrieMono: { inspect(): MonoInspection } }).kyrieMono.inspect());
  }
  // A control taken by the keys as a player at a keyboard takes it: focused, and Enter pressed once (nothing is held,
  // OR-185; this had held the key down while the page's ring filled); or, where the engine says the choice is held
  // (data-press, OR-1975: a consequential choice of creation), Enter held down past the hold's time and let up.
  static async enter(page: Page, selector: string) {
    const at = page.locator(selector).first();
    await at.focus();
    if (await at.getAttribute('data-press') !== 'hold') { await page.keyboard.press('Enter'); return; }
    await page.keyboard.down('Enter');
    await page.waitForTimeout(await MonoDriver.holds(at));
    await page.keyboard.up('Enter');
  }
  // Longer than the hold the engine asks of the control (its --hold: Presses.ms, or the long one that makes a life,
  // Presses.long), as a player holds it.
  static readonly held = 900;
  static async holds(at: ReturnType<Page['locator']>): Promise<number> {
    const ms = parseInt(await at.evaluate(e => getComputedStyle(e).getPropertyValue('--hold')), 10);
    return Math.max(MonoDriver.held, (Number.isFinite(ms) ? ms : 0) + 250);
  }
  // A control held by a finger past the hold's time (a touch's long press), where it is held; else tapped.
  static async hold(page: Page, selector: string) {
    const at = page.locator(selector).first();
    await at.evaluate(e => e.scrollIntoView({ block: 'center' }));
    const b = (await at.boundingBox())!;
    if (page.context().browser()?.browserType().name() !== 'chromium') { return MonoDriver.pointed(page, at, b); }
    const cdp = await page.context().newCDPSession(page);
    const point = [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point });
    await page.waitForTimeout(await MonoDriver.holds(at));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();
  }
  // The same long press where there is no CDP (WebKit's lane, OR-9664): a touch's pointer events on the control, as a
  // finger's arrive, then the click that follows its lift.
  private static async pointed(page: Page, at: ReturnType<Page['locator']>, b: { x: number; y: number; width: number;
    height: number }) {
    const point = { pointerType: 'touch', isPrimary: true, button: 0, clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 };
    await at.dispatchEvent('pointerdown', { ...point, buttons: 1 });
    await page.waitForTimeout(await MonoDriver.holds(at));
    await at.dispatchEvent('pointerup', { ...point, buttons: 0 });
    await at.dispatchEvent('click', point);
  }
  private static none(): void { /* nothing to put away */ }
  // A control pressed as a player would: clicked, once (a journey had been held, OR-111, until OR-185); held past the
  // hold's time where the engine says the choice is held (data-press, OR-1975).
  static async press(page: Page, selector: string) {
    const held = await page.locator(selector).first().getAttribute('data-press') === 'hold';
    await page.click(selector, held ? { delay: MonoDriver.held } : {});
  }
  async key(key: string) { this.presses++; await this.page.keyboard.press(key); await this.settle(); }
  // The page at rest: the engine has answered, and a round of a fight is played to its end (FightPlay).
  async settle() {
    await this.page.waitForFunction(() => !(window as unknown as { kyrieMono: { inspect(): { pending: boolean } } })
      .kyrieMono.inspect().pending && !document.querySelector('.fight.playing'), null, { timeout: 60000 });
  }
  // What the page draws to be chosen, where a selector found nothing: each choice by its id, place in the menu and
  // whether it is seen, with the stage's mode.
  static async missing(page: Page, selector: string): Promise<string> {
    const drawn = await page.locator('[data-choice]').evaluateAll(es => es.map(e => {
      const h = e as HTMLElement;
      return `${h.dataset.choice}@${h.dataset.index ?? '-'}${h.offsetParent ? '' : ' (hidden)'}`;
    }));
    const mode = await page.locator('[data-mode]').first().getAttribute('data-mode').catch(() => '?');
    // And the stage itself where nothing is drawn to be chosen: whether it waits on the engine, and what it shows.
    const stage = await page.locator('.stage').first().evaluate(e => `${e.getAttribute('aria-busy') ? 'busy ' : ''}`
      + `${(e.querySelector('.intentions') as HTMLElement | null)?.innerHTML.slice(0, 1600) ?? '(no intentions)'}`)
      .catch(() => '(no stage)');
    return `Nothing drawn for ${selector} (mode ${mode}); drawn: ${drawn.join(' | ')}; stage: ${stage}`;
  }
  // A phone is touched: a tap, which leaves no pointer hovering where it was, made as a finger would, once what it
  // is aimed at has been scrolled to the middle of the screen and has stopped moving.
  async click(selector: string) {
    this.presses++;
    // A card among the rest of a creation step's deck is one quiet word away, as a player finds it.
    if (!await this.page.locator(selector).count() && await this.page.locator('[data-action="more-cards"]').count()) {
      await this.page.click('[data-action="more-cards"]');
    }
    // Composed creation pages its rows and cards four at a time (More…, round): turned until the choice is in view.
    for (let p = 0; p < 6 && !await this.page.locator(selector).count()
      && await this.page.locator('[data-option="more"]').count(); p++) { await this.page.click('[data-option="more"]'); }
    // A lens or the map is behind the menu's mark (OR-13798): it is opened first, as a player opens it, and put away.
    await Rail.earned(this.page, selector);
    const opened = await Rail.reach(this.page, selector, !!this.pointer);
    // Not drawn at all: said with what is drawn, so that a walk stopped tells why (OR-8924: the pinch-bar's row, among
    // the choices, had been waited on for eight seconds and said nothing of the page).
    const there = await this.page.locator(selector).first().waitFor({ state: 'attached' }).then(() => true, () => false);
    if (!there) { throw new Error(await MonoDriver.missing(this.page, selector)); }
    const held = await this.page.locator(selector).first().getAttribute('data-press') === 'hold';
    if (this.pointer) {
      await this.page.locator(selector).first().evaluate(e => e.scrollIntoView({ block: 'center' }));
      await this.still();
      if (held) { await MonoDriver.hold(this.page, selector); } else { await MonoDriver.tapWords(this.page, selector); }
    } else if (held) { await MonoDriver.enter(this.page, selector); } else { await this.page.click(selector); }
    if (opened) { await Rail.aside(this.page, false, !!this.pointer); }
    await this.settle();
  }
  // A finger on a row's words, near its start, as a player taps what it says: a row's second-look mark stands in its
  // flow just after its words (30e978003, OR-8485), and a tap at a short row's middle had come down on the mark and
  // opened the look, never the act (the nightly of 18 December: Half the Hive, the Long Man and the riddle at 390).
  static async tapWords(page: Page, selector: string) {
    const row = page.locator(selector).first(), box = await row.boundingBox();
    if (!box) { await page.tap(selector); return; }
    await row.tap({ position: { x: Math.min(28, box.width / 2), y: box.height / 2 } });
  }
  still() {
    return this.page.waitForFunction(() => new Promise<boolean>(done => {
      const pages = [document.getElementById('page'), document.querySelector('.book')], tops = pages.map(p => p?.scrollTop);
      requestAnimationFrame(() => requestAnimationFrame(() => done(pages.every((p, i) => p?.scrollTop === tops[i]))));
    }), null, { timeout: 10000 });
  }
  // Into the place the company stands in, from the map, where play has begun on it or open country raised it: what a
  // player does before anything else there.
  async enter() {
    if (await this.page.locator('[data-action="put-away-map"]').count()) { await this.click('[data-action="put-away-map"]'); }
  }
  // The place told whole: at rest it always is (the owner, 5 November, late), so only what is opened over it is put
  // away.
  async lookAbout() {
    const shut = '[data-action="explore-shut"]';
    if (await this.page.locator(shut).count()) { await this.click(shut); }
  }
  // A choice touched where it is on show, as a finger would: on the sheet raised over a place when it is there; else
  // on the place's glance, the sheet put away first; else the sheet that holds it raised first (Look about, Every way
  // or More: see Raised), or, where there are no such sheets (a road), every way. Out in the wild, on the world map,
  // the hex the company stands in is entered first (nothing is done in a hex from the map).
  async tap(index: number) {
    const choice = `[data-action="choice"][data-index="${index}"]`, sheet = '.intentions :is([aria-modal="true"], .explorer)';
    // The first of them on show: someone led with is offered by their likeness and among the acts both (the owner, 12
    // November), one choice in two places.
    const raised = `${sheet} ${choice} >> visible=true >> nth=0`, shown = `.intentions ${choice} >> visible=true >> nth=0`;
    const has = async (s: string) => (await this.page.locator(s).count()) > 0;
    if (await has(raised)) { await this.click(raised); return; }
    // The way the company came is the last of the four, under a row of its own (WayBack: place:came), by the same act.
    const { choices, asked } = await this.inspect(), does = choices[index]?.command;
    if (does && !await has(shown) && asked?.some(c => c.id === PlacePages.came && c.command === does)) {
      await this.pressAsked(PlacePages.came); return;
    }
    // In a conversation, what is not among the few things salient is under Something else.
    await PlacePages.talk(this, this.page, shown);
    // At a place at rest, what is not among its four is on a page after them, turned by Something else… (OR-1490).
    if (!await has(shown) && await this.turns()) {
      await PlacePages.seek(this.page, shown, () => this.settle());
      if (await has(shown)) { await this.click(shown); return; }
    }
    // Out in the wild, on the world map, the hex the company stands in is entered first.
    if (!await has(shown) && await has('[data-action="put-away-map"]')) { await this.click('[data-action="put-away-map"]'); }
    // An explorer (or an old sheet) up that does not hold it is put away, and the place at rest looked at again.
    if (await has(sheet)) { await this.click(`${sheet} :is(.sheet-shut, [data-action="explore-shut"])`); }
    if (await has(shown)) { await this.click(shown); return; }
    // A place at rest draws only who is here, what is pressing and searching: a way is gone by from Go… (chosen there,
    // then gone), a thing's acts are in its pane under Look…, waiting under Wait….
    if (await this.opened(index, raised)) { return; }
    // The company's own rows (a second light in the dark, a wait) under Yourself.
    if (await PlacePages.yours(this.page, shown, () => this.settle())) { await this.click(shown); return; }
    // Where there is no explorer (a road, a book), the old sheets that hold it, or every way.
    const state = await this.inspect(), id = state.choices[index]?.id ?? '';
    const glanced = !!state.glance && [...state.glance.acts.map(a => a.choice), ...state.glance.ways].includes(id);
    const holder = state.sheets && !glanced ? (['look', 'ways', 'more'] as const).find(k => state.sheets![k].includes(id))
      : undefined;
    const opener = holder && { look: '[data-action="look-about"]', ways: '.all-ways', more: '[data-action="more"]' }[holder];
    if (opener && await has(opener)) { await this.click(opener); }
    else if (!await has(shown) && await has('.all-ways')) { await this.click('.all-ways'); }
    await this.click(await has(raised) ? raised : shown)
      .catch((e: Error) => { throw MonoDriver.unfound(e, id, state); });
  }
  // Whether there is a page to turn to from here: a control of the question's, a kind folded into a page of its own
  // (Face…), the person lens on the rail, or a lens left on, whose rows stand in place of the four.
  private async turns(): Promise<boolean> { return await this.page.locator(`${PlacePages.turn}, ${Rail.away}`).count() > 0; }
  // A row sought on every page and lens and drawn on none, said with what the engine offered there.
  private static unfound(e: Error, id: string, at: MonoInspection): Error {
    return new Error(`${id} at ${at.place?.name ?? '?'}, sought and not drawn (offered ${at.choices.map(c => c.id).join(' | ')}; `
      + `asked ${(at.asked ?? []).map(c => c.id).join(' | ')}): ${e.message}`);
  }
  // Who is here, shown: the talk lens turned on where it is off (see SceneRail.Talk).
  // Who is here is drawn, their likenesses over the picture, while the talk lens is on (WorldStage.Portraits), and the
  // lenses are earned (OR-1245): a spec that talks by a likeness stands on the earned stage, as one that opens a lens.
  // Where nobody is here the menu has no row for it, and there is nobody to show.
  async talk() {
    if (!await this.page.locator('#page.talking').count() && await Rail.offers(this.page, '.opens-talk')) { await this.click('.opens-talk'); }
  }
  // A choice found in what a place at rest opens: the way chosen in Go… and gone by; the thing whose pane holds it in
  // Look…; or Wait….
  private async opened(index: number, raised: string): Promise<boolean> {
    const has = async (s: string) => (await this.page.locator(s).count()) > 0;
    const shut = '.intentions .explorer [data-action="explore-shut"]';
    // What is done about someone or something on the picture is done from its own page, opened by its likeness.
    const id = (await this.inspect()).choices[index]?.id ?? '', subject = id.split(/[/#]/)[0] ?? '';
    // One who only says why at a touch (WorldStage.Still) opens no page.
    const likeness = `.surface .portraits [data-subject="${subject}"] .portrait:not(.still)`;
    // At a place at rest only: in a conversation the likeness is the one already turned to.
    const resting = (await this.inspect()).mode === 'explore';
    if (subject && resting) { await this.talk(); }
    if (subject && resting && await has(likeness)) {
      await this.click(likeness);
      // Turning to someone is the whole of a choice to talk to them: the same id inside the conversation is its first
      // question (see Promoted.inside), which is not asked for them.
      if (/#talk$/.test(id) && (await this.inspect()).mode === 'talk') { return true; }
      // Its page is a menu of its own: the choice is found there by what it is, not where it was.
      const shown = `.intentions [data-action="choice"][data-choice="${id}"] >> visible=true`;
      if (await has(shown)) { await this.click(shown); return true; }
    }
    for (const part of ['go', 'look', 'wait'] as const) {
      // The place's own Look… (a find led with has a touch of its own before it, opening the same: GlanceStage.found).
      // One shut, with nothing in it (see SceneRail), is passed over, as a player passes it.
      const opener = `.opens-${part}:not([disabled]) >> nth=-1`;
      if (!await Rail.has(this.page, opener)) { continue; }
      await this.click(opener);
      // A lens in the scene (CN-01): the act among its four, or among the rest unfolded beneath; a place in another
      // quarter of the town by its walk there or its way in. Not in this lens, it is put away.
      if (await has('.glance .lens')) {
        if (await this.lensed(id, part)) { return true; }
        await this.click(opener);
        continue;
      }
      // Waiting, opened, is Wait… itself: its lengths are what it shows, each a flat row (PB-02), done by its own
      // touch; an opener of lengths, where one is still offered, is open already.
      if (part === 'wait' && await has(`.pastime [data-choice="${id}"]`)) {
        await this.click(`.pastime [data-choice="${id}"]`);
        return true;
      }
      if (part === 'wait' && (await this.inspect()).choices.find(c => c.id === id)?.children
        && await has('.pastime .pt-length')) { return true; }
      if (part === 'go' && await has(`[data-pick-index="${index}"]`)) {
        await this.goBy(`[data-pick-index="${index}"]`);
        return true;
      }
      // A place in another quarter of the town is gone to by that quarter (its row says what it holds), then from
      // there, as a player finds it.
      const dest = id.replace(/^(travel|exit):/, '').split('/')[0] ?? '';
      if (part === 'go' && dest && await has(`.wayfinder [data-holds~="${dest}"]`)) {
        await this.goBy(`.wayfinder [data-holds~="${dest}"]`);
        if ((await this.inspect()).place?.id === dest) { return true; }
        await this.click(opener);
        const row = `.wayfinder :is([data-pick="exit:${dest}"], [data-pick^="exit:${dest}/"], [data-pick="travel:${dest}"])`;
        if (await has(row)) { await this.goBy(row); return true; }
      }
      if (await has(raised)) { await this.click(raised); return true; }
      // Turning to a thing is choosing it among what is at hand: its pane is its own view.
      const thing = /^(.+)#look$/.exec((await this.inspect()).choices[index]?.id ?? '')?.[1];
      if (part === 'look' && thing && await has(`.ah-row[data-pick="${thing}"]`)) {
        await this.click(`.ah-row[data-pick="${thing}"]`);
        return true;
      }
      if (part === 'look') {
        for (const row of await this.page.locator('.ah-row').all()) {
          await row.click();
          if (await has(raised)) { await this.click(raised); return true; }
        }
      }
      await this.click(shut);
    }
    return false;
  }
  // An act in a lens in the scene (CN-01), as a player finds it: the lens turned on at the rail, its rest unfolded, the
  // act by its words, under a thing's or someone's name where one is given (or naming it, among the four).
  async inLens(part: 'go' | 'look' | 'wait', act: RegExp | string, under?: RegExp) {
    const lens = { go: 'places', look: 'things', wait: 'time' }[part];
    const has = async (q: string) => (await this.page.locator(q).count()) > 0;
    if (!await has(`.glance .lens[data-lens="${lens}"]`)) { await this.click(`.opens-${part}:not([disabled]) >> nth=-1`); }
    const rows = this.page.locator('.glance .lens [data-act]');
    await LensPages.seek(this.page, () => rows.filter({ hasText: act }));
    const grouped = under ? this.page.locator('.glance .lens .lens-group', { hasText: under }).locator('[data-act]', { hasText: act })
      : rows.filter({ hasText: act });
    const named = rows.filter({ hasText: under ?? act }).filter({ hasText: act });
    return (under && !await grouped.count() ? named : grouped).first();
  }
  // Found in the lens turned on (see GlanceStage.Lens) and done: true when done. Waiting is the time lens itself.
  private async lensed(id: string, part: string): Promise<boolean> {
    const has = async (q: string) => (await this.page.locator(q).count()) > 0;
    // An opener the lens draws by what it opens (Lensed.leaves) is open already: its acts are the menu's.
    if (await has(`.glance .lens .lens-opened[data-subject]`) && (await this.inspect()).trail.includes(id)) { return true; }
    if (part === 'wait' && (await this.inspect()).choices.find(c => c.id === id)?.children) { return true; }
    const dest = id.replace(/^(travel|exit):/, '').split(/[/#]/)[0] ?? '';
    const ways = /^(travel|exit):/.test(id) ? `, [data-act="travel:${dest}"], [data-act^="exit:${dest}"]` : '';
    const row = `.glance .lens :is([data-choice="${id}"], [data-act="${id}"]${ways}) >> nth=0`;
    await LensPages.seek(this.page, row);
    if (!await has(row)) { return false; }
    await this.click(row);
    return true;
  }
  // A way in Go… is gone by at a click (the owner's play of 7 November); one that asks first who of the company goes
  // first is gone by the first of them, beside it.
  async goBy(row: string) {
    const before = (await this.inspect()).place?.id;
    await this.click(row);
    if ((await this.inspect()).place?.id === before && await this.page.locator('.wf-go').count()) {
      await this.click('.wf-go');
    }
  }
  // A row done by its id as a player reaches it, whatever holds it (GR-24: a page cold play had stopped measuring the
  // game where its driver could not reach a control): the map opened by its key; a journey the engine leads set out
  // on from the map, by its own rows (Travel to, Go on, held); an aim followed by its own row; anything else as pick
  // finds it, in the lens or the view that draws it. Said how it was done: on the page, on the map, or, where no
  // control a player has was found for something the page can do, by the page's own automation (kyrieMono.act), so
  // the play goes on and the gap is counted, not lost.
  async act(id: string): Promise<'page' | 'map' | 'fallback'> {
    if (id === MonoDriver.map) {
      if (!await this.mapped()) { await this.key('m'); }
      return 'page';
    }
    const state = await this.inspect(), on = state.choices.some(c => c.id === id);
    if (id.startsWith('travel:') && !on && await this.journey(id)) { return 'map'; }
    const row = this.page.locator(`[data-choice="${id}"] >> visible=true`).first();
    if (id.startsWith('follow:') && !on && await row.count()) { await row.click(); await this.settle(); return 'page'; }
    // A row the menu draws that is not among the choices as listed (a find led with, drawn as its own act: OR-1850) is
    // touched where it is drawn. So is every row of a fight's hand, whatever it does: at a fight's threshold the keys
    // light no choice, and Flee, drawn there, had been given up for the automation below (OR-14104).
    // So is a row that turns a lens, or a page of the place's question (More…, Leave it for now): sought as an act, the
    // lens had been put away and opened again at its first page, and More… seemed to do nothing (OR-14178).
    const own = !!state.combat || /^(lens|place|talk|trade):/.test(id);
    const drawn = `.intentions ${own ? '' : '[data-action="choice"]'}[data-choice="${id}"] >> visible=true >> nth=0`;
    const here = !!await this.page.locator(drawn).count(); if ((!on || own) && here) { return this.touched(drawn, id); }
    // On another page of the place's question, or behind a row of one that asks (OR-14061); never where it is drawn
    // already, which turning the pages back had put away (the discs of a stone box: OR-14269).
    const behind = !here && state.elsewhere?.some(r => r.id === id) && await PlacePages.behind(this, id);
    if (behind) { return this.touched(behind, id); }
    // Out of a thing asked in place of the four first, for an act it does not hold (OR-8669, OR-8924).
    if (state.asking && !await this.page.locator(`.intentions [data-choice="${id}"]`).count()) { await this.away(); }
    // A thing whose few acts the four draw flat, each its own row in its own words (GlanceStage.flat: the pinch-bar the
    // badger's scrapings turn up, its look among the choices and "Collect an old miner's pinch-bar" drawn in its place,
    // OR-8924): its one act drawn is pressed where the thing's own row is not.
    const flat = await this.flat(state, id);
    if (flat) { return this.touched(flat, id); }
    try { if (!await PlacePages.spread(this, id)) { await this.pick(c => c.id === id, id); } return 'page'; } catch (e) {
      // Behind a row of the page shown, whose others are not among those listed elsewhere (what is in a box in view).
      const kept = state.asked && await PlacePages.behind(this, id); if (kept) { return this.touched(kept, id); }
      // Why no control a player has was found, kept for the walk that asked to say (OR-8924).
      this.fellBack = (e as Error).message.slice(0, 2400);
      const command = MonoDriver.command(state, id);
      // Never in a fight, whose turn waits on a choice of its own: the act was done to nobody, and nothing was said.
      if (!command || state.combat) { throw e; }
      // A talk left by Escape is waited for: the page drops what is asked while it is (an aim taken up from a talk).
      await this.page.keyboard.press('Escape').catch(MonoDriver.none); await this.settle();
      await this.page.evaluate(([c, said]) => (window as unknown as { kyrieMono: { act(c: string, s: string): void } })
        .kyrieMono.act(c!, said!), [command, MonoDriver.label(state, id)]);
      await this.settle();
      return 'fallback';
    }
  }
  // A row clicked, and again where it asks before it is done (a fight that could be lost: Grave), as pick does (heeds).
  private async touched(row: string, id: string): Promise<'page'> {
    await this.click(row); if (!this.heeds && await this.asks(row, id)) { await this.click(row); } return 'page';
  }
  // Whether the map is up: the map's view, or the map raised over the stage (its menu drawn).
  private async mapped(): Promise<boolean> {
    return (await this.inspect()).mode === 'map' || await this.page.locator('.map-menu').count() > 0;
  }
  // The one row drawn flat for a thing's look not drawn itself (see act), or none.
  private async flat(state: MonoInspection, id: string): Promise<string | undefined> {
    const thing = /^(.+)#look$/.exec(id)?.[1], index = state.choices.findIndex(c => c.id === id);
    if (!thing || index < 0) { return undefined; }
    const at = `.intentions :is([data-action="choice"][data-index="${index}"], [data-choice="${id}"]) >> visible=true`;
    if (await this.page.locator(at).count()) { return undefined; }
    const kids = this.page.locator(`.intentions [data-action="choice"][data-choice^="${thing}/"] >> visible=true`);
    if (await kids.count() !== 1) { return undefined; }
    const kid = await kids.first().getAttribute('data-choice');
    return kid ? `.intentions [data-action="choice"][data-choice="${kid}"] >> visible=true >> nth=0` : undefined;
  }
  // Why the last act fell back on the page's own automation (see act).
  fellBack = '';
  static readonly map = 'view:map';
  // What the page would do for an id, where it can do it: the row's command, or the id itself where it is one.
  private static command(state: MonoInspection, id: string): string | undefined {
    const row = [...state.choices, ...state.sections.flatMap(x => x.choices)].find(c => c.id === id);
    const observed = state.observed ?? [];
    return row?.command ?? (observed.includes(id) && /^(travel|follow|exit):/.test(id) ? id : undefined);
  }
  private static label(state: MonoInspection, id: string): string {
    return [...state.choices, ...state.sections.flatMap(x => x.choices)].find(c => c.id === id)?.label ?? id;
  }
  // A journey set out on from the map, as a player does: the map opened (M), the place gone to among its rows (one
  // close by entered at a touch; one viewed first, then Travel to, held), or the way on (Go on, held); then the place
  // come to entered. False where the map does not row it.
  async journey(id: string): Promise<boolean> {
    const has = async (q: string) => (await this.page.locator(q).count()) > 0;
    // Raised over the stage in a country of hexes, the map leaves the view here (ReaderApp.show): known open by
    // its menu: M again would put it away.
    if (!await this.mapped()) { await this.key('m'); }
    const road = `[data-action="map-road"][data-choice="${id}"]`, view = `[data-action="map-view"][data-choice="${id}"]`;
    const go = `[data-action="set-out"][data-choice="${id}"]`, on = '[data-action="go-on"]';
    // The map's places a page at a time (More places…, OR-152), turned until the place is among them, or round.
    const more = '[data-action="more-places"]';
    for (let p = 0; p < 24 && !await has(road) && !await has(view) && await has(more); p++) {
      await this.page.click(more); await this.settle();
    }
    if (await has(road)) { await this.click(road); } else {
      if (await has(view)) { await this.click(view); }
      if (await has(go)) { await MonoDriver.press(this.page, go); } else if (await has(on)) {
        await MonoDriver.press(this.page, on);
      } else { await this.key('Escape'); return false; }
    }
    await this.settle();
    // A journey that asks first has not begun: the map is left up, where it asks.
    if (!this.heeds || !(await this.inspect()).armed) { await this.enter(); }
    return true;
  }
  // Does a choice on show, found by a predicate; arrows bring the highlight to it, then Enter does it.
  // A choice that asks again before it is done (what cannot be undone, a fight that could be lost) is chosen again,
  // as a player who has read what it risks.
  async pick(test: (c: ChoiceShape) => boolean, what: string) {
    let state = await this.inspect(), index = state.choices.findIndex(test);
    // One of the fight's own moves, asked for at its threshold: engaged first, as a player must (OR-10899).
    if (index >= 0 && state.combat && !await this.page.locator(
      `.fight.threshold [data-choice="${state.choices[index]!.id.replace(/["\\]/g, '\\$&')}"]`).count()) { await this.engage(); }
    // Each page of a talk read as it is turned to (Something else…), till the first comes round again. What is bought
    // or had for coin is in the trading, opened after them as a player opens it: a keeper's Trade stands on the talk's
    // first page (OR-12758), and what is asked of them had been looked for among the wares.
    for (const read = new Set<string>(); index < 0 && await this.page.locator('[data-action="more-talk"]').count();) {
      const page = state.choices.map(c => c.id).join('|');
      if (read.has(page)) { break; }
      read.add(page); await this.click('[data-action="more-talk"]'); await this.settle();
      state = await this.inspect(); index = state.choices.findIndex(test);
    }
    // It is on the second page or the third where a keeper has more to say than to sell.
    if (index < 0) { await PlacePages.talk(this, this.page, '[data-action="trade"]'); }
    if (index < 0 && (await this.page.locator('[data-action="trade"]').count()) > 0) {
      await this.click('[data-action="trade"]');
      state = await this.inspect(); index = state.choices.findIndex(test);
    }
    // A row of the engine's question the menu's own list does not hold (an act the four draw from inside the thing it
    // is about, once looked at): pressed where it is drawn, by its id. What the page draws first: a thing's one act is
    // the place question's row under the thing's id (OR-2080), drawn by the act's own id where the four lead with it
    // (the ox's Take, OR-8715), so the question's row is pressed only where nothing drawn is it.
    const asked = index < 0 ? [...await this.within(), ...state.asked ?? []].find(test) : undefined;
    if (asked) {
      await this.pressAsked(asked.id);
      if (!this.heeds && await this.asks(`.intentions [data-choice="${asked.id.replace(/["\\]/g, '\\$&')}"] >> visible=true >> nth=0`,
        asked.id)) { await this.pressAsked(asked.id); }
      return;
    }
    if (index < 0) { throw new Error(`No choice ${what}: ${state.choices.map(c => `${c.id} "${c.label}"`).join(' | ')}`); }
    for (let again = 0; again < (this.heeds ? 1 : 2); again++) {
      if (this.pointer || !await this.keyed(state, index)) { await this.tap(index); }
      if ((await this.inspect()).armed !== state.choices[index]!.id) { return; }
    }
  }
  // Every row on offer, as the engine names it: the menu's, its sections', the place's question's and the acts drawn
  // from inside what was looked at.
  async offered(): Promise<ChoiceShape[]> {
    const s = await this.inspect();
    return [...s.choices, ...s.sections.flatMap(x => x.choices), ...s.asked ?? [], ...await this.within()];
  }
  // The acts drawn from inside what was looked at (the things lens's rows, a thing's acts after its look), each by its
  // engine id, `<subject>/<n>:<act>`, whose last part is the act's own words as the engine names it.
  private async within(): Promise<ChoiceShape[]> {
    const ids = await this.page.locator('.intentions [data-choice]').evaluateAll(es =>
      es.map(e => (e as HTMLElement).dataset.choice ?? ''));
    return ids.filter(id => /\/\d+:/.test(id)).map(id => ({ id, label: id.replace(/^.*\/\d+:/, '') }));
  }
  // Whether a row pressed once is armed, asking before it is done (Grave: the session's, OR-2802): said so where it is
  // drawn, or the menu's own choice armed.
  private async asks(drawn: string, id: string): Promise<boolean> {
    return (await this.inspect()).armed === id || (await this.page.locator(drawn).locator('.grave-said').count()) > 0;
  }
  // A row of the engine's question pressed where the page draws it, its pages turned by Something else… to it.
  private async pressAsked(id: string) {
    const drawn = `.intentions [data-choice="${id.replace(/["\\]/g, '\\$&')}"] >> visible=true >> nth=0`;
    if (!await this.page.locator(drawn).count() && await this.turns()) {
      await PlacePages.seek(this.page, drawn, () => this.settle());
    }
    await this.click(drawn);
    await this.settle();
  }
  // A choice done by the keys, as a player at a keyboard does it: where the arrows reach it (on the page; at a place at
  // rest, what is drawn there; a way, in Go…, opened by G), the arrows brought to it and Enter. False where the keys
  // reach it only through a pane chosen first (a thing at hand), for a touch to do.
  private async keyed(state: Awaited<ReturnType<MonoDriver['inspect']>>, index: number): Promise<boolean> {
    const id = state.choices[index]!.id, has = async (s: string) => (await this.page.locator(s).count()) > 0;
    // What is opened over the place that does not hold it is put away first, as a player would.
    const modal = '.intentions [aria-modal="true"]';
    if (await has(modal) && !await has(`${modal} [data-choice="${id}"], ${modal} [data-pick="${id}"]`)) {
      await this.key('Escape');
    }
    const rest = state.glance && !await has(modal);
    if (rest && !await has(`.intentions [data-choice="${id}"]`)) {
      if (!await Rail.has(this.page, '.rail-mark.opens-go')) { return false; }
      // The places lens, its rest unfolded where the way is not among its four. Left on from the place before
      // (LensHeld), it is open already: G would put it away, and Escape with nothing left on opens the game's page.
      const on = Rail.on('go');
      if (!await has(on)) { await this.key('g'); }
      await LensPages.seek(this.page, `:is([data-pick="${id}"], .lens [data-act="${id}"])`);
      if (!await has(`:is([data-pick="${id}"], .lens [data-act="${id}"])`)) {
        if (await has(on)) { await this.key('Escape'); }
        return false;
      }
    }
    for (let i = 0; i <= state.choices.length && (await this.inspect()).selected !== id; i++) { await this.key('ArrowDown'); }
    if ((await this.inspect()).selected !== id) { return false; }
    // Enter, once, whatever the act (a journey and a night's rest had been held: OR-185); held past its time where
    // the engine says the row is held (Press: the oubliette's shelter, its last match held long, OR-7921).
    const row = `.intentions [data-choice="${id.replace(/["\\]/g, '\\$&')}"] >> visible=true`;
    if (await has(row) && await this.page.locator(row).first().getAttribute('data-press') === 'hold') {
      this.presses++; await MonoDriver.enter(this.page, row); await this.settle(); return true;
    }
    await this.key('Enter');
    return true;
  }
  // A choice about a subject (its id, or the id without the installation prefix), by the start of its label; then
  // any further labels pick from the list it opens. A subject with several things to do is one choice that opens them
  // ("Speak with Wren"); it is opened first when the label wanted is inside it.
  async do(subject: string, ...labels: string[]) {
    const [first] = labels;
    if (!(await this.inspect()).choices.some(c => this.about(c.id, subject))) { await this.away(); }
    const rest = labels.slice(1), state = await this.inspect();
    const direct = state.choices.find(c => this.about(c.id, subject) && (!first || c.label.startsWith(first)));
    // Else the one choice that opens them: a list of its own, or the talk with them ("Talk to Wren" is one row, and
    // what can be said to them the talk's own rows once it is open: OR-1451), found among the engine's rows.
    const opener = direct ? undefined : state.choices.find(c => this.about(c.id, subject) && c.children)
      ?? (first ? state.choices.find(c => this.about(c.id, subject) && MonoDriver.talks(c)) : undefined);
    if (opener) { await this.pick(c => c.id === opener.id, `${subject} (open)`); }
    const talking = !!opener && MonoDriver.talks(opener) && (await this.inspect()).mode === 'talk';
    await this.pick(c => (talking || this.about(c.id, subject)) && (!first || c.label.startsWith(first)),
      `${subject} ${first ?? ''}`);
    await this.choose(...rest);
  }
  // A question promoted under its own words in place of the speaker's Talk row. Read the answer to the end.
  async askAtPlace(label: string) {
    const row = this.page.locator('ol.led [data-act]:visible', { hasText: label }).first();
    await row.click();
    await this.settle();
    const more = this.page.locator('[data-choice]:visible', { hasText: /to go on/i }).first();
    for (let n = 0; n < 8 && await more.count(); n++) {
      await more.click();
      await this.settle();
    }
  }
  // Labels picked in order from whatever list is on show.
  async choose(...labels: string[]) {
    for (const label of labels) { await this.pick(c => c.label === label || c.label.startsWith(label), label); }
  }
  // The way to a destination (its id, or the id without the installation prefix); with a label, one of several
  // things to do at that way (open a door, risk a pit).
  // A road out is folded under "Roads out" where there are ways about the place: opened first when the way is in it.
  async go(destination: string, label?: string) {
    await this.away();
    const wanted = (c: ChoiceShape) => this.way(c.id, destination)
      && (!label || c.label.toLowerCase().includes(label.toLowerCase()));
    const state = await this.inspect();
    if (!state.choices.some(wanted)) { throw new Error(`No way to ${destination} among ${state.choices.map(c => c.label).join(' | ')}`); }
    await this.pick(wanted, `way to ${destination}`);
  }
  // Back out of a list that is open (a conversation, a thing's uses) to everything there is to do.
  async back() {
    // A sheet's way back is the last row of its menu (SheetMenu, OR-8545); a page's of the engine's, its Back's.
    let button: string | undefined;
    for (const s of ['[data-action="back"]', '.sheet-menu [data-choice="sheet:back"]']) {
      if (await this.page.locator(s).count()) { button = s; }
    }
    if (button && this.pointer) { await this.click(button); return; }
    // A conversation has no × (its leave is its last row): Escape turns away from it, as from anything opened.
    if (button || this.turned(await this.inspect())) { await this.key('Escape'); }
  }
  // Out of a sheet (the character, the notes) to the scene, page by page as its Back row goes (SheetPage.back): what
  // they carry, opened by I, is a page of the character's.
  async shut() {
    for (let i = 0; i < 4 && ['party', 'journal'].includes((await this.inspect()).mode); i++) { await this.back(); }
  }
  // Out of a conversation or a thing looked at, back to the place: taking leave, or turning away.
  async away() {
    for (let i = 0; i < 3 && this.turned(await this.inspect()); i++) { await this.back(); }
  }
  // Whether attention is turned from the place: to someone talked to, or a thing asked in place of the four.
  private turned(s: { mode: string; asking?: string }): boolean { return s.mode === 'talk' || !!s.asking; }
  // A book opened as a player would: by its key, or, by pointer, from the book in the corner and then its tab.
  async mode(key: string) {
    // The map and the journal's pages are earned (OR-1245): a spec that opens one stands on the earned stage.
    if ('mjh'.includes(key) && !this.earned) { await Rail.earn(this.page); this.earned = true; }
    if (!this.pointer) { await this.key(key); return; }
    // The map is the whole screen, closed by its own cross (Mission 18).
    const shut = '.field-map [data-action="close"]';
    if (key === 'm' && await this.page.locator(shut).count()) { await this.click(shut); return; }
    // The map by its mark on the rail, once earned (SceneRail.MapMark), or the book's tab.
    const tab = key === 'm' ? ':is([data-action="mode"][data-view="map"], [data-action="mode"][data-key="m"])'
      : `[data-action="mode"][data-key="${key}"]`;
    // The map is no page of the book: from the book, back to the scene and its rail (the owner, 11 November).
    if (key === 'm' && !await this.page.locator(tab).count()) {
      for (let i = 0; i < 4 && await this.page.locator('.sheet-menu').count(); i++) { await this.back(); }
      // Come back to from the book, it is up already.
      if (await this.page.locator('.world-page.scale-board').count()) { return; }
    }
    // From the scene it is a row of the menu (OR-13798), which the press opens first.
    if (key !== 'm' && !await this.page.locator(tab).count()) {
      // By the aim in the party's aside: the notes where the journal is earned, else the character's sheet; else by the
      // one menu's row for it (Your character, view:company: the backstage is the character, OR-1492, whose pack is on
      // its page).
      const has = async (s: string) => (await this.page.locator(s).count()) > 0;
      const talking = (await this.inspect()).mode === 'talk';
      if (await Rail.read(this.page, talking, key === 'i')) { this.presses += 2; await this.settle(); }
      else { await this.pick(c => c.id === 'view:company' || c.command === 'view:hero', 'your character'); }
      // Your character opens their display page (HeroPage, DR-377): the sheet, the pack and the tabs are a row on.
      await this.reconfigure();
      // What they carry is a page of the character's own menu (SheetMenu, OR-8545), a step back from the page of aims
      // that the aim opens (OR-11561).
      if (key === 'i' && await has('.sheet-menu')) { await SheetPages.open(this, 'carries'); return; }
      const opened = { j: 'journal', c: 'party', i: 'party', m: 'map', h: 'story' }[key];
      if ((await this.inspect()).mode === opened || !await has(tab)) { return; }
    }
    await this.click(tab);
  }
  // From the character's display page to the sheet its gear and its skills are changed on; nothing anywhere else.
  async reconfigure() {
    const row = this.page.locator('.hero-page [data-choice="hero:change"]');
    if (await row.count()) { await row.click(); await this.settle(); }
  }
  // A row that turns to someone to talk with them: the person's talk, or a command that turns to them.
  static talks(c: ChoiceShape): boolean {
    return /#talk$/.test(c.id) || /^(focus:)?talk:/.test(c.command ?? '') || /^talk_to\(/.test(c.command ?? c.id);
  }
  private about(id: string, subject: string): boolean {
    const head = id.split('/')[0]!;
    const bare = head.replace(/#\w+$/, '');
    return bare === subject || bare.endsWith(`__${subject}`);
  }
  private way(id: string, destination: string): boolean {
    const head = id.split('/')[0]!;
    return head === `exit:${destination}` || (head.startsWith('exit:') && head.endsWith(`__${destination}`));
  }
  // Past a fight's threshold, where the page asks it (OR-10899): Engage pressed, and the page come across.
  // How the clock is to run: in active time, as the threshold's first row has it, or by rounds, as its last does.
  async engage(by: 'time' | 'rounds' = 'time') {
    const at = `.fight.threshold [data-choice="hand:${by === 'time' ? 'engage' : 'rounds'}"]`;
    if (!await this.page.locator(at).count()) { return; }
    await this.click(at); await this.page.waitForSelector('.fight.across'); await this.settle();
  }
  // Fought to its end, and on from it, unless it is to be left on its end's page (held).
  async fight(strategy: (state: MonoInspection) => Promise<void> = () => this.key('t'), held = false) {
    for (let guard = 0; guard < 200; guard++) {
      const state = await this.inspect();
      if (state.mode !== 'combat') { return; }
      if (state.combat?.ours && !state.combat.outcome) { await strategy(state); }
      // A fight that has ended is held on its page until the player goes on.
      else if (state.combat?.outcome) { if (held) { return; } await this.pick(c => c.id === 'onward', 'go on'); }
      else { await this.page.waitForTimeout(20); }
    }
    throw new Error('Combat did not finish');
  }
}
