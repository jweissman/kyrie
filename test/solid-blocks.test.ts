import { expect, spyOn, test } from 'bun:test';
import { SolidBlocks } from '../web/solids/solid-blocks';
import { SolidPlaces } from '../web/solids/solid-places';
import { Solids } from '../web/solids/solids';
import { GroveTree } from '../web/solids/grove-tree';
import { Leafage } from '../web/solids/leafage';
import { MonumentPlaces } from '../scripts/performance/monument-places';
import { Monuments } from '../scripts/performance/monuments';
import type { Block } from '../web/solids/solid-types';
import { SolidLoose } from '../web/solids/solid-loose';
import type { SolidScene } from '../web/solids/solid-scene';
import type { Arena } from '../web/arenas/arena-types';
import type { Lying } from '../web/arenas/arena-painter';

type At = readonly [number, number, number];
const { solids } = SolidPlaces.of('kings-court')!, { blocks, order, floats, casting } = solids;
const corner = (i: number): At => [0, 1, 2].map(n => floats[order[i]! * Solids.wide + n]!) as unknown as At;

test('every face of a place is in one block, whole, and those that throw a shadow are together', () => {
  let next = 0;
  for (const { from, many, lo, hi } of blocks) {
    expect(from).toBe(next);
    expect(many % 3).toBe(0);
    expect(from >= casting || from + many <= casting).toBe(true);
    for (let i = from; i < from + many; i++) {
      expect(corner(i).every((v, n) => v >= lo[n]! && v <= hi[n]!)).toBe(true);
    }
    next = from + many;
  }
  expect(next).toBe(order.length);
});

// The same as the shader has it (seeing, in solid-shader), said by itself.
const eye = [-300, -200, 40, 1400], page = [500, 400, 1000, 800];
const over = ([x, y, z]: At): boolean => {
  const k = 1400 / (1400 - z * 40), a = 500 + (-300 + x * 40 - 500) * k;
  const b = 400 + (-200 + (y - 1.15 * z) * 40 - 400) * k;
  return a > 0 && a < 1000 && b > 0 && b < 800;
};
const within = ([x, y, z]: At): boolean => {
  const near = y - 10, lens = 1 / Math.tan(0.525);
  return near > 0.1 && near < 100 && Math.abs(x - 20) * lens * 0.8 < near && Math.abs(z - 1.5) * lens < near;
};

test('no block that has anything in sight is left out, from above or from somebody’s own eyes; and many are', () => {
  for (const [told, sees] of [[{ eye, page, flip: [-9, 0, 0, 0], looks: [0, 0, 1, 0] }, over],
    [{ eye, page, flip: [-9, 0, 0, 0], head: [20, 10, 1.5, 1], looks: [Math.PI / 2, 0, 1 / Math.tan(0.525), 1] },
      within]] as const) {
    const seen = new Set(SolidBlocks.seen(blocks, told));
    for (const block of blocks.filter(b => !seen.has(b))) {
      for (let i = block.from; i < block.from + block.many; i++) { expect(sees(corner(i))).toBe(false); }
    }
    expect(seen.size).toBeGreaterThan(0);
    expect(SolidBlocks.faces([...seen])).toBeLessThan(order.length / 3 * 0.9);
  }
});

test('blocks that are neighbours in the order are asked of the card at once', () => {
  expect(SolidBlocks.runs(blocks)).toEqual([[0, order.length]]);
  expect(SolidBlocks.runs(blocks.filter((_, i) => i !== 1))).toHaveLength(2);
});

test('moving the great tree moves its wood and leaves together without changing its shape', () => {
  const tree = (by: readonly [number, number], after?: () => void) => {
    const of = new Solids(), leaves = new Leafage();
    const tree = new GroveTree(of, leaves, by);
    after?.();
    tree.put();
    return { floats: of.floats, cards: leaves.cards };
  };
  const by: [number, number] = [16, 11], one = tree([0, 0]), moved = tree(by, () => { by.fill(50); });
  const parts = [[one.floats, moved.floats, Solids.wide], [one.cards, moved.cards, Leafage.wide]] as const;
  for (const [a, b, each] of parts) {
    expect(b.length).toBe(a.length);
    for (let i = 0; i < a.length; i++) {
      const n = i % each, delta = n === 0 ? 16 : n === 1 ? 11 : 0;
      expect(b[i]!).toBeCloseTo(a[i]! + delta, 4);
    }
  }
});

