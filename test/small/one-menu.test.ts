import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { PlaceQuestion } from '../../src/frame/place-question';
import type { Frame } from '../../src/creation/protocol';
import { MenuCensus } from '../support/menu-census';

// One page, one menu, strict four (the owner's playtest of 27 November, OR-1490): the yard of test/small/offer-page,
// its well, pail, bench, hatch, dog, carter, gate and door. The page at rest draws one menu, from one source (the
// place's question): the engine's four, then Something else…, which turns to one flat page of the rest of the scene's
// rows by kind (OR-7989), the company's own page among them, and Back; every row of the scene stands on one of the two,
// so nothing is out of reach, and nothing is drawn beside the menu. Something else… and Back are the question's
// controls, never among its acts nor counted in the four (the owner's play, 4 December: five rows on the first page;
// doc/design/four-controls.md). test/one-menu-census holds the same over the census walks.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place lane "the lane" is room at 0, 1 outdoors.
  Place kitchen "the kitchen" is room at 1, 0.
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
  it('is one menu: the engine\'s four, then the rest on one flat page, every row of the scene on one of them', async () => {
    const t = await Tiny.start(yard);
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const page = (n: number) => ({ ...framed, question: MenuTree.question(framed, { kind: 'place', page: n }) }) as Frame;
    const first = page(0), asked = first.question!.place!;
    expect(asked.promoted).toBe(4);
    expect(asked.rows).toHaveLength(4);
    expect(asked.controls.map(r => [r.id, r.label, r.command])).toEqual([['place:more', 'Something else…', 'focus:page:1']]);
    // The rest is one flat page after the four (OR-7989: never a page under a page, nor a kind's own pages).
    expect([asked.page.of, asked.page.top]).toEqual([2, 2]);
    const drawn = MenuCensus.count(MenuCensus.html(first));
    expect([drawn.menus, drawn.promoted, drawn.sources]).toEqual([1, 4, { offer: 4, question: 1 }]);
    // Turned to: one menu of all the rest, each kind under its heading, and Back its only control.
    const p = page(1), q = p.question!.place!, c = MenuCensus.count(MenuCensus.html(p));
    expect([c.menus, c.promoted, c.rows]).toEqual([1, 0, q.rows.length + q.controls.length]);
    expect(q.controls.map(r => [r.id, r.label, r.command])).toEqual([['place:back', 'Back', 'focus:page:0']]);
    expect(q.rows.filter(r => r.id.startsWith('place:kind:') || /^focus:page:/.test(r.command ?? ''))).toEqual([]);
    // (Both the yard's ways are among the four.)
    expect(q.groups?.map(g => g.label)).toEqual(['People here', 'Things here', 'Yourself']);
    // No page past it: a page asked further on is the same page.
    expect(page(3).question!.place!.rows.map(r => r.id)).toEqual(q.rows.map(r => r.id));
    const seen = new Set(q.rows.map(r => r.id));
    expect(seen.has(PlaceQuestion.yourself.id)).toBe(true);
    // Every row of the scene, at one flat level, is one of the four or on a page after them.
    const four = new Set(asked.rows.slice(0, 4).flatMap(r => [r.id, r.command]));
    const missing = framed.question!.resting!.choices
      .filter(c => !seen.has(c.id) && !four.has(c.id) && !four.has(c.command));
    expect(missing.map(c => c.label)).toEqual([]);
    // Each in whole words, standing alone: the dog's "Make much of" is "Make much of Fly" (OR-8081).
    expect(MenuCensus.unnamed(first)).toEqual([]);
    expect(q.rows.filter(r => /^Make much of/.test(r.label)).map(r => r.label)).toEqual(['Make much of Fly']);
  });
  // The owner, 1 December, on the Spectrum: "five menu actions on one page, which violates the four". A speaker's rest
  // asked for (SpeechOwed) had stood after the four, five acts and Something else…: it stands among them, the fourth
  // going to the head of the next page, every row still on a page.
  it('holds four acts on a page with a speaker\'s rest asked for, the fourth on the next page', async () => {
    const t = await Tiny.start(yard);
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const owed = { with: 'wat', by: 'Wat', turns: ['And the rest.'], said: 'Wat says.' };
    const plain = MenuTree.question(framed, { kind: 'place', page: 0 }).place!;
    const pages = [0, 1].map(n => MenuTree.question(framed, { kind: 'place', page: n, owed }).place!.rows);
    const acts = (rows: { command?: string }[]) => rows.filter(r => !/^focus:page:/.test(r.command ?? ''));
    expect(acts(pages[0]!).map(r => r.command)).toEqual([...plain.rows.slice(0, 3).map(r => r.command), 'focus:on']);
    expect(acts(pages[0]!).length).toBeLessThanOrEqual(4);
    expect(pages[1]![0]!.command).toBe(plain.rows[3]!.command);
    const ids = pages.flat().map(r => r.id).filter(id => id !== PlaceQuestion.more);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
