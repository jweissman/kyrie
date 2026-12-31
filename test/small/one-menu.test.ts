import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { TimeRow } from '../../src/frame/time-row';
import { ChoiceKind } from '../../src/presentation/choice-kind';
import { PlaceQuestion } from '../../src/frame/place-question';
import type { Frame } from '../../src/creation/protocol';
import { AskedRows } from '../support/asked-rows';
import { MenuCensus } from '../support/menu-census';

// One page, one menu, strict four (the owner's playtest of 27 November, OR-1490): the yard of test/small/offer-page,
// its well, pail, bench, hatch, dog, carter, gate and door. The page at rest draws one menu, from one source (the
// place's question): the engine's four and nothing beside them (doc/design/menu-items.md rule 4, OR-8098: the default
// view has no More…), every lens out (OR-8629) and the rest a lens away (MenuCensus.unlensed). The question still
// holds the rest of the scene's rows by kind on its pages past the four (OR-7989), the lenses' own, which a client
// given commands lists beside the four (PlaceQuestion.others); the company's own on the person lens's page (OR-8198),
// turned to from the rail; every row of the scene stands on one of them, so nothing is out of reach, and nothing is
// drawn beside the menu. test/one-menu-census and test/page-census hold the same over the census walks.
const yard = `
  Place yard "the yard" is room outdoors.
  Place lane "the lane" is room outdoors.
  Place kitchen "the kitchen" is room.
  Passage gate "the yard gate" is path between yard and lane.
  Passage door "the back door" is path between yard and kitchen.
  Thing well "the well" at yard { State full "The well is full.". Change draw "Draw a bucket" from full to full. }
  Thing pail "a pail" at yard { State dry "A dry pail.". State wet "A wet pail.".
    Change dip "Dip the pail" from dry to wet. }
  Thing bench "a bench" at yard { State bare "A bench.". State swept "A swept bench.".
    Change sweep "Sweep the bench" from bare to swept. }
  Thing hatch "a hatch" at yard { State shut "A hatch, shut.". State open "A hatch, open.".
    Change lift "Lift the hatch" from shut to open. }
  Person dog "Fly" at yard { Role "the yard dog". Species dog. Peaceable. }
  Person wat "Wat" at yard { Role "the carter". Ancestry human. Peaceable. Pronouns he. }
  Company party "You" of 1 at yard.`;

