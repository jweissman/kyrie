import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { MenuTree } from '../../../src/frame/menu-tree';
import { PlaceQuestion } from '../../../src/frame/place-question';
import { TerminalPlace } from '../../../src/cli/terminal-place';
import type { Frame } from '../../../src/creation/protocol';
import { MenuCensus } from '../../support/menu-census';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The question's controls (the owner's
// play of 4 December, OR-7458: the first page showed five rows, "Something else…" among them; the menu's grammar is
// four acts and the baseline controls, doc/design/four-controls.md). See more (Something else…) is the place's
// question's own control, carried apart from its acts and never counted in the four; the page draws it because the
// engine asks it, in one fixed place (the menu's last line), the terminal offers it as next, and the Spectrum lists it
// at its rows' foot (PlaceQuestion.drawn). Back left the menu (OR-8198): the way back is the compass's, the rail's
// back icon, offered as back by the terminal.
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
  it('holds four acts on the first page, see more apart, drawn in one place by every client', async () => {
    const t = await Tiny.start(yard, { horizon: ['probing'] });
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const page = (n: number) => ({ ...framed, question: MenuTree.question(framed, { kind: 'place', page: n }) }) as Frame;
    const first = page(0).question!.place!, second = page(1).question!.place!;
    expect([first.rows.length, first.promoted]).toEqual([4, 4]);
    // Four, always (OR-8098): the next page named by the kind it begins (the yard's ways both among the four, its
    // people first: "People ›"), never a row; neither Back (nowhere to go back to) nor Yourself beside it (OR-8198).
    expect(first.controls.map(c => [c.label, c.command ?? c.disabled])).toEqual([
      [expect.stringMatching(/^(People|Things) ›$/), 'focus:page:1']]);
    expect(second.rows.length).toBeLessThanOrEqual(4);
    expect(second.controls.map(c => c.id)).not.toContain(PlaceQuestion.back);
    expect(second.back?.command).toBe('focus:page:0');
    // The page: the acts as rows, the control on the menu's last line, by the engine's id; Back the last of the rows,
    // the fourth at most (OR-8724: re-pinned, the way back off the rail and in the menu again).
    const html = MenuCensus.html(page(0));
    expect(html).toMatch(/<li class="question-controls"[^>]*>(?:(?!<\/li>)[\s\S])*data-choice="place:more"/);
    expect(MenuCensus.html(page(1))).toMatch(/<ol[^>]*class="led[^"]*"(?:(?!<\/ol>)[\s\S])*data-choice="place:back"/);
    expect(second.rows.at(-1)?.id).toBe(PlaceQuestion.back);
    // The terminal: see more as next, the way back as back; the Spectrum: the acts (the way back the last of them),
    // the control, then the person lens at their foot.
    const said = TerminalPlace.offered(second, new Map(), { all: [], shown: [] });
    expect(said?.back?.command).toBe('focus:page:0');
    expect(PlaceQuestion.drawn(second).slice(second.rows.length)).toEqual([...second.controls, second.self!]);
  });
});
