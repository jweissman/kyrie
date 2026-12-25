import type { Vector2 } from 'three';
import type { BoardGround } from './board-ground';
import { Noise } from './noise';
import type { PathReach } from './path-reach';
import { Scatter, type Spot } from './scatter';

// Where the country's growing things and furniture stand, hex by hex, by its land: woods in layers (over the canopy
// of the wood's own ground, broadleaf crowns in many greens and a few already turning, firs over those, the more of
// them the higher the wood), heather and boulders on the fells, reeds and pools in the fens,
// fields and hedges about the towns, bushes and gorse, walls across the open hill, a farmstead by a road, sheep on the
// grazing, a group of peaks on each hex of the heights. Nothing stands on a river, a road, or the middle of a town.
export class BoardFlora {
  readonly spots: Record<string,
    Spot[]> = { broadleaf: [], fir: [], rock: [], heather: [], reed: [], strip: [], massif: [],
    bush: [], sheep: [], wall: [], hedge: [], farm: [], pool: [], palm: [] };
  private static readonly greens = ['#46663d', '#3c5c38', '#52703f', '#43603f', '#5c6d3b', '#4b6a44', '#6c6a3a',
    '#76603a'];
  private static readonly firs = ['#2a4532', '#2f4c35', '#34492f'];
  private static readonly frosted = ['#41564d', '#4c6158', '#5a6d66'];
  private static readonly palms = ['#4f6a2f', '#5c7434', '#667a36'];
  private static readonly gardens = ['#5f6e2f', '#6f7a38', '#7d7a40'];
  private static readonly fields = ['#7b7a44', '#5c6935', '#8b7c4c', '#6d7a3e', '#857245'];
  private readonly towns: Set<number>;
  private readonly roads: Set<number>;
  // Where the places of a hex seen near stand, each kept clear.
  private readonly marks: Vector2[];
  constructor(private readonly ground: BoardGround, private readonly keep: { rivers: PathReach; roads: PathReach },
    towns: number[]) {
    const near = ground.grid.near;
    this.towns = new Set(towns); this.roads = new Set(Object.values(ground.land.roads).flat());
    this.marks = near === undefined ? [] : ground.land.marks.map(m => ground.grid.of(m));
    for (const c of ground.grid.drawn) { this.grow(c); }
  }
  private grow(c: number): void {
    if (this.ground.land.terrain === 'frost') { this.cold(c); return; }
    if (['desert', 'saltflat', 'volcanic'].includes(this.ground.land.terrain ?? '')) { this.dry(c); return; }
    const cover = this.ground.cover(c),
      nearTown = [...this.towns].some(t => this.ground.grid.centres[t]!.distanceTo(this.ground.grid.centres[c]!) < 1.6);
    if (cover === 'w') { this.wood(c); }
    if (cover === '.') {
      if (nearTown) { this.many(c, ['strip', 9, 0.34], i => [1, BoardFlora.fields[i % 5]!]); }
      if (nearTown && !this.towns.has(c)) { this.many(c, ['hedge', 3, 0.28],
        i => [0.8 + Noise.hash(c, i) * 0.5, '#2f4a27']); }
      if (!this.towns.has(c) && this.roads.has(c) && Noise.hash(c, 110) < 0.55) { this.many(c, ['farm', 1, 0.24],
        () => [1, '#ffffff']); }
      this.many(c, ['broadleaf', 3, 0.4],
        i => Noise.hash(c, i + 40) < 0.55 ? [0.75 + Noise.hash(c, i) * 0.4, '#456d40'] : undefined);
    }
    if (cover === 'h' || cover === '.') {
      this.many(c, ['bush', 4, 0.4], i => Noise.hash(c, i + 60) < 0.6
        ? [0.7 + Noise.hash(c, i) * 0.6, cover === 'h' && Noise.hash(c, i) < 0.5 ? '#7d7a3a' : '#43602f'] : undefined);
    }
    if (cover === 'h') { this.many(c, ['heather', 3, 0.4], i => [0.6 + Noise.hash(c, i) * 0.3, '#6a5a3e']); }
    if (cover === 'f') {
      this.many(c, ['heather', 7, 0.4],
        i => [(0.8 + Noise.hash(c, i) * 0.7) * 0.65, Noise.hash(c, i + 2) > 0.5 ? '#5e4752' : '#6b5442']);
      this.many(c, ['rock', 3, 0.4], i => [(0.6 + Noise.hash(c, i) * 0.9) * 0.5, '#85827b']);
    }
    if ((cover === 'f' || cover === 'h') && Noise.hash(c, 95) < 0.5) { this.many(c, ['wall', 1, 0.16],
      () => [0.8 + Noise.hash(c, 96) * 0.5, '#8a8577']); }
    if (cover === 'p') {
      const [x, z] = this.around(c, 1, 0.08);
      this.put('massif', c, [x, z], [1.3 + Noise.hash(c, 2) * 0.35, '#ffffff']);
      this.many(c, ['rock', 5, 0.42], i => [(0.9 + Noise.hash(c, i) * 1.1) * 0.5, '#8f8b82']);
    }
    if (cover === ',') {
      this.many(c, ['reed', 12, 0.4],
        i => [0.7 + Noise.hash(c, i) * 0.6, Noise.hash(c, i + 1) > 0.5 ? '#8d7c49' : '#6f6a3f']);
      this.many(c, ['pool', 3, 0.32], i => [0.6 + Noise.hash(c, i) * 0.7, '#1f3a48']);
    }
    if ((cover === 'f' || cover === 'h' || cover === '.') && !this.towns.has(c) && Noise.hash(c,
      90) < 0.45) { this.flock(c); }
  }
  // A frost country's growth: firs alone in its woods, dusted with snow; low scrub on the tundra about the towns and
  // their few fields; lichen and stone on the heath and the fells; reeds standing out of the frozen fens; peaks as
  // anywhere. No sheep graze it and no broadleaf grows.
  private cold(c: number): void {
    const cover = this.ground.cover(c), town = this.towns.has(c);
    if (cover === 'w') {
      this.many(c, ['fir', this.ground.levels[c]! > 0.2 ? 14 : 10, 0.42], i => [(0.9 + Noise.hash(c, i + 9) * 0.5) * 1.1,
        BoardFlora.frosted[i % 3]!]);
    }
    if (cover === '.') {
      const g = this.ground.grid, near = [...this.towns].some(t => g.centres[t]!.distanceTo(g.centres[c]!) < 1.6);
      if (!town && near) {
        this.many(c, ['strip', 4, 0.3], i => [0.8, BoardFlora.fields[(i + 2) % 5]!]);
      }
      this.many(c, ['bush', 3, 0.4],
        i => Noise.hash(c, i + 60) < 0.5 ? [0.5 + Noise.hash(c, i) * 0.4, '#5f634e'] : undefined);
    }
    if (cover === 'h' || cover === 'f') {
      this.many(c, ['heather', cover === 'f' ? 6 : 4, 0.4], i => [0.55 + Noise.hash(c, i) * 0.3,
        Noise.hash(c, i + 2) > 0.5 ? '#9a988a' : '#7f7d6e']);
      this.many(c, ['rock', cover === 'f' ? 4 : 2, 0.42], i => [(0.6 + Noise.hash(c, i) * 0.9) * 0.5, '#a7aaad']);
    }
    if (cover === 'p') {
      const [x, z] = this.around(c, 1, 0.08);
      this.put('massif', c, [x, z], [1.3 + Noise.hash(c, 2) * 0.35, '#ffffff']);
    }
    if (cover === ',') { this.many(c, ['reed', 7, 0.4], i => [0.6 + Noise.hash(c, i) * 0.5, '#8d8a6c']); }
  }
  // A desert's growth: palms in its groves; thorn scrub and stones on the waste, and the strips of the oasis gardens by
  // its towns; a few shrubs in the hollows of the dunes; boulders on the rock; mesas of red sandstone on the heights;
  // reeds about the salt pans and the water. No sheep, and no broadleaf.
  private dry(c: number): void {
    const cover = this.ground.cover(c), town = this.towns.has(c), g = this.ground.grid;
    if (cover === 'w') {
      this.many(c, ['palm', 9, 0.4], i => [0.85 + Noise.hash(c, i + 9) * 0.45, BoardFlora.palms[i % 3]!]);
    }
    if (cover === '.') {
      if (!town && [...this.towns].some(t => g.centres[t]!.distanceTo(g.centres[c]!) < 1.6)) {
        this.many(c, ['strip', 5, 0.3], i => [0.9, BoardFlora.gardens[i % 3]!]);
      }
      this.many(c, ['bush', 4, 0.42], i => Noise.hash(c, i + 60) < 0.6 ? [0.4 + Noise.hash(c, i) * 0.4, '#6e6a3e'] : undefined);
      this.many(c, ['rock', 3, 0.42], i => [(0.4 + Noise.hash(c, i) * 0.6) * 0.5, '#9c8463']);
    }
    if (cover === 'h') { this.many(c, ['bush', 2, 0.4], i => [0.35 + Noise.hash(c, i) * 0.3, '#7a7442']); }
    if (cover === 'f') { this.many(c, ['rock', 6, 0.42], i => [(0.7 + Noise.hash(c, i) * 0.9) * 0.5, '#9a6a4a']); }
    if (cover === 'p') {
      const [x, z] = this.around(c, 1, 0.08);
      this.put('massif', c, [x, z], [1.1 + Noise.hash(c, 2) * 0.3, '#d29a6c']);
    }
    if (cover === ',') { this.many(c, ['reed', 6, 0.4], i => [0.6 + Noise.hash(c, i) * 0.5, '#8f8a55']); }
  }
  // A wood in its layers: over its canopy (see BoardGround), broadleaf crowns standing out of it, firs over all.
  private wood(c: number): void {
    const upland = this.ground.levels[c]! > 0.2;
    this.many(c, ['broadleaf', upland ? 7 : 13, 0.42], i => [0.85 + Noise.hash(c, i + 7) * 0.45,
      BoardFlora.greens[Math.floor(Noise.hash(c + i, 5) ** 2.2 * 8)]!]);
    this.many(c, ['fir', upland ? 10 : 5, 0.4], i => [(0.95 + Noise.hash(c, i + 9) * 0.5) * 1.1,
      BoardFlora.firs[i % 3]!]);
  }
  private flock(c: number): void {
    const [x, z] = this.around(c, 90, 0.24);
    for (let k = 0; k < 3 + Math.floor(Noise.hash(c, 91) * 4); k++) {
      const a = k * 2.1 + Noise.hash(c, k), r = 0.04 + Noise.hash(k, c) * 0.06;
      this.put('sheep', c, [x + Math.cos(a) * r, z + Math.sin(a) * r], [1, '#ffffff']);
    }
  }
  private many(c: number, [kind, n, spread]: [string, number, number],
    what: (i: number) => [number, string] | undefined): void {
    // Near, the more of them and the smaller, so that a hex is as full as it was.
    const most = Math.round(n / this.ground.grid.stature);
    for (let i = 0; i < most; i++) {
      const w = what(i);
      if (w) { this.put(kind, c, this.around(c, i + kind.length * 13, spread), w); }
    }
  }
  private around(c: number, k: number, spread: number, centre?: [number, number]): [number, number] {
    const p = this.ground.grid.centres[c]!, a = Noise.hash(c * 3 + k, 11) * 6.28,
      r = Math.sqrt(Noise.hash(c * 5 + k, 13)) * spread;
    return [(centre?.[0] ?? p.x) + Math.cos(a) * r, (centre?.[1] ?? p.y) + Math.sin(a) * r];
  }
  private put(kind: string, c: number, [x, z]: [number, number], [s, color]: [number, string]): void {
    const p = this.ground.grid.centres[c]!,
      clear = kind === 'wall' || kind === 'hedge' || kind === 'farm' ? 0.08 : 0.06;
    if (this.ground.grid.cellAt(x, z) !== c || this.keep.rivers.near(x, z, clear + 0.03)) { return; }
    const { stature: small, town } = this.ground.grid;
    const about = (town < 1 ? 0.5 : 0.33) * town;
    if (this.keep.roads.near(x, z, clear * small) || this.towns.has(c) && Math.hypot(x - p.x, z - p.y) < about
      || this.marks.some(m => Math.hypot(x - m.x, z - m.y) < 0.07)) { return; }
    this.spots[kind]!.push(Scatter.spot(c, [x, z], s * small, color));
  }
}
