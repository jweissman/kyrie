import { describe, expect, it } from 'bun:test';
import { BlowMarks } from '../../web/effects/blow-marks';
import { Blocks } from '../../web/effects/blocks';
import { EffectPlan } from '../../web/effects/effect-plan';
import { EffectPainter } from '../../web/effects/effect-painter';
import { EffectPlaces } from '../../web/effects/effect-places';
import { EffectSheet } from '../../web/effects/effect-sheet';
import type { Effect, Point, View } from '../../web/effects/effect-types';
import { FireLight } from '../../web/effects/fire-light';
import { GlCard } from '../../web/effects/gl-card';
import { EffectMoments, moments } from '../../web/effects/moments';
import { type Pool, Pools } from '../../web/effects/pools';
import { shapes } from '../../web/effects/shapes';
import { SpellFields } from '../../web/effects/spell-fields';
import { Bolts } from '../../web/effects/spells/bolt';
import { substances } from '../../web/effects/substances';
import { Triangles } from '../../web/effects/triangles';
import { SolidGlows } from '../../web/solids/solid-glows';

// The language of effects (OR-14142, DR-688) and what stops their light (OR-14148, DR-690), without a canvas: what is
// to be drawn is worked out as plain values from a key, a time and a view, and those are read here.
const view: View = { x: 0, y: 0, scale: 40, wide: 1280, tall: 800 };
const fire: Effect = { key: 'hall/greatfire', at: [10, 10], substance: 'fire', shape: 'ball', size: 1, high: 0.8 };
// A pier two squares wide and as high as two, its foot from (13, 9) to (15, 11).
const pier = { what: 'pier', at: [13, 9, 2, 2], outline: [[13, 7], [15, 7], [15, 11], [13, 11]] };
const blocks = Blocks.of([pier]);

describe('the strongest lights on solids', () => {
  it('matches full stable selection for mixed lights, attenuation, heights and daylight', () => {
    const effects: Effect[] = Array.from({ length: 200 }, (_, i) => ({ ...fire, key: `light/${i}`,
      substance: ['fire', 'smoke', 'dust', 'missing'][i % 4]!, at: [i % 31 + 5, Math.floor(i / 31) + 2],
      strong: i % 7 ? (i * 17 % 101) / 100 : 0, reach: i % 13 ? 3 : 0, high: i / 200 }));
    for (const day of [false, true]) {
      const view = { from: [5, 2], about: [8, 8], up: 2, day, high: ([x]: Point) => x / 10 } as const;
      const selected = effects.flatMap(e => {
        const light = substances[e.substance]?.light, reach = light ? EffectPlan.reaches(e) : 0;
        const strong = (e.bright ?? light?.bright ?? 0) * (e.strong ?? 1);
        if (!light || reach <= 0 || strong <= 0) { return []; }
        return [{ e, reach, strong, light, worth: strong * reach / (4 + Math.hypot(e.at[0] - 13, e.at[1] - 10)) }];
      }).sort((a, b) => b.worth - a.worth).slice(0, 8);
      const expected = selected.flatMap(({ e, reach, strong, light }) =>
        [e.at[0] - 5, e.at[1] - 2, view.high(e.at) + e.high! + 0.6, reach,
          ...light.colour.map(c => (c / 255) ** 2 * strong * (day ? 2.6 : 1)), 0]);
      expect(SolidGlows.of(effects, view)).toEqual([...expected, ...SolidGlows.none.slice(expected.length)]);
    }
  });
  it('keeps input order for equal lights and calculates terrain height only for the eight selected', () => {
    const effects = Array.from({ length: 20 }, (_, i) => ({ ...fire, key: `equal/${i}`, high: i }));
    const seen: Point[] = [], values = SolidGlows.of(effects, { from: [0, 0], about: [10, 10], up: 0,
      high: at => { seen.push(at); return 0; } });
    expect(Array.from({ length: 8 }, (_, i) => values[i * 8 + 2])).toEqual(
      Array.from({ length: 8 }, (_, i) => i + 0.6));
    expect(seen).toHaveLength(8);
    const none = SolidGlows.of([{ ...fire, strong: 0 }, { ...fire, reach: 0 }], {
      from: [0, 0], about: [10, 10], up: 0 });
    expect(none).toBe(SolidGlows.none);
  });
});

