import { describe, expect, test } from 'bun:test';
import { FigureMesh } from '../web/arenas/figure/figure-mesh';
import { Moves } from '../web/arenas/figure/moves';
import { Poses } from '../web/arenas/figure/poses';
import type { Stance } from '../web/arenas/figure/stances';
import { Nested } from './support/figure-nested';

// A cloak lies over the coat that is under it, and no more of either is seen than that (OR-14191).
const mesh = FigureMesh.mesh();
const wears: readonly (readonly [Stance, string, readonly string[]])[] = [
  ['easy free empty empty', 'cloak', ['tunic', 'tunic.mid', 'tunic.under', 'belt']],
  ['learned skirt staff empty', 'cloak', ['robe', 'robe.under', 'belt']],
  ['still skirt empty empty', 'cloak', ['robe', 'robe.under', 'belt']],
  ['square free blade shield', 'cloak.mail', ['mail', 'mail.under', 'girdle']],
  ['square free blade shield', 'cloak.mail', ['jerkin', 'jerkin.under', 'tunic', 'girdle']]];

describe('a cloak over a coat', () => {
  for (const [stance, cloak, under] of wears) {
    const coats = under.concat(under.filter(p => p !== 'belt' && p !== 'girdle').map(p => 'fitted ' + p));
    test(`no part of a cloak is inside the ${under[0]} of whoever stands or goes ${stance}`, () => {
      for (const move of Moves.all) {
        const many = Moves.moments[move];
        for (let i = 0; i < many; i++) {
          const nested = new Nested(mesh, Poses.bones(stance, move, i / many));
          const { deep, of } = nested.deep(nested.places(cloak), coats);
          // In hundredths of a square: a wide sleeve may press on its edge by less than a quarter of a point, as it is
          // played.
          expect(deep, `${move} ${i} in the ${of}`).toBeLessThan(0.45);
        }
      }
    });
  }
});
