import type { Box, FloorPlan, Point } from '../plan-types';
import { InkFloor } from './ink-floor';
import { InkPath } from './ink-path';
import type { Tone } from './ink-tones';
import { InkTones as T } from './ink-tones';
import { InkWays } from './ink-ways';
import { Pen } from './pen';

// The model a floor is seen as: its walls standing on the dark, with a thickness and a height, and the floor down
// between them. The same shapes are used for each, drawn with a thicker line for a wall and farther down for its foot.
export class InkGround {
  // How far the floor lies under the tops of the walls, and how thick a wall is, in squares.
  static readonly deep = 0.62;
  static readonly wall = 0.45;
  constructor(private readonly plan: FloorPlan, private readonly tone: Tone, private readonly frame: Box) {}
  defs(): string {
    const { plan } = this, join = plan.made === 'cave' ? 'round' : 'miter', stairs = plan.leaving.filter(l => !l.inside);
    const [crawls, ways] = [true, false].map(low => plan.ways.filter(w => (w.kind === 'crawl') === low)
      .map(w => InkPath.way(plan, w)).join(''));
    return `<path id="rooms" d="${plan.rooms.map(r => InkPath.room(r)).join('')}${stairs.map(l => InkPath.box(InkPath.mouth(l))).join('')}" stroke-linejoin="${join}"/>`
      + `<path id="ways" d="${ways}" fill="none" stroke-linejoin="${join}"/>`
      + `<path id="crawls" d="${crawls}" fill="none" stroke-linejoin="round"/>`
      + this.mask('open', this.mass(0, '#fff'))
      + this.mask('floor', `<g mask="url(#open)">${this.down(InkGround.deep, this.mass(0, '#fff'))}</g>`)
      + this.mask('all', this.mass(InkGround.wall, '#fff')) + this.faded()
      + '<filter id="soft" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="7"/></filter>'
      + `<radialGradient id="glow">${([[0, 0.6], [0.35, 0.34], [0.7, 0.1], [1, 0]] as const).map(([at, much]) =>
        `<stop offset="${at}" stop-color="${T.glow}" stop-opacity="${much}"/>`).join('')}</radialGradient>`;
  }
  // The walls, and the floor in them, with its stairs.
  drawn(): string {
    const { tone, plan } = this, { wall } = InkGround;
    return `<g filter="url(#soft)" opacity=".9">${this.down(0.9, this.mass(0.5, '#000'))}</g>`
      + [0.75, 0.6, 0.45, 0.3, 0.15].map(d => this.down(d, this.mass(wall - 0.03, tone.face))).join('')
      + this.down(0.02, this.mass(wall, tone.edge)) + this.mass(wall - 0.05, tone.top) + this.mass(0.06, tone.edge)
      + `<g mask="url(#open)">${this.sheet(tone.inner)}${Pen.drawn(this.courses(), tone.face, 1.1)}</g>`
      + `<g mask="url(#floor)">${this.sheet(tone.bed)}${InkFloor.of(plan, tone)}${
        plan.leaving.map(l => InkWays.leaving(l, tone)).join('')}</g>`;
  }
  // The light of every flame, on the floor, the things and the tops of the walls of its own room.
  lights(): string {
    const { unit } = InkPath, far = { fire: 5.6, hearth: 5.6, brazier: 3.4, altar: 3 } as Record<string, number>;
    const lit = this.plan.fixtures.filter(f => far[f.kind]);
    return `<g mask="url(#all)">${lit.map(f => {
      const [x, y, w, h] = this.plan.rooms.find(r => r.id === f.room)!.at, r = far[f.kind]! * unit;
      const [left, top] = [(x - 0.5) * unit, (y - 0.5) * unit],
        [cx, cy] = [(f.at[0] + f.at[2] / 2) * unit, (f.at[1] + f.at[3] / 2) * unit];
      return `<svg x="${left}" y="${top}" width="${(w + 1) * unit}" height="${(h + 1) * unit}"><circle cx="${InkPath.say(cx - left)}" cy="${InkPath.say(cy - top)}" r="${r}" fill="url(#glow)"/></svg>`;
    }).join('')}</g>`;
  }
  private sheet(fill: string): string { return this.over(`fill="${fill}"`); }
  private over(more: string): string {
    const [x, y, w, h] = this.frame.map(n => InkPath.say(n));
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${more}/>`;
  }
  private mask(id: string, what: string): string {
    const [x, y, w, h] = this.frame.map(n => InkPath.say(n));
    return `<mask id="${id}" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}">${what}</mask>`;
  }
  private down(squares: number, what: string): string { return `<g transform="translate(0 ${InkPath.say(squares * InkPath.unit)})">${what}</g>`; }
  // Everything that is open, and so much more about it.
  private mass(more: number, colour: string): string {
    const [rooms, ways, crawls] = [0, 0.94, 0.5].map(n => InkPath.say((n + 2 * more) * InkPath.unit));
    return `<g fill="${colour}" stroke="${colour}"><use href="#rooms" stroke-width="${rooms}"/><use href="#ways" stroke-width="${ways}"/><use href="#crawls" stroke-width="${crawls}"/></g>`;
  }
  // The courses of the walls that face whoever looks, where they were built or cut.
  private courses(): string {
    const { plan: { floor, width, made } } = this;
    if (made === 'cave') { return ''; }
    return floor.map((lying, s) => {
      const [x, y] = [s % width, Math.floor(s / width)], joint = InkPath.say(0.31 * InkPath.unit);
      return !lying || floor[s - width] ? ''
        : `M${InkPath.at(x, y + 0.31)}h${InkPath.unit}M${InkPath.at(x + 0.5, y)}v${joint}M${InkPath.at(x + 0.02, y + 0.31)}v${joint}`;
    }).join('');
  }
  // Where a way goes on out of what is known, it goes into the dark.
  private faded(): string {
    const { plan: { ways, width } } = this, ends = ways.filter(w => w.open !== undefined);
    if (!ends.length) { return ''; }
    const { unit } = InkPath, runs = [[0, 0, 1, 0], [0, 0, 0, 1], [1, 0, 0, 0], [0, 1, 0, 0]];
    const shades = runs.map(([a, b, c, d], i) => `<linearGradient id="dark${i}" x1="${a}" y1="${b}" x2="${c}" y2="${d}">`
      + '<stop offset="0" stop-opacity="0"/><stop offset=".75" stop-opacity="1"/></linearGradient>').join('');
    return shades + this.mask('known', this.over('fill="#fff"') + ends.map(({ squares, open }) => {
      // From where its last square begins to a little past its end, and as wide as its walls and their height.
      const s = squares.at(-1)!, [x, y] = [s % width, Math.floor(s / width)], past = open! > 1 ? 0.6 : 0;
      const across: Point = open! % 2 ? [x - 0.46, y - past] : [x - past, y - 0.46], [w, h] = open! % 2
        ? [1.92, 1.6 + (open === 1 ? 0.8 : 0)] : [1.6, 2.75];
      return `<rect x="${InkPath.say(across[0] * unit)}" y="${InkPath.say(across[1] * unit)}" width="${w * unit}" height="${h * unit}" fill="url(#dark${open!})"/>`;
    }).join(''));
  }
}
