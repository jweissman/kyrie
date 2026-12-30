import type { Box, FixtureKind, FloorPlan, PlanFixture, Point } from '../plan-types';
import { InkLeft } from './ink-left';
import { InkPath } from './ink-path';
import { InkTones as T } from './ink-tones';
import { InkTops, type Top } from './ink-tops';
import { Pen } from './pen';

// How much of its squares a thing leaves clear, as it is seen from its back: on its left, behind it, on its right and
// before it.
type Foot = readonly [left: number, back: number, right: number, front: number];

// What stands in the rooms, each with its height, seen from above and a little from the south: its side, and its top
// set so far over its foot. The farther back are drawn first.
export class InkSolids {
  private static readonly high: Partial<Record<FixtureKind, number>> = { pillar: 15, tomb: 7, bier: 4, altar: 9,
    statue: 16, brazier: 8, bench: 3, table: 6, stool: 4, bed: 3.5, shelf: 14, crate: 8, barrel: 9, urn: 6, fire: 1,
    throne: 10, rack: 11, anvil: 6, hearth: 12, chest: 7, spike: 11, mushroom: 3 };
  // The foot of what is round, by how far across it is.
  private static readonly round: Partial<Record<FixtureKind, number>> = { pillar: 6.4, barrel: 6, brazier: 3,
    statue: 4.6, mushroom: 2, stool: 3.8, urn: 4.6 };
  private static readonly feet: Partial<Record<FixtureKind,
    Foot>> = { tomb: [3, 2.5, 3, 2.5], bier: [1.5, 1.5, 1.5, 1.5],
    altar: [1.5, 3, 1.5, 3], bench: [1.5, 6.6, 1.5, 6.6], table: [3, 2, 3, 2], bed: [3.5, 2, 3.5, 2],
    shelf: [1, 1, 1, 11], crate: [3.5, 3.5, 3.5, 3.5], rack: [1, 1, 1, 14], anvil: [2, 7, 2, 7], hearth: [1, 0, 1, 7],
    chest: [2, 4.5, 2, 4.5], fire: [4, 4, 4, 4] };
  private static readonly wooden: ReadonlySet<FixtureKind> = new Set(['bench', 'table', 'stool', 'shelf', 'crate',
    'barrel', 'rack', 'chest']);
  static of(plan: FloorPlan, f: PlanFixture): string {
    const z = this.high[f.kind] ?? 0, top = this.top(plan, f, z);
    if (!z) { return top; }
    if (f.kind === 'spike') { return this.shadow(f.at) + this.spike(f.at); }
    const round = this.round[f.kind];
    return this.shadow(f.at) + (round ? this.drum(f, round, z) : this.block(f, z)) + top;
  }
  // The middle of its squares.
  private static middle([x, y, w, h]: Box): Point { return [(x + w / 2) * InkPath.unit, (y + h / 2) * InkPath.unit]; }
  private static shadow(at: Box): string {
    const [x, y] = this.middle(at), [w, h] = [at[2] * InkPath.unit, at[3] * InkPath.unit];
    return `<ellipse cx="${InkPath.say(x + 2)}" cy="${InkPath.say(y + h * 0.36)}" rx="${InkPath.say(w * 0.46)}" ry="${InkPath.say(Math.min(6, h * 0.3))}" fill="#000" opacity=".28"/>`;
  }
  private static top(plan: FloorPlan, f: PlanFixture, z: number): string {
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
  private static drum(f: PlanFixture, r: number, z: number): string {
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
  private static block(f: PlanFixture, z: number): string {
    const [x, y, w, h] = f.at, { unit } = InkPath, across = (f.facing % 2 ? w : h) * unit;
    const [left, back, right, front] = this.feet[f.kind] ?? [across / 2 - 7, 1.5, across / 2 - 7, 6.5];
    const [l, t, r, b] = [[back, left, front, right], [left, back, right, front], [front, left, back, right],
      [right, front, left, back]][f.facing] as [number, number, number, number];
    const top = y * unit + t - z;
    return Pen.rect([x * unit + l, top, w * unit - l - r, (y + h) * unit - b - top], this.side(f.kind));
  }
}
