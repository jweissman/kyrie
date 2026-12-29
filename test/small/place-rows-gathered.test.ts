import { describe, expect, it } from 'bun:test';
import type { Choice } from '../../src/presentation/choice-list';
import { MenuTree } from '../../src/frame/menu-tree';
import type { PlaceAsked } from '../../src/frame/place-question';
import { TimeRow } from '../../src/frame/time-row';
import { WaysRow } from '../../src/frame/ways-row';
import { Tiny } from '../support/tiny';

// A place's rows gathered so that they are two pages at most (DR-510, OR-13284), each rule on a world of a few places;
// the village itself is walked by test/village-pages. A reader who turned every page of the old town had been given the
// same four waits at every place of it, and turned three pages for the last of its ways.
type Asked = { page?: number; asking?: string };
class Pages {
  readonly all: PlaceAsked[];
  constructor(private readonly t: Tiny) {
    const { own, of } = this.asked({}).page;
    this.all = Array.from({ length: own ?? of }, (_, page) => this.asked({ page }));
  }
  asked(at: Asked): PlaceAsked {
    const framed = MenuTree.framed({ entries: [], screen: this.t.screen, leaf: this.t.leaf } as never);
    return MenuTree.question(framed, { kind: 'place', ...at }).place!;
  }
  get rows(): string[][] { return this.all.map(p => p.rows.map(r => r.label)); }
}
const start = (kyr: string) => Tiny.start(kyr, { horizon: ['probing'] });
const chests = (at: string, n: number) => ['chest', 'crate', 'barrel', 'trunk', 'basket', 'coffer'].slice(0, n)
  .map(x => `Thing ${x} "a ${x}" at ${at} { State shut "A shut ${x}.". State open "An open ${x}.".
    Change pry_${x} "Pry the ${x} open" from shut to open. }`).join('\n');
const lanes = ['Wain Row', 'the Shambles', 'the Wharf', 'Northgate', 'the Steps', 'the Orchard', 'the Mill', 'the Ford'];
const green = (ways: number, things: number) => `
  Place green "the green" is room outdoors.
  ${lanes.slice(0, ways).map((x, i) => `Place lane${i} "${x}" is room outdoors.
    Passage to${i} "the way" is path between green and lane${i}.`).join('\n')}
  ${chests('green', things)}
  Company party "You" of 1 at green.
  Goal false.`;