describe('An effect is a substance in a shape through its moments', () => {
  it('is plain values, each substance with whatever is seen with it, and any of them in any shape', () => {
    expect(JSON.parse(JSON.stringify({ substances, shapes, moments }))).toEqual({ substances, shapes, moments });
    for (const { behind = [], before = [] } of Object.values(substances)) {
      expect([...behind, ...before].filter(s => !substances[s])).toEqual([]);
    }
    expect(EffectSheet.at(0, false)).toHaveLength(Object.keys(substances).length * Object.keys(shapes).length);
    for (const e of EffectSheet.at(0, false)) { expect(EffectPlan.reach(e).every(Number.isFinite), e.key).toBe(true); }
  });
  it('is the same for a key and a time, and another for another key', () => {
    const cells = (key: string, seconds: number) => EffectPlan.cells([{ ...fire, key }], view, seconds);
    expect(cells('a', 5)).toEqual(cells('a', 5));
    expect(cells('a', 5)[0]!.layers[0]!.own).not.toEqual(cells('b', 5)[0]!.layers[0]!.own);
    expect(cells('a', 6)[0]!.layers[0]!.up).not.toBe(cells('a', 5)[0]!.layers[0]!.up);
  });
  it('is not worked out where it is out of view, nor its coals where they are too small to be seen', () => {
    expect(EffectPlan.cells([{ ...fire, at: [90, 90] }], view, 0)).toEqual([]);
    const names = (scale: number) => EffectPlan.cells([fire], { ...view, scale }, 0)
      .flatMap(c => c.layers.map(l => l.name));
    expect(names(40)).toContain('coals');
    expect(names(8)).not.toContain('coals');
  });
  it('gathers from nothing, goes, and fades to nothing, with no leap from one moment to the next', () => {
    const whole = ['gather', 'go', 'land', 'linger', 'fade'].reduce((n, m) => n + moments[m]!.seconds, 0), to: Point = [14, 10];
    const at = (s: number) => EffectMoments.at(fire, s, to);
    expect([at(-1), at(whole + 0.01)]).toEqual([undefined, undefined]);
    expect(at(0)!.strong).toBe(0);
    expect(at(whole - 0.001)!.strong!).toBeLessThan(0.01);
    expect(at(whole / 2)!.at).toEqual(to);
    for (let s = 0; s < whole - 0.02; s += 1 / 60) {
      expect(Math.abs(at(s + 1 / 60)!.strong! - at(s)!.strong!)).toBeLessThan(0.05);
    }
  });
});

describe('A bolt of a spell', () => {
  const bolt = (flown: number): Effect => Bolts.light('one', [10 + flown, 10], flown);
  // The dust of a club goes by the same rule as all else that a blow throws up.
  it('and the dust of a blow are gone in half a second, and nothing of it flashes', () => {
    const one = { key: 'one', at: [13, 10] as const, up: 0.2, way: [1, 0] as const, wide: 0.5 };
    expect(BlowMarks.puff({ ...one, since: 0.51 })).toBeUndefined();
    const strong = Array.from({ length: 21 }, (_, i) => BlowMarks.puff({ ...one, since: i / 60 })!.strong!);
    for (let i = 1; i < strong.length; i++) { expect(strong[i - 1]! - strong[i]!).toBeWithin(0, 0.1); }
    expect(substances.dust!.light).toBeUndefined();
  });
  it('lights whoever is near in its own colour, which the card has room to be told of', () => {
    const light = new FireLight(), [lit] = light.at([13.5, 10], [bolt(3)], 0);
    expect(lit!.colour).toBe(substances['light of magic']!.light!.colour);
    expect([[0, 0, 0], [255, 255, 255], [0, 255, 0]].map(c => GlCard.packed(c as never))).toEqual([0, 262143, 4032]);
  });
  it('lights nobody where it is told to reach none, whoever stands at the very place', () => {
    const [x, y] = bolt(3).at;
    expect(new FireLight().at([x, y], [{ ...bolt(3), reach: 0 }], 0)).toEqual([]);
  });
});

