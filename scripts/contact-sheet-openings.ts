/// <reference lib="dom" />
import type { Page } from 'playwright-core';
import { MonoBrowser } from '../test/support/mono-browser';
import { LensPages } from '../test/support/lens-pages';
import { MonoDriver } from '../test/support/mono-driver';
import type { SheetCamera } from './contact-sheet-camera';
import { SheetWalks, type SheetRun } from './contact-sheet-walks';
import { refused } from '../test/support/mill-journey';

// The second and third openings' first minutes (OR-2310;
// doc/design/direction-2026-11-28-openings.md (archived: docs-prune-2026-12-28)), as the
// undercroft's are (scripts/contact-sheet-undercroft.ts): a warrior begun in each as the page begins a life asked for
// in it (kyrieMono.begin with the opening, as ?stock=<id> asks), then played by the page's own rows as the gold leads
// (scripts/opening-beats.ts walks the same by the runner's offer). The hole on s0, the brothers' errand: the dark, the
// light and the five things, the aim, the drummer, the hole searched, the burned farm by the creep, the straggler
// fought, the standard's head on the army's road, back, the standard raised. The ravine on Iscoed, where the arcology
// stands, the dark, the light, the aim, the salvager, the search, the spider fought, the gallery by the
// service ladder, the pack-rat fought, the governor at the lip, back, the wheel counting. Each page pictured, and
// the page's milliseconds from Begin to it logged.
//   bun scripts/contact-sheets.ts --walks hole,ravine --sizes 1280x800,390x844
interface Opening { id: string; begun: Record<string, unknown>; steps: readonly [string, string][] }
export class SheetOpenings {
  static readonly party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }];
  static readonly hole: Opening = { id: 'hole', begun: { campaign: 'world', seed: 's0', origin: 'order', opening: 'hole',
    party: SheetOpenings.party }, steps: [
    ['dark', 'The dark: one sentence heard, three acts by the senses'],
    ['light', 'A torch lit: the dog, the crock, the names, the hurdle and the standard'],
    ['aim', 'The hole\'s aim taken up: keep together, get out'],
    ['drummer', 'The drummer asked along, in his talk'],
    ['search', 'The hole searched: the creep behind the roots, the army\'s dog in its mouth'],
    ['dog', 'The dog fought, the first fight: the creep clear'],
    ['farm', 'Up by the creep into the burned farm: Hob on the dead horse'],
    ['fought', 'Hob fought, a bout: coins, the standard\'s tassel, and his oath to tell the provost'],
    ['head', 'The army\'s road, and the standard\'s bronze head in the ruts'],
    ['back', 'Back by the farm and the creep to the hole, the head carried'],
    ['looked', 'The standard looked at, the head carried: its acts asked in place of the four, in the one frame'],
    ['standard', 'The head set: the standard raised, wayfinding, where the army goes']] };
  static readonly ravine: Opening = { id: 'ravine', begun: { campaign: 'world', seed: 'iscoed', origin: 'drove',
    opening: 'ravine', party: SheetOpenings.party }, steps: [
    ['dark', 'The dark: one sentence heard, three acts by the senses'],
    ['light', 'A torch lit: the spider, the purse, the numbers, the wall and the wheel'],
    ['aim', 'The ravine\'s aim taken up: keep together, find a way up'],
    ['salvager', 'The salvager asked along, in her talk'],
    ['search', 'The cut searched: the service ladder behind the wheel'],
    ['spider', 'The spider fought at the foot of the ladder'],
    ['gallery', 'Up the ladder into the engine gallery: the pack-rat on its nest'],
    ['fought', 'The pack-rat fought: coins, and the wheel\'s mark'],
    ['governor', 'Up the long stair to the lip of the cut, and the governor in the rat\'s hoard'],
    ['back', 'Back down the stair and the ladder to the wheel, the governor carried'],
    ['wheel', 'The governor set: the wheel counting, mathematics, the Last Number']] };
  // The coast's first town (settlement archetypes, OR-7590): a life come over the hills into a coast seed's fishing
  // town, its strand, its house, its shrine and its store, and the way out to the headland its dungeon is under.
  static readonly coast: Opening = { id: 'coast', begun: { campaign: 'world', seed: 'coast2', origin: 'wanderer',
    party: SheetOpenings.party }, steps: [
    ['arrive', 'Come over the hills: the road into the fishing town'],
    ['strand', 'The strand: boats, the sea, the headland beyond'],
    ['house', 'The net-maker\'s house, where the catch is sold and work heard of'],
    ['shrine', 'The shrine of Lir, the sea\'s god'],
    ['shop', 'The chandler\'s store'],
    ['edge', 'Out along the strand to the foot of the headland'],
    ['cliff', 'Up the cliff path']] };
  static walkCoast(run: SheetRun): Promise<void> { return SheetOpenings.walk(run, SheetOpenings.coast); }
  // The mill at the ford as it was made good (28 December, DR-390, OR-11019): the pit in the dark, three matches
  // against the draught and Wenna's flint, Morrow come to the grate for the light, his question and his offer, his
  // word taken, the cellar and the heap, Kell asked what is owed, Aled cut loose, round past the loft to the sluice
  // and down the dry race to the rats and Wenna's grating, and up by the mill ladder to Morrow in his yard.
  static readonly oubliette: Opening = { id: 'oubliette', begun: { campaign: 'world', seed: 's0', origin: 'order', opening: 'oubliette',
    party: SheetOpenings.party }, steps: [
    ['pit', 'The pit in the dark: three matches against the draught'],
    ['shelter', 'The back turned to the draught: the matches within reach'],
    ['match', 'The first match: the draught snuffs it'],
    ['second', 'The second match; one match left'],
    ['flint', 'The last match: Wenna\'s flint through the bars, and Morrow at the grate, his question put'],
    ['clerk', 'Called the lord\'s clerk, he makes his offer'],
    ['word', 'His word taken: the ladder down, and Wenna through the grille'],
    ['cellar', 'Up to the wheel cellar: the heap, the roped steps, Aled at his shaft, Kell'],
    ['gear', 'The gear taken back'],
    ['pay', 'Kell asked what Morrow pays him'],
    ['aled', 'Aled cut loose from his wheel-shaft'],
    ['stones', 'The grinding floor, and Morrow through the yard door'],
    ['loft', 'The sack loft: Morrow\'s blanket, his saddlebag'],
    ['bank', 'The sluice bank, the race in full'],
    ['sluice', 'The sluice wound shut: what runs dry'],
    ['race', 'Down the dry race to the wheel-pit: the rats'],
    ['rats', 'The rats fought: the first fight'],
    ['wenna', 'Wenna\'s grating lifted: she joins, and Aled tells where the silver lies'],
    ['yard', 'Round by the ladder to the yard: Morrow asks for his silver'],
    ['turn', 'Morrow told there is no pay in this mill']] };
  static walkOubliette(run: SheetRun): Promise<void> { return SheetOpenings.walk(run, SheetOpenings.oubliette); }
  // The careful reader's Search lens, including the redraw after taking the armour (OR-10041).
  static walkCollect(run: SheetRun): Promise<void> {
    return SheetOpenings.walk(run, { id: 'collect', begun: { campaign: 'world', seed: 'talirawe',
      origin: 'debt', opening: 'oubliette',
      party: [{ name: 'Gytha', raceId: 'human', classId: 'ranger', weapon: 'shortbow', armor: 'leather' }] },
    steps: [['pit', 'Gytha in the dark'], ['fire', 'Sheltered from the draught, the straw lit'],
      ['refuse', 'Morrow at the grate, refused'], ['out', 'Wenna asked how to get out: her plan (OR-8721)'],
      ['bank-fire', 'The fire banked, Wenna calling up to Kell, the ladder coming down'],
      ['kell', 'Kell taken off the ladder (stealth), or missed and fought on it'],
      ['cellar', 'Up to the wheel cellar: the heap'], ['heap', 'The second page of Search'],
      ['shortbow', 'The bow recovered through Search'], ['leather armor', 'The armour recovered'],
      ['bedroll', 'The bedroll taken']] });
  }
  private readonly began = performance.now();
  constructor(readonly page: Page, readonly d: MonoDriver, readonly cam: SheetCamera,
    readonly at: { size: string; opening: Opening }) {}
  static walkHole(run: SheetRun): Promise<void> { return SheetOpenings.walk(run, SheetOpenings.hole); }
  static walkRavine(run: SheetRun): Promise<void> { return SheetOpenings.walk(run, SheetOpenings.ravine); }
  static async walk(run: SheetRun, opening: Opening): Promise<void> {
    const { page, driver } = await MonoBrowser.page(run.browser, run.size, { site: run.site, query: '',
      reduced: run.reduced });
    page.setDefaultTimeout(30000);
    const w = new SheetOpenings(page, driver, SheetWalks.camera(run, page, opening.id, driver),
      { size: SheetWalks.label(run), opening });
    for (const [name, caption] of opening.steps) {
      if (!await w.cam.step(name, caption, async () => { await w.act(name); await w.logged(name); })) { break; }
    }
    await page.close();
  }
  // One try at Kell; missed, the bout with him on his own ladder (OR-11019).
  private async kell(): Promise<void> {
    await this.d.choose('Take Kell as he steps off the ladder');
    if (await this.page.locator('.fight').count()) { await this.d.fight(); }
  }
  private async logged(said: string) {
    const time = Math.round(performance.now() - this.began);
    const { aims, glance } = await this.d.inspect();
    const followed = aims?.filter(a => a.followed).map(a => a.id);
    const gold = glance?.acts.filter(a => a.continues).map(a => a.choice);
    console.log(`  ${this.at.opening.id} ${this.at.size} ${said}: ${time} ms from Begin`,
      JSON.stringify({ followed, gold, frontier: glance?.frontier }));
  }
  private async heap(): Promise<void> {
    const d = this.d;
    await d.click('.opens-look:not([disabled]) >> nth=-1');
    await this.page.locator(LensPages.pager).click();
    return d.settle();
  }
  private async collect(name: string): Promise<void> {
    const d = this.d;
    await (await d.inLens('look', 'Collect your ' + name)).click();
    await d.settle();
  }
  private async act(name: string): Promise<void> {
    const { d } = this;
    switch (name) {
      case 'dark': case 'arrive': case 'pit': return this.begin();
      case 'fire':
        await d.choose('Turn your back to the draught');
        for (let n = 0; n < 3 && (await d.inspect()).choices.some(c => c.label.startsWith('Strike a match')); n++) {
          await d.choose('Strike a match');
        }
        return;
      case 'heap': return this.heap();
      case 'shortbow': case 'leather armor': case 'bedroll': return this.collect(name);
      case 'shelter': return d.choose('Turn your back to the draught');
      case 'talk': return d.choose('Talk to Wenna Hale');
      case 'match': return d.choose('Strike a match');
      case 'second': return d.choose('Strike a match, two left');
      case 'flint': return d.choose('Strike a match, one left');
      case 'straw': return d.choose('Feel through the straw');
      case 'out': return d.askAtPlace('Ask Wenna how to get out');
      case 'refuse': return d.choose(...refused);
      case 'bank-fire': await d.away(); return d.choose('Bank the fire');
      case 'kell': return this.kell();
      case 'rats': return this.fight(/rats\/0:Attack/);
      default: return this.mill(name);
    }
  }
  // The mill above the pit, each step the row it presses.
  private static readonly rows: Record<string, string> = { clerk: 'Say you are the lord\'s clerk', word: 'Take his word',
    cellar: 'To the wheel cellar', gear: 'Gather up what lies here', pay: 'Ask Kell what Morrow pays him',
    aled: 'Cut Aled Hale loose', stones: 'Up to the grinding floor', loft: 'To the sack loft', bank: 'To the sluice bank',
    sluice: 'Wind the sluice shut', race: 'Down to the wheel-pit', wenna: 'Lift Wenna\'s grating' };
  private async mill(name: string): Promise<void> {
    const { d } = this;
    if (name === 'yard') { return d.choose('To the wheel cellar', 'Up to the grinding floor', 'To the mill yard'); }
    if (name === 'turn') { return d.choose('Tell Morrow there is no pay in this mill'); }
    const row = SheetOpenings.rows[name];
    return row ? d.choose(row) : this.abroad(name);
  }
  private async abroad(name: string): Promise<void> {
    const { d } = this;
    switch (name) {
      case 'strand': return d.go('region__s1_green');
      case 'house': return d.go('region__s1_taproom');
      case 'shrine': await d.go('region__s1_green'); return d.go('region__s1_shrine');
      case 'shop': await d.go('region__s1_green'); return d.go('region__s1_shop');
      case 'edge': await d.go('region__s1_green'); return d.go('region__s1_wood_edge');
      case 'cliff': return d.go('region__s1_wood_ride');
      case 'light': return d.pick(c => /^light:.*torch/.test(c.id), 'a torch');
      case 'aim': return d.pick(c => c.id.startsWith('follow:') || c.label.startsWith('Set out to '), 'the aim to take up');
      case 'drummer': return this.join('drummer#talk');
      case 'salvager': return this.join('salvager#talk');
      case 'search': return d.choose('Search');
      case 'dog': return this.fight(/dog\/0:Attack/);
      case 'farm': return d.choose('Up to the burned farm');
      case 'spider': return this.fight(/spider\/0:Attack/);
      case 'gallery': return d.go('region__s1_ravine_gallery');
      case 'fought': return this.fight(/(straggler|tender)\/0:Attack/);
      case 'head': await d.choose('To the army\'s road'); return this.within('ol.led [data-act] >> visible=true', 'Take');
      case 'governor': await d.go('region__s1_ravine_top'); return this.within('ol.led [data-act] >> visible=true', 'Take');
      case 'back': return this.back();
      // Its look pressed alone (OR-8669): what it asks, in the resting scene's frame.
      case 'looked': await MonoDriver.enter(this.page, '[data-act="holearmymorning__standard#look"] >> visible=true');
        return this.d.settle();
      case 'standard': return this.within('[data-act="holearmymorning__standard#look"] >> visible=true', 'Set');
      case 'wheel': return this.within('[data-act="ravinegroundgave__wheel#look"] >> visible=true', 'Set');
      default: throw new Error(`no step ${name}`);
    }
  }
  private async back(): Promise<void> {
    if (this.at.opening.id === 'hole') {
      await this.d.choose('To the burned farm'); return this.d.choose('Down to the hiding-hole');
    }
    await this.d.go('region__s1_ravine_gallery'); return this.d.go('region__s1_ravine_floor');
  }
  async begin(): Promise<void> {
    await this.page.waitForFunction(() => 'kyrieMono' in window);
    await this.page.evaluate(`window.kyrieMono.begin(${JSON.stringify(this.at.opening.begun)})`);
    await this.page.waitForSelector('[data-mode="explore"]', { timeout: 180000 });
    return this.d.settle();
  }
  light(): Promise<void> { return this.d.pick(c => /^light:.*torch/.test(c.id), 'a torch'); }
  aim(): Promise<void> { return this.d.pick(c => c.id.startsWith('follow:') || c.label.startsWith('Set out to '), 'the aim to take up'); }
  // The companion's row pressed: a row titled for asking them along asks it at its press (OR-8017); else in the talk.
  async join(talk: string): Promise<void> {
    await this.d.pick(c => c.id.endsWith(talk), 'the companion');
    if ((await this.d.inspect()).choices.some(c => c.label.startsWith('Ask'))) { await this.d.choose('Ask'); }
    return this.d.away();
  }
  async fight(attack: RegExp): Promise<void> {
    await this.d.pick(c => attack.test(c.id), 'the fight');
    if (await this.page.locator('.fight').count()) { await this.d.fight(); }
  }
  // A thing's row pressed, and in its look, the act within it.
  async within(row: string, act: string): Promise<void> {
    // Asked already (a look pressed alone, the step before), the act among what it asks.
    if (/#look$/.test(row.match(/data-act="([^"]+)"/)?.[1] ?? '')
      && (await this.d.inspect()).asked?.some(c => c.label.startsWith(act))) { return this.d.choose(act); }
    await MonoDriver.enter(this.page, row); await this.d.settle();
    const s = await this.d.inspect();
    // Asked in place of the four, in the one frame (OR-8669): the act among its rows, and the four come back.
    if (/#look$/.test(row.match(/data-act="([^"]+)"/)?.[1] ?? '') && s.asked?.some(c => c.label.startsWith(act))) {
      await this.d.choose(act);
    }
  }
}