test('stress places include their geometry in their bounds and repeat the whole tree', () => {
  const wood = MonumentPlaces.wood(2);
  expect(wood.airy!.leaves.length).toBe(MonumentPlaces.wood(1).airy!.leaves.length * 4);
  for (const place of [wood, MonumentPlaces.monument(2)]) {
    const { solids: { floats }, lo, hi } = place;
    expect(place.solids.order.length).toBeGreaterThan(0);
    for (let i = 0; i < floats.length; i += Solids.wide) {
      for (const n of [0, 1, 2]) {
        expect(floats[i + n]!).toBeGreaterThanOrEqual(lo[n]! - 0.00001);
        expect(floats[i + n]!).toBeLessThanOrEqual(hi[n]! + 0.00001);
      }
    }
  }
});

test('benchmark sizes reject malformed or unbounded workloads before building', () => {
  expect(Monuments.sizes('', 8)).toEqual([]);
  expect(Monuments.sizes('1,2,2', 8)).toEqual([1, 2]);
  for (const sizes of ['0', '-1', '1.5', '9', 'NaN', '1,']) {
    expect(() => Monuments.sizes(sizes, 8)).toThrow();
  }
});

const boxes: Block[] = Array.from({ length: 64 }, (_, i): Block => ({ from: i * 36, many: 36,
  lo: [i % 8 * 16, Math.floor(i / 8) * 16, 0],
  hi: [i % 8 * 16 + 16, Math.floor(i / 8) * 16 + 16, 4 + i % 24] }));
const camera = { head: [20, 10, 1.5, 1], looks: [Math.PI / 2, 0, 1 / Math.tan(0.525), 1],
  page: [500, 400, 1000, 800], flip: [-9, 0, 0, 0] };
const former = (all: readonly Block[], { head, looks, page, flip }: typeof camera): Block[] =>
  all.filter(({ lo, hi }) => {
  const past = [true, true, true, true, true, true];
  for (let i = 0; i < 8; i++) {
    const x = i & 1 ? hi[0] : lo[0], y = i & 2 ? hi[1] : lo[1], z = i & 4 ? hi[2] : lo[2];
    const [yaw, pitch, lens] = looks, c = Math.cos(yaw!), s = Math.sin(yaw!);
    const n = Math.cos(pitch!), m = Math.sin(pitch!), thin = lens! * page[3]! / page[2]!;
    const p = x - head[0]!, q = y - head[1]!, r = (flip[1]! > 0.5 ? 2 * flip[0]! - z : z) - head[2]!;
    const a = (q * c - p * s) * thin, b = (r * n - (p * c + q * s) * m) * lens!;
    const w = (p * c + q * s) * n + r * m;
    const out = [a > w, a < -w, b > w, b < -w, w <= 0, w > 260];
    for (let j = 0; j < past.length; j++) { past[j] &&= out[j]!; }
  }
  return !past.includes(true);
});

test('prepared own-eyes culling preserves reflected and boundary clip decisions', () => {
  const points: Block[] = [10, 10.00000001, 270, 270.00000001].map((y, i): Block => ({
    from: 9000 + i * 3, many: 3, lo: [20, y, 1.5], hi: [20, y, 1.5] }));
  expect(SolidBlocks.seen(points, camera).map(b => b.from)).toEqual([9003, 9006]);
  const square = { head: [0, 0, 0, 1], looks: [0, 0, 1, 1], page: [1, 1, 2, 2], flip: [0, 0, 0, 0] };
  const edge: Block[] = [[1, 1], [-1, -1], [1.00001, 0], [0, 1.00001], [-1.00001, 0], [0, -1.00001]]
    .map(([y, z], i): Block => ({ from: i * 3, many: 3, lo: [1, y!, z!], hi: [1, y!, z!] }));
  expect(SolidBlocks.seen(edge, square).map(b => b.from)).toEqual([0, 3]);
  const all = [...boxes, ...points];
  for (let i = 0; i < 40; i++) {
    const told = { ...camera, head: [i * 5, i * 3, i % 8 + 0.5, 1],
      looks: [i / 7, (i % 7 - 3) / 10, camera.looks[2]!, 1], flip: [2, i % 2, 0, 0] };
    expect(SolidBlocks.seen(all, told)).toEqual(former(all, told));
  }
});

test('own-eyes culling prepares trigonometry once rather than once per block corner', () => {
  const cos = spyOn(Math, 'cos'), sin = spyOn(Math, 'sin');
  try {
    SolidBlocks.seen(boxes, camera);
    expect(cos).toHaveBeenCalledTimes(2);
    expect(sin).toHaveBeenCalledTimes(2);
  } finally { cos.mockRestore(); sin.mockRestore(); }
});