describe('A spell over more than one place', () => {
  const cast = { key: 'one', of: 'fire', lasts: 1, up: 0.8 }, from = [10, 10] as const, to = [14, 13] as const;
  const all: Record<string, (since: number) => readonly Effect[]> = {
    ray: since => SpellFields.ray({ ...cast, since, from, to }),
    chain: since => SpellFields.chain({ ...cast, since, by: [from, to, [12, 16]] }),
    wall: since => SpellFields.wall({ ...cast, since, from, to }),
    cone: since => SpellFields.cone({ ...cast, since, at: from, way: [1, 0], far: 3 }),
    burst: since => SpellFields.burst({ ...cast, since, at: from, far: 4 }),
    aura: since => SpellFields.aura({ ...cast, since, at: from, far: 3 }),
  };
  it('is nothing before it begins and once it is over, and nothing of it flashes between', () => {
    for (const at of Object.values(all)) {
      expect([at(-0.1), at(1.4)]).toEqual([[], []]);
      let last = new Map<string, number>();
      for (let n = 0; n <= 84; n++) {
        const now = new Map(at(n / 60).map(e => [e.key, e.strong!]));
        for (const key of new Set([...last.keys(), ...now.keys()])) {
          expect(Math.abs((now.get(key) ?? 0) - (last.get(key) ?? 0))).toBeLessThan(0.1);
        }
        last = now;
      }
    }
  });
  it('goes as far as it is told to, and is hidden by whoever stands before it', () => {
    const [ray] = all.ray!(0.5), legs = all.chain!(0.5).filter(e => e.shape === 'beam');
    const ends = (e: Effect): Point => [e.at[0] + Math.cos(e.toward!) * e.long! * e.size,
      e.at[1] - Math.sin(e.toward!) * e.long! * e.size];
    for (const [n, want] of [...ends(ray!), ...ends(legs.at(-1)!)].map((n, i) => [n, [...to, 12, 16][i]!] as const)) {
      expect(n).toBeCloseTo(want);
    }
    expect(all.burst!(0.5).every(({ at: [x, y] }) => Math.hypot(x - 10, y - 10) <= 4)).toBe(true);
    // A ring is as far off as its own far side, and its middle is where they stand.
    const [ring] = all.aura!(0.5);
    expect([ring!.at[1], ring!.at[1] - ring!.high!, ring!.long! * ring!.size]).toEqual([7, 10, 3]);
  });
});

describe('What stands in the way of a light, or of an eye', () => {
  it('is the foot of the thing, which its drawn outline stands above', () => {
    expect(blocks.all[0]).toMatchObject({ high: 2, box: [13, 9, 15, 11] });
    expect(blocks.clear([10, 10], [18, 10])).toBe(false);
    expect(blocks.clear([10, 10], [18, 16])).toBe(true);
    // A short line is held against what stands near it alone.
    expect([[12.5, 13.5, 10], [12.5, 13.5, 8], [15.5, 16.5, 10], [11, 16, 10]].map(([from, to, y]) =>
      blocks.clear([from!, y!], [to!, y!]))).toEqual([false, true, true, false]);
    // Nor does one that goes into a notch of it and no further.
    const notched = Blocks.of([{ what: 'pier', at: [2, 4], high: 1.3,
      outline: [[10, 0], [14, 0], [14, 4], [12, 3], [10, 4]] }]), [low] = notched.all;
    const [, , , dip] = low!.foot, mouth = low!.box[3] + 1;
    expect([dip![1] + 0.2, dip![1] - 0.2].map(y => notched.clear([12.1, mouth], [12.1, y]))).toEqual([true, false]);
    const round = blocks.around([10, 10], 8, 20);
    expect([...round].map(n => Math.round(n * 10) / 10)).toEqual([3, 20, 20, 20, 20, 20, 20, 20]);
  });
  it('sprawls where it goes along the floor and not up, as roots do, and a pillar does not', () => {
    const roots = Blocks.of([{ what: 'thing', at: [14, 20], high: 2, outline: [[4, 5], [24, 5], [24, 20], [4, 20]] }]);
    expect([blocks.all[0]!.sprawls, roots.all[0]!.sprawls]).toEqual([undefined, true]);
  });
  it('puts whoever is behind it out of the fire\'s light, which wavers slowly where it falls and never flashes', () => {
    const light = new FireLight(blocks), lit = (at: Point, s: number) => light.at(at, [fire], s)[0]?.strong ?? 0;
    let [least, greatest] = [1, 0];
    for (let s = 0; s < 20; s += 1 / 15) {
      const now = lit([10, 13], s);
      expect(Math.abs(lit([10, 13], s + 1 / 30) - now)).toBeLessThan(0.02);
      expect(lit([17, 10], s)).toBe(0);
      [least, greatest] = [Math.min(least, now), Math.max(greatest, now)];
    }
    expect(greatest - least).toBeGreaterThan(0.05);
    expect(least).toBeGreaterThan(0.2);
  });
  it('burns where an arena says that a fire stands', () => {
    const at: Point = [39.5, 64.5];
    const [great] = EffectPlaces.of([{ name: 'g', kind: 'greatfire', at, wide: 0.98, high: 0.8, bright: 1.25, reach: 13.5 }]);
    expect(great).toMatchObject({ key: 'g', at, size: 0.98, substance: 'fire' });
    expect(EffectPlan.reaches(great!)).toBeGreaterThan(13.5);
  });
});

