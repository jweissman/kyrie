import { GreatWardPlan } from '../../src/topology/city/great-ward-plan';
import type { Rect } from '../../src/topology/city/squares';
import { LevelWater } from './level-water';
import { SolidStair } from './solid-stair';
import type { Finish, U, V } from './solid-types';
import type { Solids } from './solids';

// The ground of the great ward in plain masses (GreatWardPlan): its paving, the canal and the bridges over that, the
// Concourse with its dry fountain and the arches about it, and the Law Steps with the king's towers behind them.
export class WardRough {
  static readonly deep = -1.7;
  constructor(private readonly of: Solids) {}
  put(): void { this.ground(); this.canal(); this.arches(); this.fountain(); this.law(); this.edges(); }
  box([x, y, w, h]: Rect, [from, to]: U, look: Finish): void {
    this.of.piece({ round: 0.05, fine: 6, ...look, at: [x + w / 2, y + h / 2, (from + to) / 2],
      half: [w / 2, h / 2, (to - from) / 2] });
  }
  private ground(): void {
    const { canal: [l, , w] } = GreatWardPlan, r = this.of.chance;
    for (let y = -4; y < 196; y += 8) {
      for (let x = l + w; x < 230; x += 8) { this.plot([x, y, 8, 8], r.of(0.95, 1.12)); }
      for (const x of [l - 8, l - 16]) { this.plot([x, y, 8, 8], r.of(0.95, 1.12)); }
    }
  }
  private plot(at: Rect, shade: number): void {
    this.box(at, [-0.3, 0], { stuff: 'paving', shade, round: 0, fine: 8, cast: false });
  }
  private canal(): void {
    const { of, of: { chance: r } } = this, { canal: [x, y, w, h], bridges } = GreatWardPlan, { deep } = WardRough;
    for (let b = y - 5; b < y + h + 8; b += 10) {
      of.hung(new LevelWater([x, b, w, 10], deep, 0.55).sheet({ many: [8, 8], shade: 109 }));
      for (const a of [x - 0.35, x + w - 0.25]) {
        this.box([a, b, 0.6, 9.96], [deep - 0.8, 0.02], { stuff: 'wall', shade: 0.85 });
        this.box([a - 0.08, b, 0.76, 9.96], [0.02, 0.24], { stuff: 'wall', shade: 1.3 });
      }
      this.boat([x + r.of(2, w - 2), b + r.of(1, 8)], r.next() < 0.45);
    }
    for (const [a, b, c, d] of bridges) {
      this.box([a, b, c, d], [-0.55, 0.06], { stuff: 'wall', shade: 1.15, fine: 2 });
      for (const side of [b - 0.1, b + d - 0.3]) {
        this.box([a, side, c, 0.4], [0, 0.85], { stuff: 'wall', shade: 1.25 });
        this.box([a - 0.1, side - 0.07, c + 0.2, 0.54], [0.85, 0.98], { stuff: 'wall', shade: 1.5 });
      }
      for (const s of [a + 0.6, a + c / 2 - 0.5, a + c - 1.6]) { this.box([s, b + 0.1, 1, d - 0.2], [deep - 0.8, -0.5],
        { stuff: 'wall', shade: 0.9 }); }
    }
  }
  private boat([x, y]: U, there: boolean): void {
    if (!there || GreatWardPlan.bridges.some(([, b, , d]) => y > b - 3 && y < b + d + 3)) { return; }
    const { deep } = WardRough, look = { stuff: 'wood', shade: 1.1 } as const;
    this.box([x - 0.75, y - 2, 1.5, 4], [deep - 0.1, deep + 0.12], look);
    for (const s of [-0.85, 0.7]) { this.box([x + s, y - 2, 0.15, 4], [deep, deep + 0.5], look); }
    for (const s of [-2.1, 1.95]) { this.box([x - 0.75, y + s, 1.5, 0.15], [deep, deep + 0.6], look); }
  }
  // About the ring, where no street comes in: a wall on arches, all of one height.
  private off(turn: number, far: number, up: number): V {
    const { at: [x, y] } = GreatWardPlan.ring;
    return [x + Math.cos(turn) * far, y + Math.sin(turn) * far, up];
  }
  private arches(): void {
    const { at: [x, y], wide } = GreatWardPlan.ring, { of } = this, many = 66;
    for (let i = 0; i < many; i++) {
      const turn = i / many * 2 * Math.PI, half = Math.PI / many, [c, s] = [Math.cos(turn), Math.sin(turn)];
      if ([-1, 0, 1].some(k => GreatWardPlan.open([x + Math.cos(turn + k * half) * (wide + 2),
        y + Math.sin(turn + k * half) * (wide + 2)]))) { continue; }
      const ways = [[c, s, 0], [-s, c, 0], [0, 0, 1]] as const satisfies readonly V[];
      const long = half * (wide + 2.4), stone = { stuff: 'wall', ways, round: 0.04, fine: 4 } as const;
      of.piece({ ...stone, at: this.off(turn, wide + 3.1, 4.3), half: [0.9, long + 0.14, 4.3], shade: 0.95 });
      of.piece({ ...stone, at: this.off(turn, wide + 1.3, 5.8), half: [1, long, 2.5], shade: 1.2 });
      of.piece({ ...stone, at: this.off(turn, wide + 1.25, 8.45), half: [1.25, long + 0.02, 0.17], shade: 1.5 });
      of.piece({ ...stone, at: this.off(turn, wide + 1.25, 3.45), half: [1.15, long, 0.13], shade: 1.5 });
      of.turned([x + Math.cos(turn + half) * (wide + 0.8), y + Math.sin(turn + half) * (wide + 0.8), 0],
        [[0.5, 0], [0.5, 0.3], [0.36, 0.4], [0.33, 2.9], [0.52, 3.15], [0.52, 3.35]], 'wall',
          { sides: 10, shade: 1.45 });
      if (i % 2) { of.piece({ stuff: 'pane', ways, round: 0, at: this.off(turn, wide + 0.3, 6),
        half: [0.03, 0.42, 0.9] }); }
    }
  }
  // Dry: leaves and dust lie in it, and seven stone people hold up a bowl that nothing falls from.
  private fountain(): void {
    const { of } = this, { at: [x, y], basin } = GreatWardPlan.ring, pale = { shade: 1.45, sides: 36 } as const;
    of.turned([x, y, 0], [[basin + 0.5, 0], [basin + 0.5, 0.25], [basin, 0.27], [basin, 0.9], [basin - 0.6, 0.95],
      [basin - 0.6, 0.12],
      [0, 0.1]], 'wall', pale);
    of.turned([x, y, 0.1], [[basin - 0.7, 0], [basin - 0.7, 0.05], [0, 0.07]], 'dirt', { sides: 24, shade: 1.5,
      cast: false });
    of.turned([x, y, 0], [[3.2, 0], [3.2, 1.3], [3.4, 1.4], [3.4, 1.6], [1, 1.7], [0.7, 3.9], [4, 4.7], [4.2, 5],
      [3.9, 5], [1, 4.5],
      [0.45, 5.2], [0.4, 6.6], [1.5, 7], [1.5, 7.15], [0, 7]], 'wall', pale);
    for (let i = 0; i < 7; i++) {
      const turn = (i + 0.25) / 7 * 2 * Math.PI;
      of.turned([x + Math.cos(turn) * 2.5, y + Math.sin(turn) * 2.5, 1.6], [[0.42, 0], [0.3, 1], [0.38, 1.6],
        [0.14, 1.95], [0.2, 2.2],
        [0.1, 2.5], [0, 2.52]], 'wall', { sides: 10, shade: 1.6 });
    }
  }
  private law(): void {
    const { steps, landing, storey: up } = GreatWardPlan, { of } = this, wall = { stuff: 'wall', shade: 1.05 } as const;
    const [x, y, w, h] = landing;
    this.box([x - 1, y - 3, w + 2, h + 3], [-0.2, up - 0.1], wall);
    this.box([x - 1, y - 3, w + 2, h + 3], [up - 0.1, up], { stuff: 'paving', shade: 1.2, round: 0 });
    new SolidStair(of, { at: steps, from: 0, rise: up, up: 3, many: 26, look: { stuff: 'paving', shade: 1.2 } }).steps()
      .walls({ thick: 0.45, over: 0.8 });
    for (const s of [x - 1, x + w + 0.5]) { this.box([s, y - 3, 0.5, h + 3], [up, up + 0.95], { ...wall, shade: 1.3 });
    }
    // Over it is the wall of the court, with its gate, and behind that the towers of the old fortress.
    for (const [a, wide] of [[-8, 111], [113, 117]] as const) { this.box([a, -4, wide, 1.5], [0, up + 4.6], { ...wall,
      fine: 12 }); }
    this.box([101, -4.4, 14, 2], [up + 4.6, up + 7], { ...wall, shade: 1.3 });
    for (const [a, size, high] of [[72, 11, 21], [88, 8, 17], [121, 8, 18], [135, 12, 24]] as const) {
      this.box([a, -18, size, size], [0, high], { ...wall, shade: 0.8, fine: 12 });
      of.piece({ at: [a + size / 2, -18 + size / 2, high + 2.6], half: [size / 2 + 0.5, size / 2 + 0.5, 2.6],
        stuff: 'slate', taper: 0.97, fine: 12 });
    }
  }
  private edges(): void {
    const look = { stuff: 'wall', shade: 0.9, fine: 14 } as const;
    for (const at of [[-6, -4, 1.5, 194], [217.4, -4, 1.5, 79], [217.4, 87, 1.5, 103]] as const) { this.box(at, [0, 6],
      look); }
    for (const at of [[24, 184, 77, 1.5], [115, 184, 104, 1.5]] as const) { this.box(at, [0, 3], look); }
  }
}
