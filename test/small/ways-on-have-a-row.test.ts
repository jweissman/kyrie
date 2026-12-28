import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { WaysShown } from '../support/ways-shown';
import { OnwardRows } from '../../src/frame/onward-rows';
import { PlaceQuestion, type PlaceAsked } from '../../src/frame/place-question';
import { CompanyRecall } from '../../src/presentation/company-recall';
import { LeadsOn } from '../../src/presentation/leads-on';

// Every open way on not yet taken has its place on the page of a site's room (OR-10864; the cold players of 28
// December): its own row, or a counted row, More ways…, that names it and turns to it; with no lens, in at most two
// presses, never over four rows. The way down the winze (impatient-presser-v3-4, P68 to P71) and the stair behind the
// wall just broken (P89) had been on no row until the compass was pressed.
// A mine of one hall with things in it to do, a way out, and so many ways on.
const names = ['the winze', 'the race', 'the old stope', 'the ore bin', 'the stores', 'the sump', 'the flue'];
const mine = (ways: number) => `
  Place fell "the fell" is room outdoors.
  Place works "the old works" is site.
  Place hall "the hall" is room within works underground.
  ${names.slice(0, ways).map((n, i) => `Place way${i} "${n}" is room within works underground.
  Passage to${i} "the cutting" is path between hall and way${i}.`).join('\n  ')}
  Passage mouth "the mouth" is path between fell and hall.
  Thing pail "a pail" at hall { State dry "A dry pail.". State wet "A wet pail.". Change dip "Dip the pail" from dry to wet. }
  Thing bench "a bench" at hall { State bare "A bench.". State swept "A swept bench.".
    Change sweep "Sweep the bench" from bare to swept. }
  Thing rope "a rope" at hall { State slack "A slack rope.". State taut "A taut rope.". Change pull "Pull the rope" from slack to taut. }
  Company party "You" of 1 at fell.`;
class Page {
  static of(t: Tiny, page = 0): PlaceAsked { return WaysShown.page(t, page)!; }
  static async in(ways: number, kyr = mine(ways)): Promise<Tiny> {
    const t = await Tiny.start(kyr, { pages: true, horizon: ['probing'] });
    return t.perform('go(t__mouth,t__hall)');
  }
}