describe('the place at rest', () => {
  it('is one menu: the engine\'s four alone, the rest a lens away, every row of the scene on a page', async () => {
    const t = await Tiny.start(yard, { pages: true, horizon: ['probing', 'inhabitants'] });
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const page = (n: number) => ({ ...framed, question: MenuTree.question(framed, { kind: 'place', page: n }) }) as Frame;
    const first = page(0), asked = first.question!.place!;
    expect(asked.rows).toHaveLength(4);
    // Four, always (OR-8098), and no More… at rest (rule 4): no page turned on; no Back, nowhere to go back to
    // (OR-8198); what the four leave, a lens away.
    expect(asked.controls).toEqual([]);
    expect(asked.back).toBeUndefined();
    expect(MenuCensus.unlensed(first)).toEqual([]);
    const drawn = MenuCensus.count(MenuCensus.html(first));
    expect([drawn.menus, drawn.rows, Object.values(drawn.sources).reduce((a, b) => a + b, 0)]).toEqual([1, 4, 4]);
    // The rest of the one list four at a time, the lenses' pages: each a menu of four rows at most, under its kinds'
    // headings, Back to the page before and the next page while there is one; nothing folded under anything.
    const seen = new Set<string>(), headings: string[] = [], labels = asked.rows.map(r => r.label);
    for (let n = 1; n < asked.page.of; n++) {
      const p = page(n), q = p.question!.place!, c = MenuCensus.count(MenuCensus.html(p));
      expect([c.menus, c.promoted, c.rows]).toEqual([1, 0, q.rows.length + q.controls.length]);
      expect(q.rows.length).toBeLessThanOrEqual(4);
      // The way back no row (WayOut): to the page before, or from the person lens's to the four.
      // Next within its run: the place's pages, or the person lens's.
      const own = asked.page.own!, end = (n < own ? own : asked.page.of) - 1;
      expect(q.controls.map(r => r.command)).toEqual(n < end ? [`focus:page:${n + 1}`] : []);
      expect(q.back?.command).toBe(`focus:page:${n === own ? 0 : n - 1}`);
      expect(q.rows.map(r => r.id)).not.toContain(PlaceQuestion.back);
      expect(q.rows.filter(r => r.id.startsWith('place:kind:') || /^focus:page:/.test(r.command ?? '')))
        .toEqual([]);
      AskedRows.whole(framed, q.rows.filter(r => r.id !== TimeRow.id)).forEach(r => seen.add(r.id));
      q.rows.forEach(r => { seen.add(r.id); labels.push(r.label); });
      headings.push(...(q.groups ?? []).map(g => g.label));
    }
    // (The dog is among the four; both the yard's ways are behind the fourth of them, More ways…, with the turn to
    // the rest: OR-13760.)
    expect([...new Set(headings)]).toEqual(['Things here', 'Time', 'Yourself']);
    expect(page(asked.page.own!).question!.place!.self).toMatchObject({ on: true, command: 'focus:page:0' });
    expect(seen.has(PlaceQuestion.yourself.id)).toBe(true);
    // Every row of the scene, at one flat level, is one of the four or on a page after them.
    const four = new Set(AskedRows.all(framed, asked.rows).flatMap(r => [r.id, r.command]));
    // Its waits by the one row that asks for how long (TimeRow).
    const waits = new Set(MenuTree.question(framed, { kind: 'place', asking: TimeRow.id }).place!.rows.map(r => r.id));
    expect([seen.has(TimeRow.id), waits.size]).toEqual([true, 3]);
    const missing = framed.question!.resting!.choices.filter(c => !ChoiceKind.time.has(c.does ?? ''))
      .filter(c => !seen.has(c.id) && !four.has(c.id) && !four.has(c.command));
    expect(missing.map(c => c.label)).toEqual([]);
    // Each in whole words, standing alone: the dog's "Make much of" is "Make much of Fly" (OR-8081).
    expect(MenuCensus.unnamed(first)).toEqual([]);
    expect(labels.filter(l => /^Make much of/.test(l))).toEqual(['Make much of Fly']);
  });
  // The owner, 1 December, on the Spectrum: "five menu actions on one page, which violates the four". A speaker's rest
  // asked for (SpeechOwed) had stood after the four, five acts and Something else…: it stands among them, the fourth
  // going to the head of the next page, every row still on a page.
  it('holds four acts on a page with a speaker\'s rest asked for, the fourth on the next page', async () => {
    const t = await Tiny.start(yard, { pages: true, horizon: ['probing', 'inhabitants'] });
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const owed = { with: 'wat', by: 'Wat', turns: ['And the rest.'], said: 'Wat says.' };
    const plain = MenuTree.question(framed, { kind: 'place', page: 0 }).place!;
    const pages = [0, 1].map(n => MenuTree.question(framed, { kind: 'place', page: n, owed }).place!.rows);
    const acts = (rows: { command?: string }[]) => rows.filter(r => !/^focus:page:/.test(r.command ?? ''));
    // More ways…, by which the rest is had, keeps its place (OR-13760).
    const put = plain.rows[2]!.command, led = plain.rows.map(r => r.command).filter(c => c !== put);
    expect(acts(pages[0]!).map(r => r.command).sort()).toEqual([...led, 'focus:on'].sort());
    expect(acts(pages[0]!).length).toBeLessThanOrEqual(4);
    expect(pages[1]![0]!.command).toBe(put);
    const ids = pages.flat().map(r => r.id).filter(id => id !== PlaceQuestion.more);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