describe('An outline in triangles', () => {
  const size = (all: readonly Point[]) => all.reduce((n, p, i) => i % 3 ? n : n + Math.abs((all[i + 1]![0] - p[0])
    * (all[i + 2]![1] - p[1]) - (all[i + 1]![1] - p[1]) * (all[i + 2]![0] - p[0])) / 2, 0);
  it('is the whole of it and no more, whichever way it goes round and however it is cut into', () => {
    const notched: Point[] = [[0, 0], [4, 0], [4, 4], [2, 1], [0, 4]];
    for (const line of [notched, [...notched].reverse()]) {
      const all = Triangles.of(line);
      expect(all).toHaveLength(9);
      expect(size(all)).toBeCloseTo(10);
    }
  });
});

describe('Still water', () => {
  const edge: Point[] = [[10, 10], [20, 10], [20, 20], [10, 20]];
  const pool: Pool = { name: 'hall/pool', at: edge, seen: edge, deep: 0.3 }, pools = new Pools([pool]);
  it('takes a walker down in it little by little from its edge, and no further than its bed', () => {
    const down = [9, 10, 10.1, 10.3, 10.6, 15].map(x => pools.sunk([x, 15]));
    expect(down.slice(0, 2)).toEqual([0, 0]);
    expect([...down].sort((a, b) => a - b)).toEqual(down);
    expect(down.at(-1)).toBeCloseTo(0.3);
    for (let x = 9; x < 12; x += 0.02) {
      expect(Math.abs(pools.sunk([x + 0.02, 15]) - pools.sunk([x, 15]))).toBeLessThan(0.02);
    }
  });

  describe('The values a substance tells the card', () => {
    it('keeps its uniforms across frames and other substances, with the same colours and body', () => {
      const said: Readonly<Record<string, readonly number[] | Float32Array>>[] = [];
      const card = { wide: view.wide, tall: view.tall, clock: { at(_part: string): void { return; } },
        use(_source: string, values: Readonly<Record<string, readonly number[] | Float32Array>>): void {
          said.push(values);
        },
        boxes(_all: Float32Array): void { return; } } as GlCard;
      const painter = new EffectPainter(card, new FireLight()), deep = () => 0;
      for (const kind of ['smoke', 'dust', 'smoke']) {
        painter.cells(EffectPlan.cells([{ ...fire, substance: kind }], view, 5), deep);
      }
      expect(said).toHaveLength(3);
      expect(said[2]).toBe(said[0]);
      expect(said[1]).not.toBe(said[0]);
      const smoke = substances.smoke!;
      expect(said[0]!.colours).toEqual(smoke.colours.flatMap(c => GlCard.part(c)));
      expect(said[0]!.body).toEqual([smoke.rises, smoke.widens, smoke.sways, smoke.starts ?? 0]);
    });
    it('keeps empty mist holes but updates moving walkers independently of its fixed uniforms', () => {
      const said: Readonly<Record<string, readonly number[] | Float32Array>>[] = [];
      const card = { wide: view.wide, tall: view.tall, clock: { at(_part: string): void { return; } },
        use(_source: string, values: Readonly<Record<string, readonly number[] | Float32Array>>): void {
          said.push(values);
        },
        boxes(_all: Float32Array): void { return; } } as GlCard;
      const painter = new EffectPainter(card, new FireLight());
      const cells = EffectPlan.cells([{ ...fire, substance: 'mist' }], view, 5), deep = () => 0;
      for (const walkers of [[], [], [[10, 10]], [[11, 10]], []] as readonly (readonly Point[])[]) {
        painter.cells(cells, deep, walkers);
      }
      expect(said).toHaveLength(5);
      expect(said[0]!.holes).toBe(said[1]!.holes);
      expect(said[4]!.holes).toBe(said[0]!.holes);
      expect(said[2]!.holes!.slice(0, 4)).toEqual([10, 10, 1.25, 0.85]);
      expect(said[3]!.holes!.slice(0, 4)).toEqual([11, 10, 1.25, 0.85]);
      for (const values of said) { expect(values.body).toBe(said[0]!.body); }
    });
    it('keeps a light colour while its position and strength change', () => {
      const said: Readonly<Record<string, readonly number[] | Float32Array>>[] = [], boxes: Float32Array[] = [];
      const card = { wide: view.wide, tall: view.tall, clock: { at(_part: string): void { return; } },
        gl: { blendFuncSeparate(_a: number, _b: number, _c: number, _d: number): void { return; },
          blendFunc(_a: number, _b: number): void { return; } },
        picture(_of: HTMLCanvasElement | ImageBitmap | Uint8Array): WebGLTexture { return {}; },
        read(_filter: number, _wrap: number): void { return; },
        use(_source: string, values: Readonly<Record<string, readonly number[] | Float32Array>>): void {
          said.push(values);
        },
        boxes(all: Float32Array): void { boxes.push(all.slice()); } } as GlCard;
      const painter = new EffectPainter(card, new FireLight());
      for (const [n, at] of ([[10, 10], [12, 10]] as const).entries()) {
        painter.lights(EffectPlan.lights([{ ...fire, at, strong: 1 - n * 0.5 }], view, 5 + n));
      }
      expect(said).toHaveLength(2);
      expect(said[1]!.light).toBe(said[0]!.light);
      expect(said[0]!.light).toEqual(GlCard.part(substances.fire!.light!.colour));
      expect(boxes[1]).not.toEqual(boxes[0]);
    });
  });
  it('throws all its light on whoever stands in it or at its edge, and none on those a few steps off', () => {
    const at: Point[] = [[15, 15], [20, 15], [21.5, 15], [23, 15], [24, 15], [22.9, 22.9]];
    const near = at.map(p => pools.near(p));
    expect(near.slice(0, 2)).toEqual([1, 1]);
    expect(near[2]).toBeGreaterThan(near[3]!);
    expect(near[3]).toBeGreaterThan(0);
    expect(near.slice(4)).toEqual([0, 0]);
  });
  it('holds the pillars that stand beyond it, and not those beside it or before it', () => {
    const stands = (x: number, y: number) =>
      Blocks.of([{ ...pier, high: 2, outline: pier.outline.map(([a, b]) => [a! + x, b! + y]) }]);
    expect(Pools.mirrored(pool, stands(0, -6).all)).toEqual([[14, 1, 5, 0]]);
    expect([stands(20, -6), stands(0, 14)].flatMap(b => Pools.mirrored(pool, b.all))).toEqual([]);
  });
  it('leans the same way for a place and a time, and hardly moves from one frame to the next', () => {
    expect(Pools.leans([12, 14], 5)).toBe(Pools.leans([12, 14], 5));
    for (let s = 0; s < 20; s += 1 / 60) {
      expect(Math.abs(Pools.leans([12, 14], s + 1 / 60) - Pools.leans([12, 14], s))).toBeLessThan(0.03);
    }
  });
});
