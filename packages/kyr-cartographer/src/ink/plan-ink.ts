import type { Box, FloorPlan, Point } from '../plan-types';
import { InkGround } from './ink-ground';
import { InkNames, type InkName } from './ink-names';
import { InkPath } from './ink-path';
import { InkSolids } from './ink-solids';
import { InkTones } from './ink-tones';
import { InkWays } from './ink-ways';

// What is asked of a drawing beside its plan: what the places are called, the room the company is in, how tall the
// names are in the drawing's units (a square is 20), whether to name no more than the company's room and what its ways
// lead to, and how much of the paper a name may be written on, where that is more than the drawing takes.
export interface InkAsked { names?: Readonly<Record<string, string>>; here?: string; size?: number; near?: boolean;
  within?: Box }
// What is laid over a drawing, and changes while it does not: the edge of each room, the end of each way that goes on
// to a place not drawn, each stair, the company's light, and the names.
export interface InkMarks {
  rooms: { id: string; d: string; middle: Point }[];
  ends: { id: string; way: string; at: Point }[];
  stairs: { id: string; d: string; at: Point }[];
  lantern?: { at: Point; far: number };
  names: InkName[];
}

// A plan drawn, cut away: what stays, as an SVG by itself, and what is laid over it, as plain values.
export class PlanInk {
  // What of the paper is drawn on: the left, the top, how far across and down, in the drawing's units.
  static frame(plan: FloorPlan): Box {
    let [left, top, right, bottom] = [plan.width, plan.height, 0, 0];
    const open = plan.floor.flatMap((lying, s): Box[] => lying ? [this.square(plan, s)] : []);
    for (const [x, y, w, h] of [...open, ...plan.leaving.map(l => l.at)]) {
      [left, top] = [Math.min(left, x), Math.min(top, y)];
      [right, bottom] = [Math.max(right, x + w), Math.max(bottom, y + h)];
    }
    const { unit } = InkPath, [side, head, foot] = [1.6, 1.8, 2.6];
    return [(left - side) * unit, (top - head) * unit, (right - left + 2 * side) * unit,
      (bottom - top + head + foot) * unit];
  }
  private static square({ width }: FloorPlan, s: number): Box { return [s % width, Math.floor(s / width), 1, 1]; }
  private static middle([x, y, w, h]: Box): Point { return [(x + w / 2) * InkPath.unit, (y + h / 2) * InkPath.unit]; }
  static still(plan: FloorPlan): string { return this.svg(this.frame(plan), this.body(plan)); }
  static marks(plan: FloorPlan, asked: InkAsked): InkMarks {
    const here = plan.rooms.find(r => r.id === asked.here), { unit } = InkPath, beside = this.beside(plan, asked);
    const names = Object.fromEntries(Object.entries(asked.names ?? {}).filter(([id]) => !asked.near || beside.has(id)));
    return {
      rooms: plan.rooms.map(r => ({ id: r.id, d: InkPath.room(r), middle: this.middle(r.at) })),
      ends: plan.ways.filter(w => w.open !== undefined).map(w => ({ id: InkNames.told(plan, w), way: w.id,
        at: this.middle(this.square(plan, w.squares.at(-1)!)) })),
      stairs: plan.leaving.map(l => ({ id: l.id, d: InkPath.box(l.at), at: this.middle(l.at) })),
      ...here && { lantern: { at: this.middle(here.at), far: (Math.max(here.at[2], here.at[3]) * 0.75 + 1) * unit } },
      names: InkNames.of(plan, names, asked.within ?? this.frame(plan), asked.size ?? 11.5) };
  }
  // The whole of it as one picture.
  static whole(plan: FloorPlan, asked: InkAsked = {}): string {
    const { rooms, lantern, names } = this.marks(plan, asked), here = rooms.find(r => r.id === asked.here);
    const light = lantern && here ? `<radialGradient id="lantern"><stop offset="0" stop-color="${InkTones.lantern}" stop-opacity=".5"/>`
      + `<stop offset="1" stop-color="${InkTones.lantern}" stop-opacity="0"/></radialGradient>`
      + `<path d="${here.d}" fill="url(#lantern)" stroke="${InkTones.lantern}" stroke-width="1.6"/>` : '';
    return this.svg(this.frame(plan), this.body(plan) + light + names.map(n => `<text text-anchor="middle" font-size="${InkPath.say(n.size)}" fill="#F0E8DA" stroke="#0A0B0E" stroke-width="${InkPath.say(n.size * 0.3)}" stroke-linejoin="round" paint-order="stroke" font-family="'Source Sans 3',sans-serif"${n.id === asked.here ? ' font-weight="600"' : ''}>${
      n.lines.map((line, i) => `<tspan x="${InkPath.say(n.at[0])}" y="${InkPath.say(n.at[1] + i * n.size * 1.05)}">${this.plain(line)}</tspan>`).join('')}</text>`).join(''));
  }
  private static plain(text: string): string { return text.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  private static beside(plan: FloorPlan, { here }: InkAsked): Set<string> {
    return new Set(plan.ways.flatMap(w => w.a === here || w.b === here ? [w.a, w.b] : []).concat(here ?? []));
  }
  private static body(plan: FloorPlan): string {
    const ground = new InkGround(plan, InkTones.made[plan.made], this.frame(plan));
    const things = [...plan.fixtures].sort(({ at: a }, { at: b }) => a[1] + a[3] - b[1] - b[3]).map(f => InkSolids.of(plan, f)).join('');
    return `<defs>${ground.defs()}</defs><g${plan.ways.some(w => w.open !== undefined) ? ' mask="url(#known)"' : ''}>${
      ground.drawn()}${things}${plan.doors.map(d => InkWays.door(plan, d)).join('')}${ground.lights()}</g>`;
  }
  private static svg(frame: Box, body: string): string {
    const [x, y, w, h] = frame.map(n => InkPath.say(n));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;
  }
}
