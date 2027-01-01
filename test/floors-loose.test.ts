import { describe, expect, it } from 'bun:test';
import { ArenaDraws } from '../web/arenas/arena-draws';
import { ArenaGround } from '../web/arenas/arena-ground';
import { ArenaLoose } from '../web/arenas/arena-loose';
import { ArenaThings } from '../web/arenas/arena-things';
import patterns from '../data/generation/prop-patterns.json';
import { PropPatterns, type Recipes, CutStone, Fires, LooseLook, LooseThings, PlanRelief, PlanStops, StructurePlan,
  PointedAt, Pointing, Runs, type Box, type Picture, type Point,
  type Structure } from 'kyr-cartographer';

// A cellar lit by a great fire, with a barrel and a bench loose on its floor, a stone on its foot and a pool.
class Cellar {
  static readonly unit = 8;
  static box(x: number, y: number, w: number, h: number): Point[] {
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  }
  static readonly record: Structure = { id: 'cellar', kind: 'cellar', principle: 'one', land: 'under', theme: 'dusk',
    made: 'built', size: [24, 16], ways: [], marks: [{ at: this.box(15, 9, 4, 4), lies: 'bed' }],
    rooms: [{ id: 'room', name: 'the cellar', was: 'plain', outline: this.box(2, 2, 20, 12) }],
    fixtures: [{ kind: 'greatfire', room: 'room', at: [4, 4, 2, 2], facing: 1 },
      { kind: 'barrel', room: 'room', at: [9, 5, 1, 1], facing: 1 },
      { kind: 'bench', room: 'room', at: [12, 3, 1, 4], facing: 2 },
      { kind: 'gem', id: 'blue', room: 'room', at: [9.5, 9.5, 1, 1], facing: 1, cut: 'spire' },
      { kind: 'basin', id: 'pool', room: 'room', at: [14, 8, 6, 6], facing: 1 }] };
  static readonly plan = StructurePlan.of(this.record);
  static readonly apart = LooseThings.apart(this.plan);
  static painted(cold: boolean, part?: Box): Picture {
    return new PlanRelief(this.plan, this.unit, { cold, ...part && { part } }).picture();
  }
  // How red it is for its blue at a point of the plan, which is how much firelight is there.
  static warm({ rgba, wide, box }: Picture, [x, y]: Point): number {
    const p = (Math.floor((y - box[1]) * this.unit) * wide + Math.floor((x - box[0]) * this.unit)) * 4;
    return rgba[p]! / rgba[p + 2]!;
  }
  static step([x, y]: Point): number {
    const { step, wide, fine } = PlanStops.of(this.plan);
    return step[Math.floor(y * fine) * wide + Math.floor(x * fine)]!;
  }
}
describe('what is loose on a floor', () => {
  it('is told apart from it, and the floor is whole without it', () => {
    const { floor, loose, looks, gems } = Cellar.apart;
    expect(loose).toMatchObject([
      { name: 'room/barrel@7,3', kind: 'barrel', at: [9.5, 5.5], turn: 0, foot: 0.3, of: 'wood', weight: 70 },
      { name: 'room/bench@10,1', kind: 'bench-4x1', at: [12.5, 5], foot: [3.8, 0.34], of: 'wood', weight: 100 }]);
    expect([floor.fixtures.map(f => f.kind), [...looks.keys()], gems.map(g => g.of)])
      .toEqual([['greatfire', 'basin'], ['barrel', 'bench-4x1'], ['blue']]);
  });
  it('is pictured each way it can be turned, its shadow under it; and its pieces weigh less than it did', () => {
    const { looks } = Cellar.apart, [bench, barrel] = ['bench-4x1', 'barrel']
      .map(kind => LooseLook.of(Cellar.plan, looks.get(kind)!, { unit: 12 })),
        { turns, wide, tall, size } = bench!.strip;
    expect([turns, wide, tall, barrel!.strip.turns]).toEqual([16, size[0] * 16, size[1] * 2, 1]);
    expect(bench!.broken.length).toBeGreaterThan(1);
    expect(bench!.broken.reduce((sum, b) => sum + b.weight, 0)).toBeLessThan(100);
  });
  it('leaves daylight under the board and turns every chair and table with its own foot', () => {
    const book = new PropPatterns(patterns.patterns as unknown as Recipes);
    for (const kind of ['table', 'chair'] as const) {
      const names = kind === 'chair' ? patterns.cycles.chairs : patterns.cycles.tables;
      const fixtures = names.map((name, i) => ({ kind, prop: book.of(name), facing: 1,
        at: [3 + i * 4, 4, kind === 'table' ? 2 : 1, 1] } as const));
      const { looks } = LooseThings.apart({ ...Cellar.plan, fixtures });
      expect(looks.size).toBe(names.length);
      const images = [...looks.values()].map(f => {
        const strip = LooseLook.of(Cellar.plan, f, { unit: 24 }).strip;
        const { size: [w, h], wide, rgba, foot: [x, y] } = strip;
        expect(strip.turns).toBe(16);
        for (let turn = 0; turn < strip.turns; turn++) {
          const some = [0, h].map(top => {
            for (let i = top; i < top + h; i++) {
              const row = 4 * (i * wide + turn * w);
              for (let j = 3; j < w * 4; j += 4) { if (rgba[row + j]) { return true; } }
            }
            return false;
          });
          expect(some).toEqual([true, true]);
        }
        if (kind === 'table') {
          const foot = Array.from({ length: 42 }, (_, u) => rgba[((y + 3) * wide + x - 21 + u) * 4 + 3]);
          expect(foot.some(a => a! > 0)).toBe(true);
          expect(foot[21]).toBe(0);
        }
        return Bun.hash(rgba);
      });
      expect(new Set(images).size).toBe(names.length);
    }
  });
  it('keeps the shelf open between its boards and turns the whole case with its shadow', () => {
    const look = { kind: 'shelf', at: [0, 0, 2, 1], facing: 1 } as const;
    const { wide, size: [w, h], turns, rgba, foot: [x, y], unit } = LooseLook.of(Cellar.plan, look, { unit: 48 }).strip;
    const alpha = (u: number, v: number) => rgba[(v * wide + u) * 4 + 3]!;
    for (let i = 0; i < turns; i++) {
      const pixels = [0, h].map(top => {
        let n = 0;
        for (let v = top; v < top + h; v++) {
          for (let u = i * w; u < (i + 1) * w; u++) { if (alpha(u, v)) { n++; } }
        }
        return n;
      });
      expect(Math.min(...pixels)).toBeGreaterThan(unit * unit / 4);
    }
    // A sightline through each row between two uprights. The cap and the three boards span the full bay.
    const holes = Array.from({ length: Math.round(unit * 1.35) }, (_, v) => {
      for (let u = x + 3; u < x + unit * 0.8; u++) { if (!alpha(u, y - v)) { return ' '; } }
      return '#';
    }).join('');
    expect(holes.trim().split(/ +/)).toHaveLength(4);
  });
});
describe('a fire on a floor', () => {
  it('is told of, with its coals, for whoever draws its flame', () => {
    expect(Fires.of(Cellar.plan)).toMatchObject([{ name: 'room/greatfire@2,2', kind: 'greatfire', at: [5, 5], high: 0.8,
      bright: 1.25, reach: 10.5 }]);
  });
  it('lights the floor about it, and does not where the painting is to be lit by another', () => {
    const [lit, cold] = [Cellar.painted(false), Cellar.painted(true)], [near, far] = [[7.5, 6.5], [20.5, 3.5]] as const;
    expect(Cellar.warm(lit, near)).toBeGreaterThan(Cellar.warm(cold, near) * 1.2);
    expect(Math.abs(Cellar.warm(cold, near) - Cellar.warm(cold, far))).toBeLessThan(0.12);
    expect(Cellar.warm(Cellar.painted(true, [6, 4, 4, 4]), near)).toBeCloseTo(Cellar.warm(cold, near), 1);
  });
});
describe('a hearth', () => {
  const plan = StructurePlan.of({ ...Cellar.record, fixtures: [{ kind: 'hearth', room: 'room', at: [4, 2, 3, 1], facing: 1 }] });
  it('has its light on the floor for good, and the rest of it comes and goes with its flame', () => {
    const at = (cold: boolean, to: Point) => Cellar.warm(new PlanRelief(plan, Cellar.unit, { cold }).picture(), to);
    expect(at(true, [5.5, 4.5])).toBeCloseTo(at(false, [5.5, 4.5]), 2);
    expect(at(true, [5.5, 4.5])).toBeGreaterThan(at(true, [20.5, 11.5]) * 1.2);
    expect(Fires.of(plan).map(f => [f.kind, f.bright < 0.5])).toEqual([['hearth', true]]);
  });
});
describe('a table that is in use', () => {
  const uses = ['chart', 'letter', 'volumes', 'game'] as const;
  const plan = StructurePlan.of({ ...Cellar.record, fixtures: [...uses, undefined].map((laid, i) =>
    ({ kind: 'table', room: 'room', at: [3 + i % 3 * 6, 3 + Math.floor(i / 3) * 4, 5, 2], facing: 1, ...laid && { laid } })) });
  it('is pictured once for each use, and no two of them are alike', () => {
    const { looks, loose } = LooseThings.apart(plan), kinds = [...uses.map(u => `table-5x2-${u}`), 'table-5x2'];
    expect([[...looks.keys()], loose.map(l => l.kind)]).toEqual([kinds, kinds]);
    // Whatever is so high hides what is behind it, and on the page would hide itself.
    expect(loose.every(l => l.high < 1.15)).toBe(true);
    const seen = [...looks.values()].map(look => Bun.hash(LooseLook.of(plan, look, { unit: 12 }).strip.rgba));
    expect(new Set(seen).size).toBe(5);
  });
});
describe('a stone on its foot, and a pool', () => {
  const cuts = ['spire', 'block', 'blades', 'lozenge', 'fan', 'thicket', 'round', 'hourglass'] as const;
  it('has a light of its own, no larger than the stone; and each cut has its own outline', () => {
    const seen = cuts.map(cut => {
      const { dark, lit } = CutStone.drawn({ cut, unit: 12, face: [150, 140, 130] });
      const within = Array.from({ length: lit.rgba.length / 4 }, (_, p) => lit.rgba[p * 4 + 3]!);
      expect([cut, within.every((a, p) => a <= dark.rgba[p * 4 + 3]! + 1), within.some(a => a > 250)]).toEqual([cut,
        true, true]);
      return within.map(a => a > 127 ? 1 : 0).join('');
    });
    expect(new Set(seen).size).toBe(cuts.length);
  });
  it('stops a step, where a pool and its rim stop none', () => {
    expect(([[10, 10], [14.5, 11], [17, 11], [3, 12]] as const).map(at => Cellar.step(at))).toEqual([1, 0, 0, 0]);
  });
});

