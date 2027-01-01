import { ArenaDraft } from '../arenas/arena-draft';
import { Houses } from './houses';
import type { Point } from 'kyr-cartographer';
import type { WardSite } from './ward-site';

// The great gatehouse of a castle (OR-14315), out of doors: two towers, and between them over the road a bridge; from
// both of them the castle's wall is walked on, and under that is a terrace on either hand, which looks down on a
// forecourt with a star in its floor.
export class GreatGatehouse {
  static readonly principle = 'two towers and a bridge over the road, and the wall walked from both';
  private static readonly middle: Point = [32, 31];
  static suits({ edges: [, , , north], cell }: WardSite): number {
    return north!.great && north!.through.length && cell.levels.length > 2 ? 3 : 0;
  }
  static lay(site: WardSite): void {
    this.court(site); this.terraces(site); this.wall(site); this.towers(site); this.about(site);
  }
  private static court(site: WardSite): void {
    const { middle } = this, [x, w] = site.over(1, 0) ?? [28, 8];
    site.level(0, [[28, 0, 8, 18], [15, 18, 34, 28], [17, 46, 32, 18], [x, 40, w, 24], [x, 40, 20, 6]]);
    const west = site.over(2, 0);
    if (west) { site.level(0, [[0, west[0], 15, west[1]]]).mark(0, [0, west[0], 22, west[1]], { lies: 'slabs' }); }
    site.mark(0, [29, 0, 6, 46], { lies: 'slabs' }).mark(0, [x + 1, 41, 34 - x, 4], { lies: 'slabs' });
    site.line(0, ArenaDraft.round(middle, [11.6, 11.6], 64), { lies: 'inlay', tone: 2, through: 0.72 });
    for (const at of ArenaDraft.points(middle, 9.6)) { site.line(0, at, { lies: 'inlay', tone: 1, through: 0.55 }); }
    // The garden that it looks out on to the south, with nothing in it that is tall.
    for (const at of [[19, 48, 12, 6], [35, 48, 12, 6], [19, 56, 12, 6], [35, 56, 12, 6]] as const) {
      site.mark(0, at, { lies: 'grass' }).thing('flowers', 0, [at[0] + 5, at[1] + 2, 2, 2]);
    }
    site.thing('fountain', 0, [31, 54, 2, 2]);
    for (const x of [27, 35]) { site.thing('bench', 0, [x, 53, 2, 1]); }
  }
  // A storey up, before the wall.
  private static terraces(site: WardSite): void {
    site.level(1, [[site.over(2, 1) ? 0 : 4, 12, 24, 6], [36, 12, 18, 6], [4, 9, 13, 3], [47, 9, 11, 3], [54, 12, 4, 6],
      [17, 18, 5, 5], [42, 18, 5, 5], [24, 12, 4, 6]]);
    site.arm(1, 0, [49, 12, 5, 16]);
    site.stair('west_steps', 1, [17, 18, 5, 5], 1).stair('east_steps', 1, [42, 18, 5, 5], 1);
    for (const x of [3, 20, 43]) { site.thing('brazier', 1, [x, 17]); }
  }
  private static wall(site: WardSite): void {
    site.level(2, [[4, 5, 54, 4], [17, 9, 9, 3], [38, 9, 9, 3], [11, 9, 3, 5], [50, 9, 3, 5]]);
    site.arm(2, 0, [58, 5, 3, 4]);
    site.arch(2, [28, 5, 8, 4], 0);
    site.stair('west_wall_stair', 2, [11, 9, 3, 5], 1).stair('east_wall_stair', 2, [50, 9, 3, 5], 1);
    for (const x of [18, 24, 39, 45]) { site.thing('brazier', 2, [x, 10]); }
  }
  private static towers(site: WardSite): void {
    for (const [x, w] of [[4, 13], [47, 17]] as const) { site.mass([x, 0, w, 5], [0, 2.6]); }
    for (const x of [26, 36]) { site.mass([x, 0, 2, 5], [0, 2.6]).mass([x, 9, 2, 3], [0, 2.3]); }
    site.mass([61, 5, 3, 7], [0, 3.3], { roof: 'hip', cover: 'slate' });
    // The wall goes on over the gate.
    site.mass([28, 0, 8, 4], [1.5, 2.6]);
    for (const x of [17, 38]) { site.mass([x, 0, 9, 5], [0, 4.4], { roof: 'spire', cover: 'slate' }); }
    site.mass([0, 0, 4, 12], [0, 3.3], { roof: 'spire', cover: 'slate' });
  }
  private static about(site: WardSite): void {
    const [y, h] = site.over(2, 0) ?? [28, 0];
    // Flat where a walk is behind them, and roofed where there are only houses.
    for (const [at, front] of [[[0, 18, 15, y - 18], 1], [[0, y + h, 15, 40 - y - h], 3], [[49, 32, 15, 14], 2],
      [[54, 18, 10, 9], 1]] as const) { Houses.row(site, at, { to: 1, front, flat: true }); }
    for (const [at, front] of [[[0, 40, 9, 24], 0], [[49, 46, 15, 18], 2]] as const) {
      Houses.row(site, at, { to: 1, front });
    }
  }
}
