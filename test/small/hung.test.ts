import { describe, expect, test } from 'bun:test';
import type { Point } from 'kyr-cartographer';
import { HallFlights } from '../../web/arenas/hall/hall-flights';
import { HallHung } from '../../web/arenas/hall/hall-hung';
import { Facet } from '../../web/effects/spells/facet';

// An arrow that is stopped in the air, by frames (DR-735).
class Shot {
  readonly flights = new HallFlights();
  constructor(way: Point = [1, 0]) {
    const at: Point = [-way[0] * 6, -way[1] * 6];
    this.flights.told({ kind: 'throws', who: 'archer-1', stone: 1, what: 'arrow', at, way, far: 8 });
    this.flights.told({ kind: 'hangs', stone: 1, at: [-way[0], -way[1]] });
  }
  on(frames: number): this {
    for (let i = 0; i < frames; i++) { this.flights.on(1000 / 60); }
    return this;
  }
}

describe('what a ward stops in the air', () => {
  test('hangs where it was stopped, as high as it came, and then lies there on the floor', () => {
    const shot = new Shot().on(30), { flights, flights: { hung } } = shot, [one] = hung.all;
    const { up } = HallHung.now(one!);
    expect([one!.at[0], flights.all.size, flights.down.length, up > 0.45]).toEqual([-1, 0, 0, true]);
    for (let i = 0; i < 20; i++) { shot.on(1); expect(HallHung.now(one!).up).toBe(up); }
    const [down] = shot.on(80).flights.down;
    expect([hung.all.length, down!.at, down!.up, down!.in]).toEqual([0, one!.at, 0, 'floor']);
  });
  test('has a facet across its way that is never edge on, and that pales before it drops', () => {
    for (const way of [[1, 0], [0, 1], [-0.6, -0.8]] as const) {
      const shot = new Shot([...way]).on(30), { hung } = shot.flights, [facet] = hung.facets(), much: number[] = [1];
      const [piece] = Facet.at(facet!).among;
      expect([facet!.much, piece!.of, Math.abs(piece!.form[0]) >= 0.42]).toEqual([1, 'wardFacet', true]);
      for (let i = 0; i < 80; i++) { shot.on(1); much.push(hung.facets()[0]?.much ?? 0); }
      expect(much.every((m, i) => i === 0 || m <= much[i - 1]! && much[i - 1]! - m < 0.2)).toBe(true);
      expect(much.at(-1)).toBe(0);
    }
  });
});
