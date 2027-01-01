import type { Colour } from '../brush';
import type { PlanWindow } from '../../plan-types';
import { Casement } from './casement';
import type { Cartoon } from './glass';
import { Lancet } from './lancet';
import { Rose } from './rose';
import { Rounds } from './rounds';
import type { StoryName } from './story';
import { Told } from './told';

// One opening of a window: where the middle of its sill is, in squares from the middle of the window and up from the
// floor; how wide it is; and what is in it.
export interface Opening { at: number; sill: number; wide: number; round?: true;
  shape?: Pick<Lancet, 'within' | 'high'>; shows: Cartoon }

// A window of coloured glass as it is built: three tall lights, one telling a story between two of rounds; a rose; or,
// in a low wall, two small lights.
export class Bay {
  private static readonly stories: readonly StoryName[] = ['ship', 'sower', 'stag', 'cup', 'bees', 'ferry', 'bell'];
  // How much of the wall about its openings is cut back to them.
  static readonly splay = 0.09;
  private constructor(readonly openings: readonly Opening[]) {}
  // nth: which it is among those of its kind, so that none is the same as another.
  static of({ glazing, repeat, tracery, shows: story }: PlanWindow, nth: number): Bay {
    if (glazing) { return new Bay(Casement.openings(glazing, repeat ?? 0)); }
    if (tracery === 'rose') {
      const r = 1.12;
      return new Bay([{ at: 0, sill: 1.52 - r, wide: 2 * r, round: true, shows: new Rose() }]);
    }
    if (!tracery) { return new Bay([0, 1].map(i => this.rounds(i * 0.66 - 0.33, [0.16, 0.42, 1.8], nth * 2 + i))); }
    const shows = new Told(story ?? this.stories[nth % 7]!), shape = new Lancet(Told.high);
    const low = [0.17, 0.6, 3] as const;
    return new Bay([this.rounds(-0.84, low, nth * 2), { at: 0, sill: 0.17, wide: 0.72, shape, shows },
      this.rounds(0.84, low, nth * 2 + 3)]);
  }
  private static rounds(at: number, [sill, wide, high]: readonly [number, number, number], key: number): Opening {
    return { at, sill, wide, shape: new Lancet(high), shows: new Rounds(high, key) };
  }
  // The opening that a point along the wall is nearest to.
  by(a: number): Opening {
    return this.openings.reduce((near, o) =>
      Math.abs(a - o.at) - o.wide / 2 < Math.abs(a - near.at) - near.wide / 2 ? o : near);
  }
  reveal(a: number, z: number, near: number): { foot: boolean; right: boolean; cut: number; rim: Colour | undefined } {
    const { at, wide, sill, shows } = this.by(a), right = a > at;
    const foot = z < sill && Math.abs(a - at) < wide / 2 + Bay.splay;
    const depth = Math.max(0, -near), cut = Math.max(0, 1 - depth / Bay.splay / (foot ? 1.5 : 1));
    return { foot, right, cut, rim: shows instanceof Casement ? shows.rim(depth, right) : undefined };
  }
  // The same wall from without, where no more of it is seen than its foot: a low light in place of each, and how far
  // within it a point is. high: how high that foot is.
  static low({ at, wide, round }: Opening, a: number, [z, high]: readonly [number, number]): number {
    const r = high * 0.36;
    if (round) { return r - Math.hypot(a - at, z - high * 0.5); }
    return new Lancet(Math.max(0.9, high * 0.7 / wide)).within((a - at) / wide, (z - high * 0.14) / wide) * wide;
  }
  // How far within an opening a point is, in squares; less than nothing where it is without.
  static within({ at, sill, wide, round, shape }: Opening, a: number, z: number): number {
    const x = (a - at) / wide, y = (z - sill) / wide;
    return (round ? 0.5 - Math.hypot(x, y - 0.5) : shape!.within(x, y)) * wide;
  }
}
