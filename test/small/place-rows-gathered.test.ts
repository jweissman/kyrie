import { describe, expect, it, spyOn } from 'bun:test';
import type { Choice } from '../../src/presentation/choice-list';
import { MenuTree } from '../../src/frame/menu-tree';
import { PlaceMarks } from '../../src/frame/place-marks';
import { PlaceQuestion, type PlaceAsked } from '../../src/frame/place-question';
import { PlaceRest } from '../../src/frame/place-rest';
import { TimeRow } from '../../src/frame/time-row';
import { GatheredRow } from '../../src/frame/gathered-row';
import { WaysElse } from '../../src/frame/ways-else';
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
  asked(at: Asked): PlaceAsked { return Pages.asked(this.t, at); }
  static asked(t: Tiny, at: Asked): PlaceAsked {
    const framed = MenuTree.framed({ entries: [], screen: t.screen, leaf: t.leaf } as never);
    return MenuTree.question(framed, { kind: 'place', ...at }).place!;
  }
  get rows(): string[][] { return this.all.map(p => p.rows.map(r => r.label)); }
}
const start = (kyr: string) => Tiny.start(kyr, { horizon: ['probing'] });
// The pages of a place that is only read, and nothing done at it: one world of each, for every case that reads it.
const seen = new Map<string, Promise<Pages>>();
const read = (kyr: string): Promise<Pages> => {
  const kept = seen.get(kyr) ?? start(kyr).then(t => new Pages(t));
  seen.set(kyr, kept);
  return kept;
};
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
// People to talk to, who would come along where they are willing.
const friends = ['Cyril', 'Dara', 'Emer'];
const folk = (at: string, names: readonly string[], willing: boolean) => names.map(x => ({ x, id: x.toLowerCase() })).map(({ x, id }) => `
  Person ${id} "${x}" at ${at} { Role "a sword for hire". Ancestry human. Calling warrior. Peaceable. Pronouns she. }
  Topic of_${id} with ${id} "Ask ${x} about the road" when true once { Says "'It is long,' says ${x}.". }
  ${willing ? `Initially Assert willing(${id}, party). Initially Set hire(${id}) to 0.` : ''}`).join('');

