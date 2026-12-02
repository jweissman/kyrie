import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { SceneTold, type ToldPart } from '../../src/frame/scene-told';
import type { Leaf } from '../../src/presentation/narrator';

// A scene is never told empty (the lead's ruling on OR-6602, 1 December: the resting scene is its painting and a short
// description). The first place after the opening had told nothing in either client: SceneTold left out every line of
// the place whose first sentence an opening page had told, and the first place's lines were all the opening's. Now
// only the sentences the opening told are left out, the rest of a line kept; and where nothing of the place is left,
// its own distinctive line, else the first of its telling not told, else its first sentence. Proved on the engine's
// telling, which every client draws (the page, the terminal, the Spectrum: SceneTold, OR-2413).
const world = `Place green "the green" is room at 0, 0 outdoors. Company party "You" of 1 at green.`;
const told = (parts: ToldPart[]) => parts.flatMap(p => p.kind === 'setting' || p.kind === 'place' ? p.lines : []);
const scene = async (situation: string[], beats: string[], sight?: string) => {
  const t = await Tiny.start(world, { horizon: [] }), leaf: Leaf = {
    ...t.leaf, situation, glance: { ...t.leaf.glance!, ...sight ? { sight: { id: 'sight', text: sight } } : {} },
    glanced: { situation, presence: [], held: [] } };
  return told(SceneTold.of({ screen: t.screen, leaf, subjects: [] }, { kind: 'place', opened: { beats } }));
};
const road = 'The road comes out from under the trees, and there is Reedby in its clearing.';
const cross = 'You see the market cross and the roofs of the stalls.';
describe('the first scene after the opening', () => {
  it('tells the rest of a line whose first sentence the opening told, never that sentence again', async () => {
    const lines = await scene([`${road} ${cross} Smoke rises from a dozen chimneys.`], [`${road} ${cross}`]);
    expect(lines).toEqual(['Smoke rises from a dozen chimneys.']);
  });
  it('is never told empty: its own line where the opening told all of its telling', async () => {
    const lines = await scene([`${road} ${cross}`], [`${road} ${cross}`], 'A well-post stands at the crossing. Its notice flaps.');
    expect(lines).toEqual(['A well-post stands at the crossing.']);
    expect(lines.length).toBeGreaterThan(0);
  });
  it('and with no line of its own left untold, its first sentence', async () => {
    expect(await scene([`${road} ${cross}`], [`${road} ${cross}`])).toEqual([road]);
  });
  it('tells a place whole where no opening came before it', async () => {
    expect(await scene([`${road} ${cross}`], [])).toEqual([`${road} ${cross}`]);
  });
});
