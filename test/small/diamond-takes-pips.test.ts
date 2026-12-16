import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { QuestionMenu } from '../../src/frame/question-menu';
import { RailMarks } from '../../src/frame/rail-marks';
import { Fold } from '../../src/presentation/fold';
import type { Frame } from '../../src/creation/protocol';
import type { ReaderApp } from '../../web/reader/reader-app';
import { SceneRail } from '../../web/reader/stage/scene-rail';

// The diamond takes the colours of the pips of the lenses it folds (OR-9215; OR-1084's ruling; the owner, 21 December:
// "Diamond doesn't inherit the colors of the lens pips it encloses … diamond (lens-holder, so tinted by all the current
// pips of the all the lenses)"). In a yard where a carved stone can be read and a comb taken, Look's pip was green and
// the diamond dim: it had been filled from the lenses' aspects that the four did not already draw (Rail.diamond), a
// derivation of its own. Now it is the fold of each folded lens's own pip (RailMarks.diamond), the page's and the
// Spectrum's alike, and drawn so on the page.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place lane "the lane" is room at 1, 0 outdoors.
  Passage gate "the gate" is path between yard and lane.
  Company party "You" of 1 at yard.
  Kind bone_comb "a bone comb" is treasure worth 2 weighing 1.
  Item comb "a bone comb" is bone_comb at yard.
  Entity boundary_lore: fact "The stone marks the old boundary.".
  Thing stone "a carved stone" at yard { State cut "Letters are cut in the stone.". State read "You have read the stone.".
    Change read "Read the letters on the stone" from cut to read. }
  Observe stone_said at yard when state(stone, read) "The letters say the stone marks the old boundary." teaches boundary_lore.
  Goal false.`;
describe('the diamond', () => {
  it('is filled with the pips of the lenses it folds, on the page as the engine says', async () => {
    const t = await Tiny.start(yard, { horizon: ['probing', 'belongings'] });
    const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame), list = RailMarks.of(frame);
    // Look's pip, the fold of its lens's drawn rows (as the page's Look mark draws it), and the person lens's.
    const pips = RailMarks.folded(list).flatMap(m => Fold.mark((m.part === 'look' ? RailMarks.drawn(frame, 'things')
      : m.leaves) ?? [], true)?.tone ?? []);
    expect(pips.length).toBeGreaterThan(0);
    expect(RailMarks.diamond(frame, list, true).tones).toEqual([...new Set(pips)]);
    const app = { state: { frame, open: [], keyed: false, cursor: 0 }, menu: QuestionMenu.drawn(frame, 'here', []),
      props: { query: new URLSearchParams() }, setState: () => undefined, choose: () => undefined,
      hover: () => undefined, explore: () => undefined, show: () => undefined } as unknown as ReaderApp;
    const html = renderToStaticMarkup(createElement(SceneRail.View, { app }));
    const look = /<button[^>]*data-part="look"[^>]*>/.exec(html)?.[0] ?? '';
    expect(/data-tone="(\w+)"/.exec(look)?.[1]).toBe(pips[0]);
    expect(html).toContain(`--glint:var(--tone-${pips[0]})`);
  });
});