describe('the parts of a loose thing', () => {
  const blow = { hp: 4, ac: 10, hit: 30, die: 1, plus: 1 };
  const trial = (kind: 'candles' | 'shelf', kitchen = false) => {
    const plan = StructurePlan.of({ ...Cellar.record, fixtures: [{ kind, room: 'room', facing: 1,
      at: [kind === 'shelf' ? 9 : 9.5, 9.5, kind === 'shelf' ? 2 : 1, 1], ...kitchen && { laid: 'crocks' as const } }] });
    const { loose, looks } = LooseThings.apart(plan), key = loose[0]!.kind;
    const { strip, spilled, broken } = LooseLook.of(plan, looks.get(key)!, { unit: kind === 'candles' ? 48 : 16 });
    const look = { ...strip, file: 'whole', paths: LooseLook.paths(strip),
      ...spilled && { spilled: { ...spilled, file: 'spilled', paths: LooseLook.paths(spilled) } },
      broken: broken.map(({ strip, ...piece }, i) => ({ ...piece, ...strip, file: String(i) })) };
    const kinds = { [key]: look };
    const ground = new ArenaGround({ wide: 24, tall: 16, fine: 8, step: Runs.of(new Uint8Array(24 * 16 * 64)) });
    const floor = new ArenaLoose({ loose, kinds }, ground, new ArenaDraws('strike'));
    return { floor, kinds, look, whole: floor.all[0]!, first: PointedAt.all(plan).find(p => p.kind === kind)! };
  };
  it('clips to four separate candles before and after a shove and scatters four lengths of wax on a hit', () => {
    const { floor, first, whole, look } = trial('candles');
    expect(first.paths).toHaveLength(4);
    expect(look.paths[0]).toHaveLength(4);
    expect(ArenaThings.feet(whole)).toHaveLength(4);
    const check = () => {
      const picked = ArenaThings.outline(whole, first, look);
      for (const [x, y] of ArenaThings.feet(whole)) {
        expect(Pointing.at([picked], [x, y - 0.1])).toBe(picked);
      }
      for (const gap of [-0.18, 0, 0.18]) {
        expect(Pointing.at([picked], [whole.at[0] + gap, whole.at[1] - 0.12])).toBeUndefined();
      }
    };
    check();
    floor.shoved([10, 10.35], [0, -0.1]);
    floor.on(() => undefined);
    expect(whole.at[1]).toBeLessThan(10);
    expect(floor.all).toHaveLength(1);
    check();
    floor.struck([10, 11], -Math.PI / 2, blow);
    expect(floor.all.map(t => t.piece)).toEqual([0, 1, 2, 3]);
    expect(floor.all.map((t): Point => t.at)).toEqual(ArenaThings.feet(whole));
    for (let i = 0; i < 90; i++) { floor.on(() => undefined); }
    expect(floor.awake).toHaveLength(0);
    expect(new Set(floor.all.map(t => t.at.join())).size).toBe(4);
    for (const t of floor.all) { expect(floor.against(t.at)).toBeUndefined(); }
  });
  it('throws books from their own shelves once even when the wood withstands the blow', () => {
    const { floor, whole, look, kinds } = trial('shelf');
    const books = look.broken.filter(p => p.spill);
    expect(books).toHaveLength(6);
    expect(Bun.hash(look.spilled!.rgba)).not.toBe(Bun.hash(look.rgba));
    whole.turn = Math.PI / 2;
    floor.struck([10, 11], -Math.PI / 2, blow);
    expect(whole.left).toBe(whole.hp);
    expect(ArenaThings.look(whole, kinds)?.file).toBe('spilled');
    const flying = floor.all.filter(t => t.piece !== undefined);
    expect(flying).toHaveLength(books.length);
    for (const [i, t] of flying.entries()) {
      const [x, y, z] = books[i]!.from!;
      expect(t.at[0]).toBeCloseTo(whole.at[0] - y);
      expect(t.at[1]).toBeCloseTo(whole.at[1] + x);
      expect(t.up).toBeCloseTo(z);
      expect(t.rises).toBeGreaterThan(0);
    }
    expect(new Set(flying.map(t => Math.floor(t.up * 3)))).toEqual(new Set([0, 1, 2]));
    floor.struck([10, 11], -Math.PI / 2, { ...blow, plus: 30 });
    expect(floor.all).not.toContain(whole);
    expect(floor.all).toHaveLength(look.broken.length);
    expect(new Set(floor.all.map(t => t.name)).size).toBe(floor.all.length);
    expect(flying.every(t => floor.all.includes(t))).toBe(true);
  });
  it('releases the bindings and the frame together on a single heavy strike', () => {
    const { floor, whole, look } = trial('shelf');
    floor.struck([10, 11], -Math.PI / 2, { ...blow, plus: 30 });
    expect(floor.all).not.toContain(whole);
    expect(floor.all.map(p => p.piece)).toEqual(look.broken.map((_, i) => i));
  });
  it('keeps books out of the kitchen even when the dresser breaks', () => {
    const { floor, whole, look } = trial('shelf', true);
    expect(look.spilled).toBeUndefined();
    expect(look.broken.some(p => p.spill)).toBe(false);
    floor.struck([10, 11], -Math.PI / 2, { ...blow, plus: 30 });
    expect(floor.all).not.toContain(whole);
    expect(floor.all).toHaveLength(2);
  });
});