describe('the ways to let time pass', () => {
  it('are one row of the place, which asks for how long, and are none of its rows themselves', async () => {
    const pages = new Pages(await start(green(2, 0)));
    expect(pages.rows.map(p => p.toSorted())).toEqual([['To Wain Row', 'To the Shambles', 'Wait…']]);
    const asked = pages.asked({ asking: TimeRow.id });
    expect([asked.says, asked.rows.map(r => r.label)])
      .toEqual(['For how long?', ['Wait an hour', 'Wait and watch, until something changes', 'Wait until dark']]);
  });
  // Of the pages a life that read them all had turned in its first places, every other had held this one row
  // (nuvabefu's mage, 29 December: OR-12096).
  it('are no page by themselves beside four rows, but had by the time mark or among the ways asked for', async () => {
    const four = green(4, 0), lit = await read(four);
    expect(lit.rows.map(p => p.length)).toEqual([4]);
    expect(lit.all[0]!.controls).toEqual([]);
    expect(lit.all[0]!.others!.map(c => c.label)).toContain('Wait an hour');
    expect(lit.asked({ asking: TimeRow.id }).rows.map(r => r.label)).toContain('Wait an hour');
    const dark = new Pages(await start(four.replaceAll('is room outdoors', 'is room underground')));
    expect(PlaceQuestion.drawn(dark.asked({ asking: WaysRow.id })).map(r => r.label)).toContain('Wait…');
  });
  // Where a foe stands there is one way only to wait, which the time mark has nothing to ask of (a mage by the nest
  // under s4, 29 December: Stand your ground was on no page and behind no mark).
  it('are a row still where there is but one, a foe standing by', async () => {
    const t = await Tiny.start(`${green(3, 0).replace('of 1 at green', 'of 1 at lane0')}
      Person wolf "the grey shape" at green { Role "a grey shape". Species wolf. Level 2. Temperament territorial.
        Lair green. }`, { horizon: ['inhabitants', 'canon'], party: [{ name: 'Sable', raceId: 'human', classId: 'mage' }] });
    await t.play('To the green');
    const { rows } = new Pages(t);
    expect(rows.every(p => p.length <= 4)).toBe(true);
    expect(rows.flat().filter(l => l === 'Stand your ground' || l === 'Wait…')).toEqual(['Stand your ground']);
  });
  // The night sky is one of them, once a night, and no row of its own.
  it('are an hour, the night sky and until first light after dark', async () => {
    const t = await start(green(2, 0)), asked = () => new Pages(t).asked({ asking: TimeRow.id }).rows.map(r => r.label);
    await t.play('=22:00');
    expect(new Pages(t).rows.flat()).not.toContain('Lie back and watch the sky');
    expect(asked()).toEqual(['Wait an hour', 'Lie back and watch the sky', 'Wait until first light']);
    await t.play('Lie back and watch the sky');
    expect(asked()).toEqual(['Wait an hour', 'Wait until first light', 'Wait and watch, until something changes']);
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
    const pages = await read(green(8, 0)), [first] = pages.all;
    expect(pages.all.length).toBeLessThanOrEqual(2);
    expect(pages.all.every(p => p.rows.length + p.controls.length <= 4)).toBe(true);
    const more = first!.rows.find(r => r.id === WaysRow.id)!;
    const asked = [0, 1].map(page => pages.asked({ page, asking: more.id }));
    const behind = [...new Set(asked.flatMap(p => p.rows.map(r => r.label)))].filter(l => l.startsWith('To '));
    expect(asked[0]!.says).toBe('Which way?');
    expect(more.note!.split(', ')).toEqual(behind.map(l => l.replace('To ', '')));
    const shown = pages.rows.flat().filter(l => l.startsWith('To '));
    expect([...shown, ...behind].sort()).toEqual(lanes.map(l => `To ${l}`).sort());
  });
  // On the village's green the gate and the smithy had been behind More ways…, and the road out on the page after it,
  // under "Ways and time ›": two rows for the ways, one above the other (28 December, OR-13415).
  // Six past the first page are the green of every village of the site: they had kept two on the page after.
  it('are every one of them behind that row or before it, and none on the page after', async () => {
    const past = [];
    for (const [ways, things] of [[5, 3], [6, 2], [7, 1], [7, 2], [8, 0], [8, 1]] as const) {
      const pages = await read(green(ways, things)), [first, ...after] = pages.rows;
      expect(first).toContain('More ways…');
      expect(after.flat().filter(l => l.startsWith('To '))).toEqual([]);
      const asked = [0, 1, 2].flatMap(page => pages.asked({ page, asking: WaysRow.id }).rows.map(r => r.label));
      const behind = new Set(asked.filter(l => l.startsWith('To ')));
      expect(behind.size + first!.filter(l => l.startsWith('To ')).length).toBe(ways);
      past.push(behind.size);
    }
    expect(Math.max(...past)).toBeGreaterThanOrEqual(6);
  });
  // In a client that draws no lenses the turn to the rest had been a fifth row (DR-267, OR-13760): that row has it, and
  // bears what is under both, wherever the ways are few enough to leave it room among four.
  it('has the turn to the rest on its own page, for a client with no lenses, and never as a fifth row', async () => {
    const t = await start(green(5, 3)), none = { promoted: [], rest: [] };
    const glance = { ...t.glance, lenses: { place: none, things: none } };
    const at = { screen: t.screen, leaf: { ...t.leaf, glance } } as unknown as Tiny;
    const first = Pages.asked(at, {}), ways = Pages.asked(at, { asking: WaysRow.id }), marks = WaysElse.marks(first);
    // Yourself is a mark of its own.
    const drawn = (p: PlaceAsked) => PlaceQuestion.drawn(p).filter(r => r !== p.self);
    expect(drawn(first)).toEqual(first.rows);
    expect([first.rows.length, first.rows.some(r => r.id === WaysRow.id)]).toEqual([4, true]);
    expect(drawn(ways).length).toBeLessThanOrEqual(4);
    expect(drawn(ways).at(-1)).toEqual({ ...first.lens!, command: 'focus:place:1' });
    // Pressed there, it comes to the place's own page of the rest, and what was asked is let go: by the command it has
    // beside the four it had turned to the ways again, and the rest was had by nothing (test/way-out-browser).
    for (const key of [first.rows.find(r => r.id === WaysRow.id)!.command!, drawn(ways).at(-1)!.command!]) {
      await t.session.command({ key, quiet: true });
    }
    expect(t.session.focus).toEqual({ kind: 'place', page: 1 });
    expect(marks[WaysRow.id]).toEqual([...first.marks[WaysRow.id]!, ...first.marks[PlaceQuestion.more]!]);
    // The page's own rows are the ways alone, as every client that draws the lenses has them.
    expect(ways.rows.map(r => r.id)).not.toContain(PlaceQuestion.more);
  });
  // Where nothing had asked for more, the turn stood a fifth beside four of the place's own (OR-13760). Two of them
  // ways: as few as make it a place go behind that row. Nothing but ways, or more than have room by it: three stay.
  it.each([['two of the four are ways', 2, 3, true], ['one more is past the four', 3, 3, true],
    ['there is one way alone, which keeps its row', 1, 5, false], ['there is nothing but ways', 6, 0, false],
    ['more are past the four than it has room for', 6, 1, undefined]] as const)(
    'leave the turn a place among the four where %s', async (_, ways, things, asks) => {
      const t = await start(green(ways, things)), none = { promoted: [], rest: [] };
      const glance = { ...t.glance, lenses: { place: none, things: none } };
      const at = { screen: t.screen, leaf: { ...t.leaf, glance } } as unknown as Tiny;
      const first = Pages.asked(at, {}), listed = PlaceQuestion.drawn(first).filter(r => r !== first.self);
      expect(listed.length).toBeLessThanOrEqual(4);
      if (ways === 1) {
        expect(first.rows.filter(r => r.label.startsWith('To ')).length).toBe(1);
        // A row gave it its place, so that every client draws it there, whatever its lenses have.
        expect(first.controls.map(c => c.id)).toEqual([PlaceQuestion.more]);
      }
      if (asks !== undefined) { expect(listed.some(r => r.id === WaysRow.id)).toBe(asks); }
      const pages = Array.from({ length: first.page.own ?? first.page.of }, (_, page) => Pages.asked(at, { page }));
      const behind = first.rows.some(r => r.id === WaysRow.id)
        ? [0, 1].flatMap(page => Pages.asked(at, { page, asking: WaysRow.id }).rows) : [];
      const all = new Set([...pages.flatMap(p => p.rows), ...behind].map(r => r.label).filter(l => l.startsWith('To ')));
      expect(all.size).toBe(ways);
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
    const pages = async (ways: number, things: number) => new Pages(await Tiny.start(green(ways, things)
      .replace('Company party', `${folk} ${errand} Company party`), { horizon: ['probing', 'inhabitants'] }));
    const first = async (ways: number, things: number) => (await pages(ways, things)).rows[0]!;
    const led = ['Set out to take the word to Wain Row', 'Talk to ann', 'Talk to bea'];
    // Each of the three is led for, and the chest, which is not, gives the turn its place: a fifth row before, for the
    // place would have been three pages, were two of the rest not behind one row (OR-13766).
    const four = await pages(2, 2), [page, rest] = four.all;
    expect(page!.rows.map(r => r.label)).toEqual(led);
    expect(page!.controls.map(c => c.id)).toEqual([PlaceQuestion.more]);
    expect([four.all.length, rest!.rows.length]).toEqual([2, 4]);
    expect(rest!.rows.map(r => r.label)).toContain('Pry the chest open');
    expect(await first(4, 1)).toEqual([...led, 'More ways…']);
  });
  it('stay rows of their own where one page holds them', async () => {
    const pages = await read(green(4, 0));
    expect(pages.rows.flat()).not.toContain('More ways…');
    expect(pages.all.length).toBe(1);
  });
});
// OR-13261: a room of a laden company's site was read as six and nine pages, one turned for every three things in it.
describe('what there is to do at a place of more rows than two pages hold', () => {
  // A thing of so many acts, each a row of its own while there is room.
  const desk = (at: string, acts: number) => `Thing desk "a desk" at ${at} { State shut "A desk.". State done "A desk.".
    ${['Dust', 'Wax', 'Tip', 'Oil', 'Move'].slice(0, acts).map((x, i) => `Change c${i} "${x} the desk" from shut to done.`)
    .join('\n')} }`;
  const placed = (ways: number, things: number, more = '') =>
    green(ways, things).replace('Company party', `${more}\n  Company party`);
  const acts = (pages: Pages) => pages.asked({}).others!.concat(pages.all[0]!.rows
    .map(r => ({ id: r.id, label: r.label, command: r.command! }))).map(r => r.label);
  const asked = (pages: Pages, asking: string) => [0, 1, 2, 3].flatMap(page => pages.asked({ page, asking }).rows);
  const behind = (pages: Pages) => asked(pages, GatheredRow.things)
    .filter((r, i, all) => !r.command!.startsWith('focus:') && all.findIndex(x => x.id === r.id) === i).map(r => r.label);
  it('is behind one row that names it, as little as does, each act there at a press and on no page beside', async () => {
    const pages = await read(placed(2, 6)), rows = pages.all.flatMap(p => p.rows);
    expect(pages.all.map(p => p.rows.length + p.controls.length <= 4)).toEqual([true, true]);
    const more = rows.find(r => r.id === GatheredRow.things)!, things = behind(pages);
    expect(pages.asked({ asking: GatheredRow.things }).says).toBe('What do you do here?');
    expect(more.note!.toLowerCase().split(', ')).toEqual(things.map(l => l.toLowerCase()));
    expect(pages.rows.at(-1)!.slice(-2)).toEqual(['More to do here…', 'Wait…']);
    expect(rows.map(r => r.label).filter(l => things.includes(l))).toEqual([]);
    expect([...things, ...rows.map(r => r.label)].filter(l => l.startsWith('Pry')).sort())
      .toEqual(['barrel', 'basket', 'chest', 'coffer', 'crate', 'trunk'].map(x => `Pry the ${x} open`));
  });
  // The acts of one thing stand each on the page where they fit (OR-11130); where they do not, its look asks for them.
  it('stands act by act where two pages hold it, a thing of several acts behind its one look before anything else', async () => {
    const small = new Pages(await start(placed(2, 0, desk('green', 3))));
    expect(small.rows.flat().filter(l => l.endsWith('the desk'))).toHaveLength(3);
    const large = new Pages(await start(placed(3, 1, desk('green', 5)))), [look] = large.all.flatMap(p => p.rows)
      .filter(r => r.id === 't__desk#look');
    expect(large.all.length).toBeLessThanOrEqual(2);
    expect(look?.command).toBe('focus:ask:t__desk#look');
    expect(large.rows.flat()).not.toContain('More to do here…');
    expect(large.asked({ asking: look!.id }).rows.map(r => r.label))
      .toEqual(['Dust the desk', 'Wax the desk', 'Tip the desk', 'More…']);
  });
  // The ways a page of its own had been turned to for, asked for with it; and no fold behind a fold.
  it('is gathered beside the ways where neither would do alone, and what is behind either is done at a press', async () => {
    const pages = new Pages(await start(placed(7, 5, desk('green', 4))));
    const ids = pages.all.flatMap(p => p.rows).map(r => r.id);
    expect(pages.all.length).toBe(2);
    expect([WaysRow.id, GatheredRow.things].map(id => ids.filter(x => x === id).length)).toEqual([1, 1]);
    const all = [WaysRow.id, GatheredRow.things].flatMap(id => asked(pages, id));
    expect(all.filter(r => r.command!.startsWith('focus:ask:')).map(r => r.label)).toEqual([]);
    const looks = ids.filter(id => id.endsWith('#look')).flatMap(id => asked(pages, id));
    const seen = new Set([...pages.rows.flat(), ...all.map(r => r.label), ...looks.map(r => r.label)]);
    expect(lanes.slice(0, 7).map(l => `To ${l}`).filter(l => !seen.has(l))).toEqual([]);
    expect(acts(pages).filter(l => /^(Pry|To )|desk$/.test(l) && !seen.has(l))).toEqual([]);
  });
  // Three to talk to and three things to open had Wait… alone on a third page.
  it('has letting time pass behind it too, only where nothing less makes it two', async () => {
    const less = await read(placed(2, 6));
    const more = new Pages(await start(placed(1, 4, folk('green', friends, false))));
    expect([less, more].map(p => [p.all.length, behind(p).includes('Wait an hour')])).toEqual([[2, false], [2, true]]);
    expect(more.rows.flat()).not.toContain('Wait…');
  });
});
// The buyer of what a company had come home with was behind More ways… at its own church, and the notice it was led to
// read behind More to do here… (OR-13445).
describe('what a page leads with first', () => {
  it('is on the first page of the place as itself, whatever its other rows are gathered behind', async () => {
    const out: unknown[] = [], gathered = new Set<string>();
    const errand = 'Objective errand when not been(party, lane0) toward lane0 "Take the word to {lane0}.".';
    for (const said of ['', errand]) {
      for (const [ways, things, n] of [[1, 5, 1], [2, 5, 2], [3, 3, 3], [4, 6, 0], [6, 3, 1], [8, 6, 3]] as const) {
        const t = await Tiny.start(green(ways, things).replace('Company party',
          `${folk('green', friends.slice(0, n), true)} ${said} Company party`), { horizon: ['probing', 'inhabitants'] });
        const led = t.glance.offer!.primary[0]!, { all } = new Pages(t), first = all[0]!.rows;
        all.flatMap(p => p.rows).filter(r => GatheredRow.is(r.id)).forEach(r => gathered.add(r.id));
        if (!first.some(r => r.id === led.choice || r.command === (led.command ?? led.choice))) {
          out.push([ways, things, n, led.label, first.map(r => r.label)]);
        }
      }
    }
    expect(out).toEqual([]);
    expect([WaysRow.id, GatheredRow.things].filter(id => !gathered.has(id))).toEqual([]);
  });
  // At the landing of a port of twelve ways the way to an aim held was behind More ways…, and the place was five pages
  // still (test/bounty-lead's iscoed).
  it('has the way to an aim held beside it, and all that is led for a reason where nothing makes the place two pages', async () => {
    const aims = [['errand', 0, 'Take the word to {lane0}'], ['boat', 2, 'Ask after the boat at {lane2}']]
      .map(([id, n, said]) => `Objective ${id} when not been(party, lane${n}) toward lane${n} "${said}.".`).join('\n');
    const pages = async (ways: number, things: number, others: string[]) => {
      const t = await Tiny.start(green(ways, things).replace('Company party',
        `${folk('green', friends, true)} ${folk('green', others, false)} ${aims} Company party`), { horizon: ['probing', 'inhabitants'] });
      return new Pages(await t.follow('errand'));
    };
    const small = (await pages(6, 1, [])).rows, whole = await pages(8, 5, ['Finn', 'Gwen', 'Hob', 'Ilse', 'Jory', 'Kit']);
    const large = whole.rows;
    // Cyril, whom the company has no need of, is a page on, and the turn has the fourth place (OR-13766).
    expect([small.length, small[0], small[1]![0]]).toEqual([2, ['To Wain Row', 'To the Wharf', 'More ways…'], 'Talk to Cyril']);
    expect(large.length).toBeGreaterThan(2);
    // Its fourth is the turn to them (OR-13763), and so is the fourth of each page it turns to but the last: beside
    // four acts there it had been a fifth (test/one-menu-census, batch 44).
    expect(large[0]).toEqual(['To Wain Row', 'To the Wharf', 'Talk to Cyril']);
    expect(whole.all.map(p => p.rows.length + p.controls.length).filter(n => n > 4)).toEqual([]);
    const past = large.slice(1);
    expect(past.map(p => p.indexOf('More…'))).toEqual(past.map((_, i) => (i < past.length - 1 ? 3 : -1)));
    // Behind whoever the page has just told of (OR-13014), and before anything else.
    const after = past.flat().filter(l => l !== 'More…');
    expect(after.slice(0, after.indexOf('More ways…')).filter(l => !l.startsWith('Talk to '))).toEqual([]);
    expect(after).toContain('More ways…');
  });
});
// An offering at a village's altar had been a row for each of the company to ask a favour for (OR-13261).
describe('an act done for one of several, at a place of more rows than two pages hold', () => {
  const toast = `Relation toasted(group).
    Action drink_to(actor: group, friend: group, site: place) "Drink to the health of {friend}" {
      Requires able(actor) and at(actor, site) and at(friend, site) and distinct(actor, friend) and not toasted(friend). Time 1 minute.
      On success { Assert toasted(friend). } Result "You drink.". }`;
  it('is one row by the words they share, which asks for whom; and a row each where there is room', async () => {
    const at = (ways: number, things: number) => start(green(ways, things)
      .replace('Company party', `${folk('green', friends, false)} ${toast}\n  Company party`)).then(t => new Pages(t));
    const pages = await at(2, 1), id = GatheredRow.alike('t__drink_to');
    const drinks = pages.all.flatMap(p => p.rows).filter(r => r.label.startsWith('Drink'));
    expect([pages.all.length, drinks.map(r => [r.id, r.label, r.note])])
      .toEqual([2, [[id, 'Drink to the health of…', friends.join(', ')]]]);
    expect(pages.asked({ asking: id }).rows.map(r => r.label).sort())
      .toEqual(friends.map(n => `Drink to the health of ${n}`));
  });
});
// Whoever went with the company had been a row each of every place it came to (OR-13261).
describe('whoever goes with the company, at a place of more rows than two pages hold', () => {
  const joined = async (n: number, things: number) => {
    const t = await start(green(2, things).replace('Company party', `${folk('green', friends.slice(0, n), true)}\n  Company party`));
    for (let i = 0; i < n; i++) { await t.perform(t.campaign.offered().find(a => a.schema === 'recruit')!.id); }
    return new Pages(t);
  };
  it('are one row, which asks which of them to talk to; and rows of their own where there is room', async () => {
    const pages = await joined(3, 3), talks = friends.map(n => `Talk to ${n}`);
    expect(pages.all.length).toBe(2);
    expect(pages.rows.flat().filter(l => l === 'Talk among yourselves…' || talks.includes(l)))
      .toEqual(['Talk among yourselves…']);
    const asked = pages.asked({ asking: GatheredRow.company });
    expect([asked.says, asked.rows.map(r => r.label).sort()])
      .toEqual(['Who do you talk to?', talks]);
    const few = await joined(1, 0);
    expect(few.rows.flat().filter(l => l.startsWith('Talk '))).toEqual(['Talk to Cyril']);
  });
});
// The green of a village, thirty-five rows, was laid fifty-two times over before its page was drawn, and each row's
// standing and marks were worked out again for each: a fifth of what the page cost, and the dearest part of a life's
// first way (OR-13486).
describe('a place that nothing makes two pages', () => {
  it('is not laid the same way twice, and the mark of each of its rows is read once for all the ways', async () => {
    const others = ['Finn', 'Gwen', 'Hob', 'Ilse', 'Jory', 'Kit'];
    const t = await start(green(8, 5).replace('Company party',
      `${folk('green', friends, true)} ${folk('green', others, false)} Company party`));
    const laid = spyOn(PlaceRest, 'count'), marked = spyOn(PlaceMarks, 'tone');
    try {
      const asked = Pages.asked(t, {}), rows = asked.others!.length + asked.rows.length;
      expect(asked.page.of).toBeGreaterThan(2);
      expect(laid.mock.calls.length).toBeLessThan(40);
      expect(marked.mock.calls.length).toBeLessThan(3 * rows);
    } finally { laid.mockRestore(); marked.mockRestore(); }
  });
});
