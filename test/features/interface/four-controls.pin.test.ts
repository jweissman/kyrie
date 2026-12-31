import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { MenuTree } from '../../../src/frame/menu-tree';
import { PlaceQuestion } from '../../../src/frame/place-question';
import { WaysRow } from '../../../src/frame/ways-row';
import { TerminalPlace } from '../../../src/cli/terminal-place';
import type { Frame } from '../../../src/creation/protocol';
import { MenuCensus } from '../../support/menu-census';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The question's controls (the owner's
// play of 4 December, OR-7458: the first page showed five rows, "Something else…" among them). Since OR-8098's
// specification (doc/design/menu-items.md), rules 2 to 4: a page shows four menu action items at most, everything
// counted, Back the fourth where there is somewhere to go back to, and the default view has no More…: with every lens
// out (OR-8629) the first page is the four alone, no page turned on from it, and every row the place has past them a
// lens away (MenuCensus.unlensed). A page past the four, reached by a command, keeps rule 3: Back the last of its rows.
// The person lens is the party's aside's in both of the page's dresses (DR-382), last in the one list of a place's
// rows (PlaceQuestion.drawn).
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
  Thing hatch "a hatch" at yard { State closed "A hatch, closed.". State open "A hatch, open.".
    Change lift "Lift the hatch" from closed to open. }
  Person dog "Fly" at yard { Role "the yard dog". Species dog. Peaceable. }
  Person wat "Wat" at yard { Role "the carter". Ancestry human. Peaceable. Pronouns he. }
  Company party "You" of 1 at yard.`;
describe('Interface › The question\'s controls', () => {
  it('holds the four alone on the first page, no More…, the rest a lens away, alike in every client', async () => {
    const t = await Tiny.start(yard, { horizon: ['probing'] });
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const page = (n: number) => ({ ...framed, question: MenuTree.question(framed, { kind: 'place', page: n }) }) as Frame;
    const first = page(0).question!.place!, second = page(1).question!.place!;
    // Its ways are behind one row of the four (OR-13760), after the one that leads.
    expect([first.rows.length, first.promoted, first.rows.filter(r => r.id === WaysRow.id).length]).toEqual([4, 1, 1]);
    // Four, and nothing beside them (rule 4): no page turned on, neither Back (nowhere to go back to) nor Yourself
    // among them (OR-8198); every lens out on the rail, and what the four leave a lens away.
    expect(first.controls).toEqual([]);
    expect(Object.keys(framed.leaf.glance?.lenses ?? {}).length).toBeGreaterThan(1);
    expect(MenuCensus.unlensed(page(0))).toEqual([]);
    // The page, the terminal and the runner alike: no next anywhere (PlaceQuestion.next, the terminal's and the
    // runner's page), the page drawing four rows and no control.
    expect(PlaceQuestion.next(first)).toBeUndefined();
    expect(TerminalPlace.offered(first, new Map(), { all: [], shown: [] })?.next).toBeUndefined();
    const html = MenuCensus.html(page(0));
    expect(html).not.toContain('data-choice="place:more"');
    expect(MenuCensus.count(html).rows).toBe(4);
    expect(second.rows.length).toBeLessThanOrEqual(4);
    expect(second.controls.map(c => c.id)).not.toContain(PlaceQuestion.back);
    expect(second.back?.command).toBe('focus:page:0');
    // A page past the four: Back the × in the page's corner, and no row (WayOut, DR-540).
    expect(MenuCensus.html(page(1))).toMatch(/data-control="page-away" data-action="place:back"/);
    expect(second.rows.map(r => r.id)).not.toContain(PlaceQuestion.back);
    // The terminal: the way back as back; the one list: the acts, the controls,
    // then the person lens, which the page's two dresses give to the party's aside.
    const said = TerminalPlace.offered(second, new Map(), { all: [], shown: [] });
    expect(said?.back?.command).toBe('focus:page:0');
    expect(PlaceQuestion.drawn(second).slice(second.rows.length)).toEqual([...second.controls, second.self!]);
  });
});
