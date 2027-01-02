import { WendingPlan, type Lane } from '../../src/topology/village/wending-plan';
import { Masonry } from './masonry';
import { SolidChance } from './solid-chance';
import { SquaredBody } from './solid-body';
import { SolidStair } from './solid-stair';
import type { U, V } from './solid-types';
import { Ways } from './solid-ways';
import type { Solids } from './solids';

type Plot = readonly [number, number, number, number];

// The ground of Wending Cross, in one piece with the country about it: it goes down into the brook and the mill-pond,
// up
// the flank of the rise, and far off into low hills; the water; and what one goes over that by.
export class WendingGround {
  // How far the country goes on past the village, in squares.
  static readonly past = 24;
  constructor(private readonly of: Solids) {}
  put(): void { this.lies(); this.water(); this.bridge(); this.sluice(); this.slabs(); this.climbs(); }
  // In plots, closer where the ground bends.
  private lies(): void {
    const { past } = WendingGround, [wide, tall] = WendingPlan.size;
    for (let x = -past; x < wide + past; x += 12) {
      for (let y = -past; y < tall + past; y += 13) {
        const plot: Plot = [x, y, Math.min(12, wide + past - x), 13], far = x < -2 || y < -2 || x >= wide || y >= tall;
        const each = far ? 0.4 : WendingGround.bends(plot) ? 1.7 : 0.85;
        this.of.hung({ many: [Math.ceil(plot[2] * each), Math.ceil(plot[3] * each)], stuff: 'grass', out: [0, 0, 1],
          at: WendingGround.lie.bind(WendingGround, plot), worn: WendingGround.worn.bind(WendingGround), whole: true });
      }
    }
    for (let x = -past; x < wide + past; x += 2) {
      for (let y = -past; y < tall + past; y += 2) {
        const top = WendingGround.high(x + 1, y + 1) - 0.1;
        this.of.bodies.push(new SquaredBody([x + 1, y + 1, top - 1], [1, 1, 1], Ways.plain));
      }
    }
  }
  private static bends([x, y, w, h]: Plot): boolean {
    return Array.from({ length: 36 }, (_, i) => [x + i % 6 * w / 5, y + Math.floor(i / 6) * h / 5] as const).some(
      ([a, b]) =>
      WendingPlan.bank(a, b) < 1 || (WendingPlan.risen(a, b) > 0 && WendingPlan.risen(a, b) < 1));
  }
  private static lie([x, y, w, h]: Plot, a: number, b: number): V {
    return [x + w * a, y + h * b, WendingGround.high(x + w * a, y + h * b)];
  }
  private static soft(this: void, t: number): number { return t * t * (3 - 2 * t); }
  // How high it is at a place, under the water too.
  static high(x: number, y: number): number {
    const { noise } = SolidChance, { bed, up, climbs, houses, size: [wide, tall] } = WendingPlan;
    const out = Math.max(0, -x, x - wide, -y, y - tall), { soft } = WendingGround;
    const sunk = soft(Math.max(0, Math.min(1, (0.75 - WendingPlan.bank(x, y)) / 1.5)));
    const hills = soft(Math.min(1, out / 22)) * (3.4 + 4 * noise(x * 0.035, y * 0.035, 2)) * (1 - sunk);
    const climb = climbs.find(c => WendingPlan.in(c.at, x, y, 0.3));
    if (climb) {
      const [l, t, w, h] = climb.at;
      return Math.max(0, Math.min(1, climb.up ? 1 - (y - t) / h : (x - l) / w)) * up - 0.45;
    }
    const risen = WendingPlan.risen(x, y) * up, level = risen > up - 0.01 || risen < 0.01;
    const under = Object.values(houses).some(({ at }) => WendingPlan.in(at, x, y, -0.3)) ? 0.16 : 0;
    return Math.max(risen, hills) + bed * sunk - under - 0.03 + 0.03 * noise(x * 0.7, y * 0.7, 1)
      + (level ? 0 : 0.12 * noise(x * 0.5, y * 0.5, 4));
  }
  // Trodden on a way, and by a door; and less than nothing by the water and under it, where it is earth.
  private static worn(x: number, y: number): number {
    const bank = WendingPlan.bank(x, y);
    if (bank < 0.5) { return -Math.min(1, (0.5 - bank) / 1.2); }
    const { noise } = SolidChance, edge = 0.5 * noise(x * 0.6, y * 0.6, 7);
    let most = WendingPlan.in([89, 33, 9, 24], x, y) ? 0.9 : Math.max(0, 1 - Math.hypot(x - 60, y - 47) / 3.2) * 0.8;
    for (const road of WendingPlan.roads) { most = Math.max(most, this.near(road, [x, y], edge)); }
    for (const lane of WendingPlan.lanes) { most = Math.max(most, 0.85 * this.near(lane, [x, y], edge)); }
    return most;
  }
  private static near({ along, half }: Lane, [x, y]: U, edge: number): number {
    return Math.max(0, Math.min(1, (half + 0.55 - edge - WendingPlan.off(along, x, y)) / 0.7));
  }
  private water(): void {
    const { brook: { along }, water, pond: [x, y, w, h] } = WendingPlan;
    for (const [i, to] of along.slice(1).entries()) {
      const from = along[i]!, long = Math.hypot(to[0] - from[0], to[1] - from[1]);
      this.of.hung({ many: [5, Math.ceil(long / 1.5)], stuff: 'pool', out: [0, 0, 1], whole: true, worn: WendingGround.deep,
        at: WendingGround.along.bind(WendingGround, [i, water]) });
    }
    this.of.hung({ many: [14, 10], stuff: 'pool', out: [0, 0, 1], whole: true, worn: WendingGround.still,
      at: WendingGround.pond.bind(undefined, [x - w - 1, y - h - 1, 2 * (w + 1), 2 * (h + 1)], water + 0.03) });
  }
  // How the brook goes, and the pond.
  private static deep(this: void): number { return 0.5; }
  private static still(this: void): number { return 0.9; }
  private static pond(this: void, [x, y, w, h]: Plot, z: number, a: number, b: number): V {
    return [x + w * a, y + h * b, z];
  }
  private static at(i: number): U {
    const { brook: { along } } = WendingPlan;
    return along[Math.max(0, Math.min(along.length - 1, i))]!;
  }
  // The way across it there.
  private static square(i: number): U {
    const [p, q] = [this.at(i - 1), this.at(i + 1)], long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [-(q[1] - p[1]) / long, (q[0] - p[0]) / long];
  }
  // On the brook's own sheet: so far down the nth piece of it, and across.
  private static along([nth, z]: U, a: number, b: number): V {
    const [c, d, e, f] = [this.at(nth), this.at(nth + 1), this.square(nth), this.square(nth + 1)];
    const out = (0.5 - a) * 5.4;
    return [c[0] + (d[0] - c[0]) * b + (e[0] + (f[0] - e[0]) * b) * out, c[1] + (d[1] - c[1]) * b
      + (e[1] + (f[1] - e[1]) * b) * out, z];
  }
  // Of stone, with one low arch, and a wall on either side that rises to its middle.
  private bridge(): void {
    const { of, of: { chance: r } } = this, [l, t, w, h] = WendingPlan.over.bridge, masonry = new Masonry(of);
    for (let x = l - 0.6; x < l + w + 0.5; x += 0.8) {
      masonry.row(t, t + h, [0.7, 1.1], (a, b) => of.piece({ at: [x + 0.4, (a + b) / 2, -0.09 + r.of(-0.01, 0.01)],
        half: [0.385, (b - a) / 2 - 0.015, 0.09], stuff: 'paving', round: 0.05, rough: 0.03, fine: 1.2, shade: r.of(0.85, 1.1) }));
    }
    of.piece({ at: [l + w / 2, t + h / 2, -0.26], half: [w / 2 + 0.4, h / 2, 0.1], stuff: 'wall', round: 0, shade: 0.7 });
    for (const y of [t - 0.3, t + h + 0.3]) {
      for (let i = 0; i < 12; i++) {
        const turn = (i + 0.5) / 12 * Math.PI, [c, s] = [Math.cos(turn), Math.sin(turn)];
        of.piece({ at: [l + w / 2 + c * 2.35, y, -1.5 + s * 1.3], half: [0.33, 0.34, 0.2], ways: [[-s, 0, c], [0, 1, 0],
          [c, 0, s]],
          stuff: 'wall', round: 0.05, rough: 0.02, shade: r.of(1, 1.2), whole: true });
      }
      for (const side of [-1, 1]) {
        of.piece({ at: [l + w / 2 + side * 3.45, y, -0.95], half: [0.95, 0.3, 0.95], stuff: 'wall', round: 0.05, rough: 0.03 });
      }
      masonry.row(l - 0.8, l + w + 0.8, [0.7, 1.1], (a, b) => {
        const middle = ((a + b) / 2 - l - w / 2) / (w / 2 + 0.8), high = 0.62 + 0.45 * (1 - middle * middle);
        of.piece({ at: [(a + b) / 2, y, high / 2 - 0.1], half: [(b - a) / 2 - 0.015, 0.25, high / 2 + 0.1], stuff: 'wall',
          round: 0.05, rough: 0.03, fine: 1, shade: r.of(0.9, 1.15) });
        of.piece({ at: [(a + b) / 2, y, high + 0.07], half: [(b - a) / 2, 0.32, 0.08], stuff: 'wall', round: 0.05, shade: r.of(1.1, 1.3) });
      });
    }
  }
  // Boards over the mill's sluice, with a rail on the side of the pond.
  private sluice(): void {
    const { of, of: { chance: r } } = this, [l, t, w, h] = WendingPlan.over.sluice;
    for (let x = l + 0.2; x < l + w - 0.3; x += 0.36) {
      of.piece({ at: [x, t + h / 2, -0.05], half: [0.165, h / 2 + 0.1, 0.05], stuff: 'wood', shade: r.of(0.8, 1.1), round: 0.02 });
    }
    for (const y of [t + 0.2, t + h - 0.2]) { of.beam([l, y, -0.2], [l + w - 1, y, -0.2], [0.22, 0.2], { stuff: 'wood' }); }
    of.beam([l + 3.9, t, 1], [l + w - 1.4, t, 1], [0.1, 0.12], { stuff: 'wood' });
    for (let x = l + 4; x < l + w - 1; x += 1.7) { of.beam([x, t, -1.6], [x, t, 1.05], [0.16, 0.16], { stuff: 'wood' }); }
    of.piece({ at: [l + 4.2, t - 0.3, -0.85], half: [1.6, 0.06, 0.7], stuff: 'wood', shade: 0.7 });
  }
  // Great flat stones at the ford, each on two others: whoever walks goes dry, and carts go through beside them.
  private slabs(): void {
    const { of, of: { chance: r } } = this, [l, t, w, h] = WendingPlan.over.slabs;
    for (let x = l, i = 0; x < l + w; x += 2.2, i++) {
      for (const [a, b] of [[t, t + h / 2], [t + h / 2, t + h]] as const) {
        of.piece({ at: [x + 1.1, (a + b) / 2, -0.11 + r.of(-0.02, 0.01)], half: [1.07, (b - a) / 2 - 0.03, 0.12], stuff: 'paving',
          round: 0.08, rough: 0.05, fine: 0.8, shade: r.of(0.8, 1.05) });
      }
      of.piece({ at: [x, t + h / 2, -0.9], half: [0.3, h / 2 - 0.2, 0.68], stuff: 'wet', round: 0.08, rough: 0.05 });
    }
  }
  private climbs(): void {
    for (const { at, up } of WendingPlan.climbs) {
      new SolidStair(this.of, { at, from: 0, rise: WendingPlan.up, up, many: 12, look: { stuff: 'paving', shade: 0.95,
        round: 0.03, rough: 0.02 } }).steps();
    }
  }
}
