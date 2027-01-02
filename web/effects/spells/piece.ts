import type { Box, Point } from '../effect-types';

export type Drawn = 'flame' | 'roll' | 'nova' | 'fireBody' | 'fireFloor' | 'fireSpark'
  | 'bolt' | 'boltTail' | 'boltBurst' | 'boltHeavy' | 'boltLeft'
  | 'bit' | 'fireJet' | 'webSilk' | 'webShade' | 'wardBody' | 'wardFleck' | 'wardThrown' | 'wardFacet'
  | 'globeBody' | 'globePane' | 'globeFleck' | 'ray' | 'mist' | 'pool' | 'steelCut';
// One thing that is drawn of a spell, by plain values (DR-717). of: which program draws it. at: where on the floor it
// is, and up: how far over that. box: what it covers about there, in squares, up being more. way: turns the box that
// way on the screen, for what flies. row: the row of the floor by which it is before or behind others, where not its
// own. form, turned, self and stood are its program's. line, wide: a ribbon through those places in the air, the last
// of them its head, and half as wide as that at the most; it has no box. wides: half of how wide it is at its two
// ends, where it is the length of a stream; turns: the places before its first and after its last, by which it is
// turned there as the next length is. floor: how high the floor is that it is over, where that is not the one beneath
// it (HallHigh). laid: whether each place of its line is so high over the floor beneath that very place, as of what
// lies on a stair; any other goes straight from the floor at the one end to the floor at the other.
export interface Piece { of: Drawn; at: Point; up?: number; box: Box; way?: Point; row?: number; floor?: number;
  laid?: true; line?: readonly Air[]; wide?: number; wides?: Point; turns?: readonly [Air?, Air?];
  form: Four; turned?: Four; self?: Four; stood?: Three }
export interface Air { at: Point; up: number }
export type Four = readonly [number, number, number, number];
type Three = readonly [number, number, number];
// All that is seen of a spell in one frame. under: on the floor, beneath everybody; among: with whoever stands there,
// before those behind it and behind those before it; over: what flies about before all of them. thins: about whom fire
// and smoke are thin, so that whoever plays is never out of their own sight: where, and how high.
export interface Pieces { under: readonly Piece[]; among: readonly Piece[]; over: readonly Piece[];
  thins?: { at: Point; up: number } }
