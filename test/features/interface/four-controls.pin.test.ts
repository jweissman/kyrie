import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { MenuTree } from '../../../src/frame/menu-tree';
import { PlaceQuestion } from '../../../src/frame/place-question';
import { TerminalPlace } from '../../../src/cli/terminal-place';
import type { Frame } from '../../../src/creation/protocol';
import { MenuCensus } from '../../support/menu-census';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The question's controls (the owner's
// play of 4 December, OR-7458: the first page showed five rows, "Something else…" among them; the menu's grammar is
// four acts and the baseline controls, doc/design/four-controls.md). See more (Something else…) and Back are the
// place's question's own controls, carried apart from its acts and never counted in the four; the page draws them
// because the engine asks them, in one fixed place (the menu's last line), the terminal offers them as next and back,
// and the Spectrum lists them at its rows' foot (PlaceQuestion.drawn).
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
  Thing hatch "a hatch" at yard { State closed "A hatch, closed.". State open "A hatch, open.".
    Change lift "Lift the hatch" from closed to open. }
  Person dog "Fly" at yard { Role "the yard dog". Species dog. Peaceable. }
  Person wat "Wat" at yard { Role "the carter". Ancestry human. Peaceable. Pronouns he. }
  Company party "You" of 1 at yard.`;
describe('Interface › The question\'s controls', () => {
  it('holds four acts on the first page, see more and Back apart, drawn in one place by every client', async () => {
    const t = await Tiny.start(yard, { horizon: ['probing'] });
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const page = (n: number) => ({ ...framed, question: MenuTree.question(framed, { kind: 'place', page: n }) }) as Frame;
    const first = page(0).question!.place!, second = page(1).question!.place!;
    expect([first.rows.length, first.promoted]).toEqual([4, 4]);
    // Four, always (OR-8098): Back greyed with nowhere to go back to, and the next page named by the kind it begins
    // (the yard's ways both among the four, its people first: "People ›"), never a row.
    expect(first.controls.map(c => [c.label, c.command ?? c.disabled])).toEqual([['Back', 'Nowhere to go back to'],
      [expect.stringMatching(/^(People|Things|Yourself) ›$/), 'focus:page:1']]);
    expect(second.rows.length).toBeLessThanOrEqual(4);
    expect(second.controls.map(c => [c.label, c.command])).toContainEqual(['Back', 'focus:page:0']);
    // The page: the acts as rows, the controls on the menu's last line, each by the engine's id.
    const html = MenuCensus.html(page(1));
    expect(html).toMatch(/<li class="question-controls"[^>]*>(?:(?!<\/li>)[\s\S])*data-choice="place:back"/);
    // The terminal: see more as next, Back as back; the Spectrum: the acts, then the controls at their foot.
    const said = TerminalPlace.offered(second, new Map(), { all: [], shown: [] });
    expect(said?.back?.command).toBe('focus:page:0');
    expect(PlaceQuestion.drawn(second).slice(-second.controls.length)).toEqual(second.controls);
  });
});
