import { describe, expect, it } from 'bun:test';
import { SceneTold } from '../../src/frame/scene-told';
import type { Leaf } from '../../src/presentation/narrator';
import type { Screen } from '../../src/presentation/screen-types';
import { ZxPlay } from '../../web/reader/spectrum/zx-play';

// What the company sees first on coming back to a place, changed since it was last there (OR-10163, the careful
// reader's fourth cold run, P118: back in the mill yard after the hanging, the page said only "Captain Morrow is
// here" and his danger, while the terminal, drawing the glance, said "Aled Hale hangs from the rim of his own wheel.").
// The narrator left the line out of the place's telling as changed since, and the glance out of what has changed as
// its sight, which the engine's told parts (SceneTold, the page's and the Spectrum's) never drew. The leaf here is the
// yard's as the run's path reads it (test/opening-players, the fourth run replayed, walks it whole).
const hung = 'Aled Hale hangs from the rim of his own wheel.', morrow = 'Captain Morrow is here.';
const leaf = (glanced: NonNullable<Leaf['glanced']>, changed: string[] = []) => ({
  situation: [], presence: [], changed: [hung], moved: true, glanced,
  glance: { arrival: 'come', sight: { id: 'oubliette__yard_4', text: hung }, changed, acts: [],
    life: { text: morrow, subject: 'oubliette__captain', danger: true } } }) as unknown as Leaf;
const screen = { dark: false, exits: [], items: [], party: [] } as unknown as Screen;
const parts = (l: Leaf) => SceneTold.of({ screen, leaf: l, subjects: [] }, { kind: 'place' });
const said = (l: Leaf) => {
  const told = parts(l);
  return [JSON.stringify(told), told.flatMap(p => ZxPlay.part(p)).map(x => x.text).join(' ')]
    .map(x => x.split(hung).length - 1);
};
describe('a sight changed since the company was last there', () => {
  it('is told on coming back, by the page and the Spectrum alike, once', () => {
    expect(said(leaf({ situation: [], presence: [], held: [] }))).toEqual([1, 1]);
  });
  it('is not told again where the telling or what has changed says it', () => {
    expect(said(leaf({ situation: [hung], presence: [], held: [] }))).toEqual([1, 1]);
    expect(said(leaf({ situation: [], presence: [], held: [] }, [hung]))).toEqual([1, 1]);
    // Held for a deliberate look, it waits for one.
    expect(parts(leaf({ situation: [], presence: [], held: [hung] })).find(p => p.kind === 'setting'))
      .toMatchObject({ lines: [], held: [hung] });
  });
});
