import type { FixtureKind, Made, RoomShape, RoomUse } from './plan-types';
import type { StructureThing } from './structure-types';

// How a thing is set in a room: against its head; standing before it, or on both sides of what does; in the middle; at
// the four corners; in two rows along its sides, against the wall or a step off it, or along its middle; here and there
// against a wall; or anywhere.
export type Setting = 'head' | 'before' | 'flank' | 'middle' | 'corners' | 'ranks' | 'rows' | 'pews' | 'walls' | 'strewn';
// across, along: how many squares it takes, as it stands with its back to the wall; n: how many, where not as many as
// there is room for; odds: that there are any; clear: with nothing about it but what one sits on.
export interface Piece { kind: StructureThing; how: Setting; across?: number; along?: number; n?: number; odds?: number;
  clear?: true }
type Size = readonly [least: number, most: number];
export interface Use { long: Size; short: Size; shapes: Record<Made, readonly RoomShape[]>; pieces: readonly Piece[] }

// What each use of a room makes of it: how long and how wide it is, what shapes it may have, and what stands in it, the
// first thing first. Nothing here is a thing to be found, a way on or anybody to be met: those are the world's to say.
export class RoomUses {
  private static shapes(built: RoomShape[], cut: RoomShape[] = built): Use['shapes'] { return { built, cut, cave: ['cave'] }; }
  private static readonly small: Pick<Use, 'long' | 'short'> = { long: [3, 5], short: [3, 4] };
  private static readonly middling: Pick<Use, 'long' | 'short'> = { long: [5, 7], short: [4, 5] };
  private static readonly great: Pick<Use, 'long' | 'short'> = { long: [8, 10], short: [6, 7] };
  static readonly all: Record<RoomUse, Use> = {
    plain: { ...this.middling, shapes: this.shapes(['square', 'ell', 'cut'], ['square', 'ell', 'cave']),
      pieces: [{ kind: 'pillar', how: 'corners', odds: 0.25 }, { kind: 'shelf', how: 'walls', across: 2, n: 1, odds: 0.25 },
        { kind: 'bench', how: 'walls', across: 2, n: 1, odds: 0.35 }, { kind: 'crate', how: 'walls', n: 2, odds: 0.4 },
        { kind: 'barrel', how: 'walls', n: 1, odds: 0.3 }, { kind: 'urn', how: 'walls', n: 1, odds: 0.3 },
        { kind: 'stool', how: 'strewn', n: 1, odds: 0.3 }] },
    stair: { long: [5, 6], short: [4, 5], shapes: this.shapes(['square', 'square', 'cut']),
      pieces: [{ kind: 'pillar', how: 'corners', odds: 0.4 }, { kind: 'brazier', how: 'corners', odds: 0.4 },
        { kind: 'statue', how: 'ranks', n: 2, odds: 0.3 }, { kind: 'bench', how: 'walls', across: 2, n: 1, odds: 0.4 }] },
    hall: { ...this.great, shapes: this.shapes(['square', 'cross', 'square'], ['square', 'cut']),
      pieces: [{ kind: 'pillar', how: 'rows' }, { kind: 'table', how: 'middle', across: 1, along: 4, clear: true },
        { kind: 'hearth', how: 'head', across: 2 }, { kind: 'bench', how: 'ranks', across: 2, odds: 0.5 }] },
    gallery: { long: [8, 11], short: [3, 4], shapes: this.shapes(['square']),
      pieces: [{ kind: 'statue', how: 'ranks' }, { kind: 'brazier', how: 'head' }] },
    chapel: { long: [7, 9], short: [5, 6], shapes: this.shapes(['apse', 'apse', 'cross'], ['apse', 'square', 'cut']),
      pieces: [{ kind: 'altar', how: 'before', across: 2 }, { kind: 'brazier', how: 'flank', across: 2 },
        { kind: 'bench', how: 'rows', across: 2 }] },
    tomb: { long: [6, 8], short: [5, 6], shapes: this.shapes(['square']),
      pieces: [{ kind: 'bier', how: 'middle', across: 1, along: 2, odds: 0.6, clear: true },
        { kind: 'tomb', how: 'ranks', along: 2 }, { kind: 'urn', how: 'corners' }] },
    cell: { ...this.small, shapes: this.shapes(['square']),
      pieces: [{ kind: 'bed', how: 'walls', along: 2, n: 1 }, { kind: 'stool', how: 'strewn', n: 1, odds: 0.6 }] },
    store: { long: [4, 6], short: [3, 5], shapes: this.shapes(['square', 'ell'], ['square']),
      pieces: [{ kind: 'shelf', how: 'ranks', across: 2, odds: 0.5 }, { kind: 'crate', how: 'walls', n: 4 },
        { kind: 'barrel', how: 'walls', n: 3 }] },
    cache: { ...this.small, shapes: this.shapes(['square', 'cut', 'round'], ['square', 'cut']),
      pieces: [{ kind: 'urn', how: 'corners' }, { kind: 'shelf', how: 'walls', across: 2, n: 1 }] },
    leader: { ...this.great, shapes: this.shapes(['cut', 'cross', 'round', 'apse'], ['cut', 'round', 'apse']),
      pieces: [{ kind: 'throne', how: 'head', across: 2 }, { kind: 'pillar', how: 'rows' },
        { kind: 'brazier', how: 'corners' }] },
    guard: { ...this.middling, shapes: this.shapes(['square']),
      pieces: [{ kind: 'table', how: 'middle', across: 1, along: 2, clear: true }, { kind: 'rack', how: 'walls', across: 2, n: 2 },
        { kind: 'bed', how: 'walls', along: 2, n: 2 }, { kind: 'stool', how: 'strewn', n: 2 }] },
    camp: { ...this.middling, shapes: this.shapes(['square', 'ell'], ['ell', 'cave']),
      pieces: [{ kind: 'fire', how: 'middle' }, { kind: 'bed', how: 'walls', along: 2, n: 3 },
        { kind: 'crate', how: 'walls', n: 2 }, { kind: 'barrel', how: 'walls', n: 1 }] },
    work: { long: [6, 8], short: [5, 6], shapes: this.shapes(['square', 'ell'], ['square', 'cave']),
      pieces: [{ kind: 'hearth', how: 'head', across: 2 }, { kind: 'anvil', how: 'middle' },
        { kind: 'table', how: 'walls', across: 2, n: 2 }, { kind: 'barrel', how: 'walls', n: 2 }] },
    books: { long: [6, 8], short: [5, 6], shapes: this.shapes(['square', 'round', 'cut']),
      pieces: [{ kind: 'shelf', how: 'ranks', across: 2 }, { kind: 'shelf', how: 'head', across: 2 },
        { kind: 'table', how: 'middle', across: 1, along: 2, clear: true }, { kind: 'stool', how: 'strewn', n: 2 }] },
    pool: { long: [6, 9], short: [6, 7], shapes: this.shapes(['round', 'cut'], ['round', 'cave']),
      pieces: [{ kind: 'pillar', how: 'corners', odds: 0.5 }, { kind: 'statue', how: 'head', odds: 0.6 }] },
    den: { long: [6, 8], short: [5, 7], shapes: this.shapes(['ell', 'square'], ['cave']),
      pieces: [{ kind: 'bones', how: 'strewn', n: 4 }, { kind: 'web', how: 'corners', odds: 0.5 }] } };
  // What stands in a cave where masons would have set the one: the rock's own work, or what can be carried in.
  static readonly rough: Partial<Record<StructureThing, FixtureKind>> = { pillar: 'spike', statue: 'spike', shelf: 'crate' };
  // What time, water and the rock itself leave lying about, whatever the room was for.
  static left(made: Made, age: number, wet: number): Piece[] {
    return [...made === 'cave' ? [{ kind: 'spike' as const, how: 'strewn' as const, n: 3 }] : [],
      ...wet > 1 ? [{ kind: 'mushroom' as const, how: 'walls' as const, n: wet - 1 }] : [],
      { kind: 'rubble', how: 'walls', n: age }, { kind: 'web', how: 'corners', odds: age * 0.12 },
      ...made !== 'cave' && age > 1 ? [{ kind: 'roots' as const, how: 'walls' as const, n: 1, odds: 0.35 }] : []];
  }
}
