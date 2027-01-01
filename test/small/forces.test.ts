import { describe, expect, test } from 'bun:test';
import type { Point } from 'kyr-cartographer';
import { HallForces } from '../../web/arenas/hall/hall-forces';
import { Orb } from '../../web/effects/spells/orb';
import type { Piece } from '../../web/effects/spells/piece';

// Things of force that go about the hall, by frames (DR-737).
class Forces {
  readonly you: Point = [0, 0];
  foe: Point = [5, 0];
  readonly all = new HallForces(() => this.foe);
  on(ms: number): this {
    for (let left = ms; left > 0; left -= 1000 / 60) { this.all.on(1000 / 60, this.you); }
    return this;
  }
  one(of: Piece['of'], still = false): Piece | undefined { return this.all.shown(still).among.find(p => p.of === of); }
  sword(): this {
    this.all.told({ kind: 'hovers', until: 390, tick: 0 }, this.you);
    this.all.told({ kind: 'aims', who: 'ogre-1', lasts: 0.45, tick: 0 }, this.you);
    return this;
  }
  shut(): this {
    this.all.told({ kind: 'shuts', who: 'ogre-1', at: this.foe, far: 1.25, until: 330, tick: 0 }, this.you);
    return this;
  }
}

describe('a sword of force', () => {
  test('has come to whom it strikes by the time that it does, drawn back, and comes down through them', () => {
    const forces = new Forces().sword().on(440), before = forces.one('bladeBody')!;
    expect(Math.abs(before.at[0] - (5 - 1.05))).toBeLessThan(0.15);
    expect(before.way![0]).toBeLessThan(-0.4);
    forces.all.told({ kind: 'hews', who: 'ogre-1', at: [5, 0], way: [1, 0], tick: 13 }, forces.you);
    const after = forces.on(120).one('bladeBody')!;
    expect([after.way![0] > 0.5, after.way![1] < 0, !!forces.one('bladeSweep')]).toEqual([true, true, true]);
    expect(forces.on(500).one('bladeSweep')).toBeUndefined();
  });
  test('goes when its time is up, and for whoever would have nothing move it is held upright', () => {
    const forces = new Forces().sword().on(440);
    expect(forces.one('bladeBody', true)!.way![1]).toBeGreaterThan(0.9);
    expect(forces.on(13000).all.shown(false).among).toEqual([]);
  });
});

describe('a ball of force', () => {
  test('goes with whoever is in it, and turns once for each time round itself that it has gone', () => {
    const forces = new Forces().shut(), round = 2 * Math.PI * 1.25, was = forces.on(400).one('orbBody')!;
    for (let i = 0; i < 100; i++) { forces.foe = [forces.foe[0] + round / 100, 0]; forces.on(16); }
    const is = forces.one('orbBody')!;
    expect(is.at[0]).toBeCloseTo(5 + round, 5);
    // The same way up again, which is told by four numbers or by all of them the other way.
    expect(Math.abs(is.turned!.reduce((n, x, i) => n + x * was.turned![i]!, 0))).toBeCloseTo(1, 2);
    expect(Orb.rolled([0, 0, 0, 1], [round / 2, 0], 1.25).map(x => Math.round(Math.abs(x)))).toEqual([0, 1, 0, 0]);
  });
  test('has whoever is in it between its two sides, and swells and is gone as it opens', () => {
    const forces = new Forces().shut(), rows = forces.on(400).all.shown(false).among.map(p => p.row!);
    expect([rows.length, rows[0]! < 0, rows[1]! > 0]).toEqual([2, true, true]);
    forces.all.told({ kind: 'opens', who: 'ogre-1', at: [5, 0], tick: 330 }, forces.you);
    expect(forces.on(200).one('orbBody')!.form[0]).toBeGreaterThan(1.3);
    expect(forces.on(500).all.shown(false).among).toEqual([]);
  });
});
