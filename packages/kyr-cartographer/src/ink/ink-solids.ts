import type { Solid } from '../plan-solids';
import type { Box, FixtureKind, FloorPlan, Point } from '../plan-types';
import { InkLeft } from './ink-left';
import { InkPath } from './ink-path';
import { InkTones as T } from './ink-tones';
import { InkTops, type Top } from './ink-tops';
import { Pen } from './pen';

// What stands in the rooms, each with its height, seen from above and a little from the south: its side, and its top
// set so far over its foot. The farther back are drawn first.
export class InkSolids {
  // The foot of what is round, by how far across it is.
  private static readonly round: Partial<Record<FixtureKind, number>> = { pillar: 6.4, barrel: 6, brazier: 3,
    statue: 4.6, mushroom: 2, stool: 3.8, urn: 4.6 };
  private static readonly wooden: ReadonlySet<FixtureKind> = new Set(['bench', 'table', 'stool', 'shelf', 'crate',
    'barrel', 'rack', 'chest']);
  static of(plan: FloorPlan, f: Solid): string {
    const z = f.high * InkPath.unit, top = this.top(plan, f, z);
    if (!z) { return top; }
    if (f.kind === 'spike') { return this.shadow(f.foot) + this.spike(f.at); }
    const round = this.round[f.kind];
    return this.shadow(f.foot) + (round ? this.drum(f, round, z) : this.block(f, z)) + top;
  }
  // The middle of its squares.
  private static middle([x, y, w, h]: Box): Point { return [(x + w / 2) * InkPath.unit, (y + h / 2) * InkPath.unit]; }
  private static shadow(foot: Box): string {
    const [x, y] = this.middle(foot), [w, h] = [foot[2] * InkPath.unit, foot[3] * InkPath.unit], { say } = InkPath;
    return `<ellipse cx="${say(x + 2)}" cy="${say(y + h * 0.4)}" rx="${say(w * 0.54)}" ry="${say(Math.min(6, h * 0.42))}" fill="#000" opacity=".28"/>`;
  }
  private static top(plan: FloorPlan, f: Solid, z: number): string {
    const [x, y, w, h] = f.at, room = plan.rooms.find(r => r.id === f.room)!, facing = f.kind === 'web' ? 1 : f.facing;
    const { unit } = InkPath, upright = facing % 2 === 1, turn = [-90, 0, 90, 180][facing]!,
      [cx, cy] = this.middle(f.at);
    const [rx, ry, rw, rh] = room.at, corner: Point = [x + 0.5 > rx + rw / 2 ? 1 : -1, y + 0.5 > ry + rh / 2 ? 1 : -1];
    // Told from the room, so that it is the same thing wherever the room stands.
    const top: Top = { a: (upright ? w : h) * unit, l: (upright ? h : w) * unit, own: (x - rx) * 131 + (y - ry) * 17,
      corner };
    return `<g transform="translate(${InkPath.raw(cx, cy - z)})${turn ? ` rotate(${turn})` : ''}">${
      InkTops.of(f.kind, top) || InkLeft.of(f.kind, top)}</g>`;
  }
  private static side(kind: FixtureKind): string {
    return this.wooden.has(kind) ? T.plank : kind === 'bed' ? '#4B2C2A' : kind === 'brazier' || kind === 'anvil' ? '#3A393B'
      : kind === 'mushroom' ? '#7C6A53' : T.shade;
  }
  // What is round, and the shade down one side of it.
  private static drum(f: Solid, r: number, z: number): string {
    const [x, y] = this.middle(f.at), p = InkPath.raw.bind(InkPath), s = InkPath.say.bind(InkPath);
    const plinth = f.kind === 'pillar' || f.kind === 'statue' ? Pen.rect([x - 7.6, y - 7.2, 15.2, 15.2], T.deep) : '';
    return plinth + Pen.path(`M${p(x - r, y - z)}V${s(y)}A${r} ${s(r * 0.8)} 0 0 0 ${p(x + r, y)}V${s(y - z)}Z`, this.side(f.kind), 'heavy')
      + `<path d="M${p(x + r * 0.2, y - z)}V${s(y + r * 0.78)}Q${p(x + r, y + r * 0.5)} ${p(x + r, y)}V${s(y - z)}Z" fill="#000" opacity=".25"/>`;
  }
  // A spike of the rock's own.
  private static spike(at: Box): string {
    const [x, y] = this.middle(at), p = InkPath.raw.bind(InkPath);
    return Pen.path(`M${p(x - 7, y + 4)}Q${p(x - 2, y - 2)} ${p(x - 1, y - 13)}Q${p(x + 2, y - 3)} ${p(x + 7, y + 4)}Q${p(x, y + 8)} ${p(x - 7, y + 4)}Z`, '#7D756B', 'heavy')
      + `<path d="M${p(x - 1, y - 13)}Q${p(x + 2, y - 3)} ${p(x + 7, y + 4)}Q${p(x + 3, y + 7)} ${p(x, y + 6)}Z" fill="#000" opacity=".28"/>`;
  }
  private static block(f: Solid, z: number): string {
    const [x, y, w, h] = f.foot.map(n => n * InkPath.unit) as [number, number, number, number];
    return Pen.rect([x, y - z, w, h + z], this.side(f.kind));
  }
}