describe('the ways on from a room of a site', () => {
  it.each([1, 2, 3, 4, 5].map(n => [n]))('are all on the page by name, %i of them, within its four rows', async n => {
    const t = await Page.in(n), page = Page.of(t);
    expect(t.glance.onward).toHaveLength(n);
    expect(WaysShown.lost(t)).toEqual([]);
    expect(page.rows.length).toBeLessThanOrEqual(PlaceQuestion.room);
    expect(page.rows.at(-1)?.label).toBe('Back to the fell');
    // Turned to, the ways are its first rows, and Back is its last.
    const more = page.rows.find(r => r.id === OnwardRows.id);
    if (more) {
      const turned = Page.of(t, 1);
      expect([turned.rows.length <= PlaceQuestion.room, turned.rows.at(-1)?.label]).toEqual([true, 'Back']);
    }
  });
  // With the lenses out too, the page they are turned to is four to press at most, Back and a counted More… among them:
  // three ways, Back and a Next page beside them had been five (OR-11020; the old woods on s0).
  it.each([4, 5, 6, 7].map(n => [n]))('turned to with the lenses out, %i of them are four to press at most', async n => {
    const t = await Page.in(n), glance = { ...t.glance, lenses: { place: { promoted: [], rest: [] },
      things: { promoted: [], rest: [] } } } as unknown as typeof t.glance;
    const lensed = { screen: t.screen, leaf: { ...t.leaf, glance } }, first = WaysShown.page(lensed)!;
    const pages = [first], seen = first.rows.map(r => r.command ?? '');
    expect(first.rows.map(r => r.id)).toContain(OnwardRows.id);
    for (let p = first; p.rows.some(r => /^focus:page:/.test(r.command ?? '') && /…$/.test(r.label));) {
      p = WaysShown.page(lensed, Number(p.rows.find(r => /…$/.test(r.label))!.command!.replace('focus:page:', '')))!;
      pages.push(p); seen.push(...p.rows.map(r => r.command ?? ''));
    }
    expect(pages.map(p => p.rows.length + p.controls.length).filter(n => n > PlaceQuestion.room)).toEqual([]);
    expect(t.glance.onward!.filter(w => !seen.some(c => c.includes(w.replace(/^exit:/, ''))))).toEqual([]);
  });
  // Past the five that two presses have places for, the rest stand on the pages after, each named by More ways….
  it.each([6, 7].map(n => [n]))('are all named on the page and reached from it by counted rows, %i of them', async n => {
    const t = await Page.in(n), page = Page.of(t), more = page.rows.find(r => r.id === OnwardRows.id)!;
    expect(WaysShown.lost(t)).toEqual([]);
    expect(page.rows.length).toBeLessThanOrEqual(PlaceQuestion.room);
    expect(more.note!.split(', ')).toHaveLength(n - (page.rows.length - 2));
  });
  // In a room of more rows than two pages hold, two of its ways taken already, More ways… asks which way in place of
  // the four (WaysRow, OR-13284), and turns to no page.
  it('are named by a row that asks which way, among those already taken', async () => {
    const t = await Page.in(4, mine(4).replace(/^ *Thing rope.*$/m, ''));
    for (const way of [0, 1]) { for (const to of [`way${way}`, 'hall']) { await t.perform(`go(t__to${way},t__${to})`); } }
    const more = Page.of(t).rows.find(r => r.id === OnwardRows.id)!;
    expect([t.glance.onward, more.command]).toEqual([['exit:t__way2', 'exit:t__way3'], `focus:ask:${OnwardRows.id}`]);
    expect(more.note).toContain('ore bin');
    expect(WaysShown.lost(t)).toEqual([]);
  });
  // Down into a level, a way's row says the level, and so does More ways…: the ice cellar was "Into the glacier
  // cellars" from Thrume's long hall (a life the gold's specs walk, 26 December).
  it('are named as their rows name them, a way into a level by the level', async () => {
    const down = mine(5).replace('Place way2 "the old stope" is room within works', `Place lower "the lower workings" is level
      within works. Place way2 "the old stope" is room within lower`);
    const t = await Page.in(5, down), more = Page.of(t).rows.find(r => r.id === OnwardRows.id)!;
    expect(more.note).toContain('Into the lower workings');
    expect(more.note).not.toContain('old stope');
    expect(WaysShown.lost(t)).toEqual([]);
  });
  it('are gone from it once each is taken, and what there is to do there comes back', async () => {
    const t = await Page.in(1);
    await t.perform('go(t__to0,t__way0)');
    await t.perform('go(t__to0,t__hall)');
    expect(Page.of(t).rows.map(r => r.id)).not.toContain(OnwardRows.id);
    expect(Page.of(t).rows.at(-1)?.label).toBe('Back to the fell');
  });
  // The way the wall stood across is on the page as soon as it is open; at its other end, the room that heard it
  // broken from there says so when it is come to (CompanyRecall.cameTo, by the place).
  const walled = mine(1).replace('Thing rope', `Thing wall "the walled stair" on to0 {
    State standing blocking "A wall of dressed stone stands across the stair.".
    State broken "The wall lies in pieces, and the stair is open.".
    Change break "Break the wall down" from standing to broken.
    Change rebuild "Build the wall back up" from broken to standing. }
  Thing rope`);
  it('come onto the page as they are opened', async () => {
    const t = await Page.in(1, walled);
    expect(t.screen.exits.find(e => e.destination.name === names[0])!.blocked).toBeTruthy();
    await t.perform('change_thing(t__wall_break)');
    expect(Page.of(t).rows.map(r => r.command)).toContain('go(t__to0,t__way0)');
    // And back through it, a way with more than one act on it (gone by, built up again) is the way back still.
    await t.perform('go(t__to0,t__way0)');
    expect(Page.of(t).rows.at(-1)).toMatchObject({ id: PlaceQuestion.wayCame, label: 'Back to the hall',
      command: 'go(t__to0,t__hall)' });
  });
  // The wall broken, its line is told at the stair's foot; come back to, the room above it tells it too, once. It had
  // counted as told already, so that the room said nothing of the way now open (P89).
  it('are told as they now are at each end, once', async () => {
    const t = await Page.in(1, walled.replace('Thing pail',
      `Observe hall_scene at hall when true "The hall runs back into the hill. Pit props lean along one side.".
  Thing pail`));
    for (const c of ['change_thing(t__wall_break)', 'go(t__to0,t__way0)', 'go(t__to0,t__hall)']) { await t.perform(c); }
    expect(t.glance.changed).toEqual(['The wall lies in pieces, and the stair is open.']);
    for (const c of ['go(t__to0,t__way0)', 'go(t__to0,t__hall)']) { await t.perform(c); }
    expect(t.glance.changed).toEqual([]);
  });
  // A way into an adventure only heard of is none of them: it comes after the place's own, and fills none of the four
  // (OR-10726). Eight of them, heard of at an inn, had taken the page of the woods' edge (OR-11022).
  it('are the place\'s own, never a way to an adventure only heard of', async () => {
    const t = await Page.in(3), recall = CompanyRecall.of(t.campaign), [first, ...rest] = t.glance.onward!;
    const heard = { ...t.screen, exits: t.screen.exits.map(e => e.id === first
      ? { ...e, destination: { ...e.destination, id: 'region__way_far' } } : e) };
    expect(LeadsOn.onward(t.campaign, t.screen, recall).onward).toEqual([first!, ...rest]);
    expect(LeadsOn.onward(t.campaign, heard, recall).onward).toEqual(rest);
  });
  // A town's page is its people's and its trades' first, its ways a lens away: the hired hand's row on a town's green
  // had given its place to the way up to the old stones beside it.
  it('take no row of a town\'s streets', async () => {
    const t = await Page.in(1, mine(1).replace('Place fell "the fell" is room outdoors.',
      `Place town "the town" is settlement.
  Place fell "the green" is room within town outdoors.`));
    expect(t.glance.onward).toHaveLength(1);
    await t.perform('go(t__mouth,t__fell)');
    expect(t.screen.exits.map(e => e.destination.name)).toEqual(['the hall']);
    expect(t.glance.onward).toBeUndefined();
  });
});