const looseScene = () => {
  const faces: WebGLVertexArrayObject[] = [];
  const scene: Pick<SolidScene, 'shaped' | 'shape'> = {
    shaped: () => ({}), shape: one => { faces.push(one); },
  };
  return { loose: new SolidLoose(scene, [10, 20]), faces };
};
const urnFloor = (kind: string, up: number): Arena => ({ key: kind, kind, name: 'Floor', asks: '',
  box: [10, 20, 10, 10], picture: { units: [1], tile: 16, over: 0 }, storeyed: { up, all: [] },
  start: { at: [12, 22] }, wide: 10, tall: 10, fine: 1, step: [],
  loose: [{ name: 'Urn', kind: 'urn', at: [12, 22], turn: 0, foot: 0.23, high: 0.83, of: 'clay', weight: 1 }] });
const poses = (loose: SolidLoose): (readonly number[])[] => {
  const out: (readonly number[])[] = [];
  loose.each(moved => { out.push(moved); });
  return out;
};

test('stationary loose rows and their signature are kept while all floors remain drawn', () => {
  const { loose } = looseScene();
  loose.ahead(urnFloor('lower', 3)); loose.ahead(urnFloor('upper', 6));
  const before = poses(loose), signature = loose.told, fixed = spyOn(Number.prototype, 'toFixed');
  try {
    loose.lies('lower', [{ kind: 'urn', at: [12, 22], up: 0, turn: 0 }]);
    const after = poses(loose);
    expect(after).toEqual([[2, 2, 3, 0], [2, 2, 6, 0]]);
    expect(after[0]).toBe(before[0]);
    expect(after[1]).toBe(before[1]);
    expect(loose.told).toBe(signature);
    expect(fixed).not.toHaveBeenCalled();
  } finally { fixed.mockRestore(); }
});

test('loose snapshots follow exact motion, removal and re-entry without changing rounded shadow settling', () => {
  const { loose } = looseScene(), at: [number, number] = [12, 22];
  const one: Lying = { kind: 'urn', at, up: 0, turn: 0 };
  loose.ahead(urnFloor('lower', 3)); loose.ahead(urnFloor('upper', 6));
  const signature = loose.told;
  at[0] += 0.0001; loose.lies('lower', [one]);
  expect(poses(loose)[0]![0]).toBeCloseTo(2.0001, 10);
  expect(loose.told).toBe(signature);
  at[1] += 0.25; one.up = 0.2; one.turn = 0.5;
  loose.lies('lower', [one]);
  expect(poses(loose)[0]!.slice(1)).toEqual([2.25, 3.2, 0.5]);
  expect(loose.told).not.toBe(signature);
  loose.lies('lower', []);
  expect(poses(loose)).toEqual([[2, 2, 6, 0]]);
  loose.lies('lower', [one]);
  expect(poses(loose)).toHaveLength(2);
  expect(poses(loose)[1]).toEqual([2, 2, 6, 0]);
});

test('a loose shape change at the same pose invalidates its shadow signature and retains the new shape', () => {
  const { loose, faces } = looseScene();
  loose.ahead(urnFloor('lower', 3));
  const whole = loose.told;
  poses(loose);
  const original = faces.at(-1);
  const piece: Lying = { kind: 'urn', at: [12, 22], up: 0, turn: 0,
    broken: { piece: 0, foot: [0.1, 0.1], high: 0.4 } };
  loose.lies('lower', [piece]);
  const broken = loose.told, before = poses(loose);
  expect(broken).not.toBe(whole);
  expect(faces.at(-1)).not.toBe(original);
  loose.lies('lower', [piece]);
  expect(loose.told).toBe(broken);
  expect(poses(loose)[0]).toBe(before[0]);
  loose.lies('lower', [{ kind: 'urn', at: [12, 22], up: 0, turn: 0 }]);
  expect(loose.told).toBe(whole);
});

test('loose insertion, reordering and truncation preserve drawable order and unchanged prefixes', () => {
  const { loose } = looseScene();
  loose.ahead(urnFloor('lower', 3)); loose.ahead(urnFloor('upper', 6));
  const before = poses(loose), one: Lying = { kind: 'urn', at: [12, 22], up: 0, turn: 0 };
  const two: Lying = { kind: 'urn', at: [13, 23], up: 0, turn: 0 };
  const picture: Lying = { kind: 'picture-only', at: [14, 24], up: 0, turn: 0 };
  loose.lies('lower', [picture, one, two]);
  const inserted = poses(loose);
  expect(inserted[0]).toBe(before[0]);
  expect(inserted[2]).toBe(before[1]);
  loose.lies('lower', [two, picture, one]);
  expect(poses(loose)).toEqual([[3, 3, 3, 0], [2, 2, 3, 0], [2, 2, 6, 0]]);
  const signature = loose.told;
  loose.lies('lower', [picture, two]);
  expect(poses(loose)).toEqual([[3, 3, 3, 0], [2, 2, 6, 0]]);
  expect(loose.told).not.toBe(signature);
});
