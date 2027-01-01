import { Flat } from './flat';
import { Chance, type City, type CityBuilding, type CityGrown, type CityMass, type CityStood, type CityWall, type CityWay, type Point } from 'kyr-cartographer';

// A small city written by hand, for whoever draws one to judge it by before any is planned: a castle on a rise, a river
// with a bridge, and some houses on either side.
export class CitySample {
  private static readonly size = [264, 232] as const;
  private readonly chance = new Chance('a city by hand');
  private readonly houses: CityBuilding[] = [];
  private static by(pattern: string, ...from: string[]): { pattern: string; from: string[] } { return { pattern, from }; }
  static city(): City { return new CitySample().made(); }
  private static round([x, y]: Point, r: number, many = 12): Point[] {
    return Array.from({ length: many }, (_, i): Point => [x + r * Math.cos((i + 0.5) / many * 2 * Math.PI), y + r * Math.sin((i + 0.5) / many * 2 * Math.PI)]);
  }
  // A box about a middle, turned so far.
  private static box([x, y]: Point, [wide, deep]: Point, turn = 0): Point[] {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => [x + a * wide / 2 * c - b * deep / 2 * s, y + a * wide / 2 * s + b * deep / 2 * c]);
  }
  private static height([x, y]: Point): number {
    const hill = 17 / (1 + Math.exp((CitySample.slope([x, y]) - 35) / 2.6)), river = CitySample.off([x, y]);
    const bank = 2.1 * Math.min(1, Math.max(0, (river - 6) / 6)), roll = 2.6 * Math.max(0, (river - 30) / 60);
    return bank + Math.max(hill, 0) + roll + 1.1 * Math.sin(x * 0.045) * Math.min(1, river / 50);
  }
  // How far from the middle of the castle's hill, and from the middle of the stream.
  private static slope([x, y]: Point): number { return Math.hypot((x - 150) / 1.35, y - 46); }
  private static off([x, y]: Point): number { return Math.abs(y - this.stream(x)) * this.lean(x); }
  private static lean(x: number): number { return 1 / Math.hypot(1, this.stream(x + 0.5) - this.stream(x - 0.5)); }
  private static stream(x: number): number { return 134 + 52 * Math.tanh((x - 116) / 62) + 6 * Math.sin(x * 0.041); }
  private static shore(x: number, side: number): Point {
    const lean = this.lean(x), fall = this.stream(x + 0.5) - this.stream(x - 0.5), half = side * (11.5 + 1.8 * Math.sin(x * 0.05));
    return [x - fall * lean * half, this.stream(x) + lean * half];
  }
  // From bank to bank, straight over the stream.
  private static get crossing(): [Point, Point] {
    const [[a, b], [c, d]] = [this.shore(112, -1), this.shore(112, 1)], long = Math.hypot(c - a, d - b), [u, v] = [(c - a) / long * 1.6, (d - b) / long * 1.6];
    return [[a - u, b - v], [c + u, d + v]];
  }
  private made(): City {
    const { size } = CitySample, step = 4, across = size[0] / step + 1, down = size[1] / step + 1;
    const heights = Array.from({ length: across * down }, (_, i) => CitySample.height([i % across * step, Math.floor(i / across) * step]));
    const xs = Array.from({ length: 72 }, (_, i) => -220 + i * 9.6), river: Point[] = [...xs.map(x => CitySample.shore(x, -1)), ...xs.toReversed().map(x => CitySample.shore(x, 1))];
    this.castle();
    this.town();
    const ways = this.ways(), bridge = CitySample.crossing;
    return { key: 'by hand', size, ground: { step, across, heights }, water: [{ id: 'river', kind: 'river', by: CitySample.by('river'), outline: river }],
      bridges: [{ id: 'bridge', by: CitySample.by('old bridge', 'river', 'high street'), line: bridge, wide: 6.4, high: 5.4, arches: 4, housed: false }],
      ways, walls: this.walls(), opens: [{ id: 'market', kind: 'market', by: CitySample.by('market'), paved: 'cobble', outline: [[127, 95], [151, 95], [151, 113], [127, 113]] },
        { id: 'court', kind: 'court', by: CitySample.by('court'), paved: 'gravel', outline: [[126, 32], [174, 32], [176, 62], [124, 62]] }, { id: 'town', kind: 'yard', by: CitySample.by('ground'), paved: 'earth', outline: [[20, 84], [42, 62], [68, 12], [104, 4], [194, 4], [240, 30], [258, 76], [256, 200], [180, 232], [4, 232], [4, 110]] }],
      quarters: [], buildings: this.houses, grown: this.grown(), stood: this.stood() };
  }
  private add(id: string, kind: string, masses: CityMass[], more: Partial<CityBuilding> = {}): void {
    this.houses.push({ id, kind, quarter: 'all', by: CitySample.by(kind), masses, doors: [], chimneys: [], ...more });
  }
  private static mass(outline: Point[], high: number, rise: number, roof: CityMass['roof'], more: Partial<CityMass> = {}): CityMass {
    return { outline, foot: 0, high, rise, roof, walls: 'ashlar', covered: 'slate', storeys: Math.max(1, Math.round(high / 3)), windows: 'small', ...more };
  }
  private castle(): void {
    const { mass, box, round } = CitySample, tower = (id: string, at: Point, [r, high, rise]: readonly [number, number, number], roof: CityMass['roof'] = 'spire'): void => {
      this.add(id, 'tower', [mass(round(at, r), high, 0, 'battlement', { windows: 'slits', storeys: Math.round(high / 5) }),
        mass(round(at, r * 0.78), 3, rise, roof, { foot: high, windows: 'small', storeys: 1 })]);
    };
    // The keep, with a turret at each corner.
    this.add('keep', 'keep', [mass(box([150, 40], [17, 15]), 33, 0, 'battlement', { windows: 'tall', storeys: 5 }),
      mass(box([150, 40], [11, 9]), 4, 10, 'hip', { foot: 33, storeys: 1 }), ...([[-8, -7], [8, -7], [8, 7], [-8, 7]] as const).map(([x, y], i) =>
        mass(round([150 + x, 40 + y], 2.5), 40 + (i % 3) * 3, 15, 'spire', { windows: 'slits', storeys: 6 }))]);
    this.add('hall', 'great hall', [mass(box([128, 47], [14, 26], 0.04), 11, 9, 'gable', { windows: 'great', storeys: 1, buttressed: true, along: 0.256 }),
      mass(box([128, 47], [2.4, 2.4], 0.04), 3.4, 7, 'spire', { foot: 18.6, windows: 'none' })], { doors: [{ at: [135, 50], to: 'court' }] });
    this.add('chapel', 'chapel', [mass(box([173, 42], [10, 22], -0.05), 12, 9, 'gable', { windows: 'tall', storeys: 1, buttressed: true, along: 0.242 }),
      mass(box([174, 56], [7.5, 7.5], -0.05), 27, 33, 'spire', { windows: 'tall', storeys: 3, covered: 'copper' }), mass(box([172.4, 29], [7, 5], -0.05), 10, 5, 'hip', { windows: 'tall', storeys: 1 })]);
    this.add('lodging', 'lodging', [mass(box([150, 62.5], [26, 7.5]), 9, 6, 'mansard', { windows: 'tall', storeys: 3 })], { doors: [{ at: [146, 58], to: 'court' }],
      chimneys: [{ at: [141, 62.5], high: 17, smokes: true }, { at: [157, 62.5], high: 17, smokes: true }] });
    for (const [i, [x, y, r, high, rise]] of ([[112, 31, 3.6, 19, 13], [110, 62, 4, 20, 14], [189, 30, 3.6, 21, 13], [191, 60, 4, 19, 14], [150, 18, 4, 23, 16]] as const).entries()) {
      tower(`tower ${i}`, [x, y], [r, high, rise]);
    }
    for (const x of [142, 157]) { tower(`gate tower ${x}`, [x, 74], [4.2, 21, 15], 'cone'); }
    this.add('gate', 'gatehouse', [mass(box([149.5, 74], [11, 6]), 15, 6, 'hip', { windows: 'tall', storeys: 3 })], { doors: [{ at: [149.5, 77.2], to: 'hill' }] });
  }
  private walls(): CityWall[] {
    const line = (id: string, points: Point[], high: number, thick: number): CityWall => ({ id, by: CitySample.by('wall'), line: points, high, thick });
    return [line('west curtain', [[142, 74], [110, 62], [112, 31], [150, 18]], 11, 2.2), line('east curtain', [[150, 18], [189, 30], [191, 60], [157, 74]], 11, 2.2),
      line('town wall west', [[14, 72], [34, 54], [52, 18], [90, 6], [150, 18]], 8, 1.8), line('town wall east', [[150, 18], [214, 8], [248, 34], [262, 80], [258, 156]], 8, 1.8)];
  }
  private ways(): CityWay[] {
    const way = (id: string, kind: CityWay['kind'], wide: number, line: Point[], paved: CityWay['paved'] = 'cobble'): CityWay => ({ id, kind, wide, line, paved, by: CitySample.by(kind) });
    const quay = (side: number): Point[] => Array.from({ length: 25 }, (_, i) => CitySample.shore(14 + i * 9.6, side)).map(([x, y]) => [x, y + side * 2.4]);
    const [north, south] = CitySample.crossing;
    return [way('high street', 'road', 5.6, [[149.5, 77], [147, 90], [138, 104], north]), way('south road', 'road', 5.6, [south, [97, 158], [92, 196], [96, 300]]),
      way('north quay', 'quay', 4.6, quay(-1), 'ashlar'), way('south quay', 'quay', 4.6, quay(1), 'ashlar'),
      ...CitySample.streets.map((line, i) => way(`street ${i}`, i % 3 ? 'street' : 'lane', i % 3 ? 3.6 : 2.6, line))];
  }
  private static readonly streets: Point[][] = [[[132, 104], [100, 86], [70, 74], [26, 66]], [[100, 86], [92, 60], [86, 24]], [[70, 74], [62, 44], [64, 20]],
    [[146, 106], [180, 112], [214, 122], [252, 128]], [[180, 112], [202, 84], [212, 50]], [[140, 110], [166, 132], [196, 154], [250, 166]], [[214, 122], [234, 92], [238, 56]],
    [[98, 158], [70, 140], [40, 120], [8, 112]], [[96, 166], [130, 176], [170, 200], [206, 232]], [[94, 180], [60, 166], [10, 146]], [[92, 198], [60, 196], [12, 184]],
    [[93, 186], [124, 200], [146, 232]], [[166, 132], [186, 128], [214, 122]], [[116, 95], [112, 72], [104, 50]], [[190, 133], [222, 146], [250, 148]], [[40, 120], [30, 153], [24, 186]], [[94, 212], [50, 214], [6, 210]]];
  // Whether a house may stand there: off the stream and the castle's hill, and on no other's ground.
  private free(line: readonly Point[]): boolean {
    const all = [...this.houses.map(h => h.masses[0]!.outline), [[126, 94], [152, 94], [152, 114], [126, 114]] as Point[], ...this.trodden];
    return line.every(p => CitySample.off(p) > 15.5 && CitySample.slope(p) > 41.5 && p[1] > 8 && p[0] > 4 && p[0] < 258) && !all.some(other => CitySample.over(line, other));
  }
  private readonly trodden = this.ways().filter(w => w.kind !== 'quay').flatMap(w => Flat.strip(w.line, w.wide + 0.5).map(s => s.at));
  private static over(a: readonly Point[], b: readonly Point[]): boolean {
    const apart = (p: readonly Point[], q: readonly Point[]): boolean => Flat.sides(p).some(({ a: on, out }) =>
      q.every(c => (c[0] - on[0]) * out[0] + (c[1] - on[1]) * out[1] > -0.06));
    return !apart(a, b) && !apart(b, a);
  }
  // Houses wall to wall along a line, their ends to the street, each as high and as wide as its key has it.
  private row(name: string, [a, b]: readonly [Point, Point], [side, off]: Point): void {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long] as const, n = [-u[1] * side, u[0] * side] as const;
    const turn = Math.atan2(u[1], u[0]);
    for (let at = 0, i = 0; at < long - 3; i++) {
      const chance = this.chance.about(`${name} ${i}`), wide = 4 + 2.6 * chance.of('wide'), deep = 7 + 3 * chance.of('deep'), storeys = chance.whole('storeys', 2, 4) + (chance.of('tall') < 0.14 ? 1 : 0);
      const along = at + wide / 2, mid: Point = [a[0] + u[0] * along + n[0] * (off + deep / 2), a[1] + u[1] * along + n[1] * (off + deep / 2)], outline = CitySample.box(mid, [wide, deep], turn);
      if (!this.free(outline)) { at += 0.8; continue; }
      const turned = chance.of('turned') < 0.7, high = storeys * 2.15 + 0.5 * chance.of('high'), rise = (turned ? wide : deep) * (0.55 + 0.28 * chance.of('rise'));
      const mass = CitySample.mass(outline, high, rise, chance.of('roof') < 0.85 ? 'gable' : 'hip', { storeys, along: (turn + (turned ? Math.PI / 2 : 0)) / (2 * Math.PI),
        walls: chance.pick('walls', ['timber', 'timber', 'plaster', 'plaster', 'brick', 'rubble']), covered: chance.pick('covered', ['tile', 'tile', 'tile', 'slate', 'slate', 'thatch']) });
      const front: Point = [mid[0] - n[0] * deep / 2, mid[1] - n[1] * deep / 2];
      this.add(`${name} ${i}`, 'house', [mass], { doors: [{ at: front, to: name }], chimneys: [{ at: [mid[0] + u[0] * wide * 0.28, mid[1] + u[1] * wide * 0.28], high: high + rise + 0.6, smokes: chance.of('smokes') < 0.6 }] });
      at += wide + 0.04;
    }
  }
  private town(): void {
    const { mass, box } = CitySample;
    this.add('minster', 'minster', [mass(box([128, 158], [26, 9], 0.3), 13, 9, 'gable', { windows: 'great', storeys: 1, buttressed: true, along: 0.3 / 2 / Math.PI }), mass(box([131, 159], [7.5, 19], 0.3), 12.5, 8, 'gable', { windows: 'great', storeys: 1, along: 0.25 + 0.3 / 2 / Math.PI }),
      ...[-3.6, 3.6].map(y => mass(box([114.2 - y * 0.3, 153.8 + y], [6, 6], 0.3), 27, 22, 'spire', { windows: 'tall', storeys: 4, covered: 'lead' }))]);
    this.add('guildhall', 'guildhall', [mass(box([121, 88], [14, 8], 0.45), 10, 7, 'hip', { walls: 'brick', storeys: 3, windows: 'tall', covered: 'copper' }), mass(box([121, 88], [3, 3], 0.45), 4, 6, 'dome', { foot: 15, windows: 'tall', storeys: 1, covered: 'copper' })]);
    for (const [i, line] of [[[149, 84], [147, 92], [138, 104], CitySample.crossing[0]] as Point[], [CitySample.crossing[1], [97, 158], [92, 196], [94, 232]] as Point[], ...CitySample.streets].entries()) {
      for (const [k, b] of line.slice(1).entries()) { for (const side of [1, -1]) { this.row(`street ${i} ${k} ${side}`, [line[k]!, b], [side, i < 2 ? 3.2 : 2.1]); } }
    }
    // Another row behind, its yards between.
    for (const [i, line] of CitySample.streets.entries()) { for (const [k, b] of line.slice(1).entries()) { for (const side of [1, -1]) { this.row(`behind ${i} ${k} ${side}`, [line[k]!, b], [side, 15]); } } }
  }
  private grown(): CityGrown[] {
    const out: CityGrown[] = [];
    for (let i = 0; i < 4200; i++) {
      const c = this.chance.about(`tree ${i}`), at: Point = [c.of('x') * 480 - 108, c.of('y') * 440 - 104], [x, y] = at, slope = CitySample.slope(at);
      const beyond = x < 8 || x > 260 || y < 6 || y > 236, hill = slope > 31 && slope < 40 && c.of('hill') < 0.5, wood = this.chance.field(x, y, { across: 46 }) > 0.5;
      const box = CitySample.box(at, [2.4, 2.4]);
      if (CitySample.off(at) < 18 || beyond && !wood || slope < 31 || !beyond && !hill && (c.of('yard') < 0.4 || !this.free(box))) { continue; }
      if (this.works.some(w => CitySample.over(box, w))) { continue; }
      out.push({ id: `tree ${i}`, by: CitySample.by('wood'), kind: c.of('kind') < 0.14 ? 'poplar' : 'tree', at, wide: (beyond ? 5.5 : 2.8) + 3.4 * c.of('wide'), high: (beyond ? 7 : 4.6) + 4 * c.of('high') });
    }
    return out;
  }
  private readonly works = this.walls().flatMap(w => Flat.strip(w.line, w.thick + 2).map(s => s.at));
  private stood(): CityStood[] {
    const out: CityStood[] = [], put = (kind: string, at: Point, wide: number, turned = 0): void => { out.push({ id: `${kind} ${out.length}`, by: CitySample.by(kind), kind, at, turned, wide }); };
    for (let i = 0; i < 24; i++) { const x = 18 + i * 9.6; if (Math.abs(x - 112) > 8) { for (const side of [-1, 1]) { const [a, b] = CitySample.shore(x, side); put('lamp', [a, b + side * 0.9], 0.4); } } }
    for (const line of CitySample.streets) { for (const [k, b] of line.slice(1).entries()) { const a = line[k]!; for (const t of [0.25, 0.75]) { put('lamp', [a[0] + (b[0] - a[0]) * t + 1.5, a[1] + (b[1] - a[1]) * t], 0.4); } } }
    for (const [x, y] of [[129, 97], [149, 97], [129, 111], [149, 111], [146, 84], [152, 84], [140, 50], [160, 50]] as const) { put('lamp', [x, y], 0.4); }
    for (let i = 0; i < 9; i++) { put('stall', [130.5 + i % 5 * 4.4 + (i > 4 ? 2 : 0), i > 4 ? 109 : 100], 2.2, 0.01 * (i % 3)); }
    put('fountain', [143, 105], 3); put('statue', [150, 53], 2.4);
    for (const [x, off, wide] of [[40, -6, 3], [60, 3, 5], [84, -4, 2.6], [136, 5, 3], [150, -3, 6], [176, 5, 3], [200, -2, 5]] as const) { put('boat', [x, CitySample.stream(x) + off], wide, Math.atan(CitySample.stream(x + 0.5) - CitySample.stream(x - 0.5)) / 2 / Math.PI); }
    const [x, y] = CitySample.shore(76, -1); put('crane', [x, y - 2], 4, 0.25);
    return out;
  }
}