describe('the ways to let time pass', () => {
  it('are one row of the place, which asks for how long, and are none of its rows themselves', async () => {
    const pages = new Pages(await start(green(2, 0)));
    expect(pages.rows.map(p => p.toSorted())).toEqual([['To Wain Row', 'To the Shambles', 'Wait…']]);
    const asked = pages.asked({ asking: TimeRow.id });
    expect([asked.says, asked.rows.map(r => r.label)])
      .toEqual(['For how long?', ['Wait an hour', 'Wait and watch, until something changes', 'Wait until dark', 'Back']]);
  });
  // The night sky is one of them, once a night, and no row of its own.
  it('are an hour, the night sky and until first light after dark', async () => {
    const t = await start(green(2, 0)), asked = () => new Pages(t).asked({ asking: TimeRow.id }).rows.map(r => r.label);
    await t.play('=22:00');
    expect(new Pages(t).rows.flat()).not.toContain('Lie back and watch the sky');
    expect(asked()).toEqual(['Wait an hour', 'Lie back and watch the sky', 'Wait until first light', 'Back']);
    await t.play('Lie back and watch the sky');
    expect(asked()).toEqual(['Wait an hour', 'Wait until first light', 'Wait and watch, until something changes', 'Back']);
  });
});
describe('an act already begun', () => {
  const shop = `
    Relation stoked(group). Relation scraped(group).
    Place green "the green" is room outdoors. Place shop "the chandler's" is room indoors.
    Passage door "the shop door" is path between green and shop.
    ${chests('shop', 5)}
    Action stoke(actor: group) "Stoke the stove under the wax" {
      Requires able(actor) and at(actor, shop) and not stoked(actor) and not scraped(actor). Time 10 minutes.
      On success { Assert stoked(actor). } Result "The wax sweats.". }
    Action scrape(actor: group) "Scrape the soft wax off the boards" {
      Requires able(actor) and at(actor, shop) and stoked(actor) and not scraped(actor). Time 10 minutes.
      On success { Assert scraped(actor). } Result "The boards are bare.". }
    Company party "You" of 1 at shop.
    Goal false.`;
  it('comes first on its page, and gives its place once it is done', async () => {
    const t = await start(shop), first = () => new Pages(t).rows[0]![0];
    expect(first()).not.toMatch(/wax/);
    await t.play('Stoke the stove under the wax');
    expect(first()).toBe('Scrape the soft wax off the boards');
    await t.play('Scrape the soft wax off the boards');
    expect(new Pages(t).rows.flat().join()).not.toMatch(/wax/);
  });
});
describe('the ways of a place of more rows than two pages hold', () => {
  it('are behind one row of its first page, which names them, each once and one press off', async () => {
    const pages = new Pages(await start(green(7, 0))), [first] = pages.all;
    expect(pages.all.length).toBeLessThanOrEqual(2);
    expect(pages.all.every(p => p.rows.length + p.controls.length <= 4)).toBe(true);
    const more = first!.rows.find(r => r.id === WaysRow.id)!;
    const asked = [0, 1].map(page => pages.asked({ page, asking: more.id }));
    const behind = [...new Set(asked.flatMap(p => p.rows.map(r => r.label)))].filter(l => l.startsWith('To '));
    expect(asked[0]!.says).toBe('Which way?');
    expect(more.note!.split(', ')).toEqual(behind.map(l => l.replace('To ', '')));
    const shown = pages.rows.flat().filter(l => l.startsWith('To '));
    expect([...shown, ...behind].sort()).toEqual(lanes.slice(0, 7).map(l => `To ${l}`).sort());
  });
  // On the village's green the gate and the smithy had been behind More ways…, and the road out on the page after it,
  // under "Ways and time ›": two rows for the ways, one above the other (28 December, OR-13415).
  // Six past the first page are the green of every village of the site: they had kept two on the page after.
  it('are every one of them behind that row or before it, and none on the page after', async () => {
    const past = [];
    for (const [ways, things] of [[5, 2], [6, 1], [7, 0], [7, 1], [8, 0], [8, 1]] as const) {
      const pages = new Pages(await start(green(ways, things))), [first, ...after] = pages.rows;
      expect(first).toContain('More ways…');
      expect(after.flat().filter(l => l.startsWith('To '))).toEqual([]);
      const asked = [0, 1, 2].flatMap(page => pages.asked({ page, asking: WaysRow.id }).rows.map(r => r.label));
      const behind = new Set(asked.filter(l => l.startsWith('To ')));
      expect(behind.size + first!.filter(l => l.startsWith('To ')).length).toBe(ways);
      past.push(behind.size);
    }
    expect(Math.max(...past)).toBeGreaterThanOrEqual(6);
  });
  // A way gone by at a risk is a row for each who could go first, where it would hurt one of them worse than another
  // (goes-first): the roof-garden had been named three times over, and an attic was a page further for it (the life
  // it was seen in: gold-rounds-c's tazegoze).
  it('are each there once, though any of the company could go first at one of them', () => {
    const row = (id: string, label: string): Choice => ({ id, label, tone: 'way', command: `go(${id})` });
    const goers = ['Randal', 'Averne', 'Wymond'].map(who =>
      row(`exit:garden/0:Risk the Gap — ${who} goes first`, `To the roof-garden — risk the Gap — ${who} goes first`));
    const attic = row('exit:attic', 'To the attic'), once = WaysRow.once([...goers, attic, row('exit:attic/1:Listen', 'Listen')]);
    expect(once).toEqual([goers[0]!, attic]);
    expect(WaysRow.row(once).note).toBe('the roof-garden, the attic');
  });
  // (Under a riddle chalked on a shed door, the third answer to it had been a page off.)
  it('give the four to the moves of what the company is engaged in, every one of them', async () => {
    const hand = `Thing cards "a hand of cards" at green { State dealt "Four cards, face down.". }
      Action sit(actor: group) "Sit down to the cards" {
        Requires able(actor) and at(actor, green) and not engaged_in(actor, cards). Time 1 minute.
        On success { Assert engaged_in(actor, cards). } Result "Four cards are dealt you.". }
      ${['Lead the knave', 'Lead the ten', 'Pass', 'Lay your cards down'].map((label, i) => `
      Action cards_${i}(actor: group, site: place) "${label}" {
        Requires able(actor) and at(actor, site) and engaged_in(actor, cards). Time 1 minute.
        On success { Retract engaged_in(actor, cards). } Result "It is done.". }`).join('')}
      Company party`;
    const t = await Tiny.start(green(4, 0).replace('Company party', hand), { horizon: ['probing', 'inhabitants'] });
    await t.play('Sit down to the cards');
    expect(new Pages(t).all[0]!.rows.map(r => /cards_\d/.exec(r.command!)?.[0]).toSorted())
      .toEqual([0, 1, 2, 3].map(i => `cards_${i}`));
  });
  // At the village's gate the set-out for an aim was the one way among the four, and was put behind More ways… with the
  // rest: the row the page leads with, on no first page (OR-13431).
  it('are never the row the page leads with, which keeps its place', async () => {
    const folk = ['ann', 'bea', 'cob'].map(n => `Person ${n} "${n}" at green { Role "a carter". Ancestry human.
      Calling warrior. Peaceable. } Initially Assert willing(${n}, party). Initially Set hire(${n}) to 0.`).join('\n');
    const errand = 'Objective errand when not been(party, lane0) toward lane0 "Take the word to {lane0}.".';
    const first = async (ways: number, things: number) => new Pages(await Tiny.start(green(ways, things)
      .replace('Company party', `${folk} ${errand} Company party`), { horizon: ['probing', 'inhabitants'] })).rows[0]!;
    const led = ['Set out to take the word to Wain Row', 'Talk to ann', 'Talk to bea'];
    expect(await first(2, 2)).toEqual([...led, 'Pry the chest open']);
    expect(await first(4, 1)).toEqual([...led, 'More ways…']);
  });
  it('stay rows of their own where two pages hold them, and where gathering them would not make it two', async () => {
    for (const [ways, things] of [[4, 0], [2, 6]] as const) {
      const pages = new Pages(await start(green(ways, things)));
      expect(pages.rows.flat()).not.toContain('More ways…');
      expect(pages.all.length).toBe(things ? 3 : 2);
    }
  });
});
