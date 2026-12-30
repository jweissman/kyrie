import type { FloorPlan } from '../plan-types';
import { InkPath } from './ink-path';
import { InkTones as T, type Tone } from './ink-tones';
import { Pen } from './pen';

// The floor itself, cut into its squares: flags where it was laid, whole and worn and cracked, and where one is gone
// the ground under it; and where nobody laid any, the rock as it is, higher here and lower there, with a small cross at
// each corner of the squares it would have. Then the water on it.
export class InkFloor {
  private readonly paths = new Map<string, string>();
  private readonly water = new Set<number>();
  private readonly high = new Set<number>();
  private readonly cave: boolean;
  private constructor(private readonly plan: FloorPlan, private readonly tone: Tone) {
    this.cave = plan.made === 'cave';
    for (const [s, lying] of plan.floor.entries()) {
      if (!lying) { continue; }
      const at = [s % plan.width, Math.floor(s / plan.width)] as const;
      if (lying === 'water') { this.water.add(s); this.under(at); continue; }
      if (this.cave) { this.rock(s, at); } else { this.flag(at, lying); }
    }
  }
  static of(plan: FloorPlan, tone: Tone): string { return new InkFloor(plan, tone).drawn(); }
  private add(name: string, d: string): void { this.paths.set(name, (this.paths.get(name) ?? '') + d); }
  private uneven(at: readonly [number, number], which: number): number {
    return InkPath.uneven(at[0] - this.plan.from[0], at[1] - this.plan.from[1], which);
  }
  // What is seen through the water, and beside it.
  private under(at: readonly [number, number]): void {
    if (this.cave) { this.boulder(at); } else { this.flag(at, 'whole'); }
    const [x, y] = at;
    this.add('ripple', `M${InkPath.at(x + 0.15 + this.uneven(at, 3) * 0.2, y + 0.35)}q4 -2.4 8 0`);
    if (this.uneven(at, 4) < 0.5) { this.add('ripple', `M${InkPath.at(x + 0.35, y + 0.75)}q3 -2 6 0`); }
  }
  private flag(at: readonly [number, number], lying: string): void {
    const [x, y] = at;
    if (lying === 'missing') {
      for (let k = 0; k < 4; k++) {
        const to = [x + 0.15 + this.uneven(at, 30 + k) * 0.7, y + 0.15 + this.uneven(at, 40 + k) * 0.7] as const;
        this.add('stones', InkPath.curve(InkPath.ragged(to, 0.05 + this.uneven(at, 50 + k) * 0.08, 5, k)));
      }
      return;
    }
    const near = 0.035, off = Pen.many(8, k => (this.uneven(at, 10 + k) - 0.5) * 0.06);
    this.add(`flag${lying === 'worn' ? 3 : Math.floor(this.uneven(at, 1) * 5)}`, InkPath.line([
      [x + near + off[0]!, y + near + off[1]!], [x + 1 - near + off[2]!, y + near + off[3]!],
      [x + 1 - near + off[4]!, y + 1 - near + off[5]!], [x + near + off[6]!, y + 1 - near + off[7]!]]));
    this.add('lit', `M${InkPath.at(x + 0.06, y + 0.94)}V${InkPath.say((y + 0.06) * InkPath.unit)}H${InkPath.say((x + 0.94) * InkPath.unit)}`);
    if (lying === 'cracked') { this.add('crack', this.crack(at)); }
  }
  private crack(at: readonly [number, number]): string {
    const over = this.uneven(at, 20) < 0.5, [a, b] = [21, 22].map(n => 0.15 + this.uneven(at, n) * 0.7) as [number,
      number];
    const mid = [0.35 + this.uneven(at, 23) * 0.3, 0.35 + this.uneven(at, 24) * 0.3] as const;
    const line = [[0.06, a], mid, [0.94, b], mid, [0.5 + (b - 0.5) * 0.5, 0.92]] as const;
    return InkPath.line(line.map(([u, v]) => over ? [at[0] + u, at[1] + v] : [at[0] + v, at[1] + u]), false);
  }
  // Rock nobody has levelled: some of it lies a step higher, in patches, and grit is on all of it.
  private rock(square: number, at: readonly [number, number]): void {
    const [x, y] = at, [i, j] = [x - this.plan.from[0], y - this.plan.from[1]];
    this.boulder(at);
    if (InkPath.hand.field(i, j, { across: 2.6, which: 81 }) > 0.6) { this.high.add(square); }
    this.add('grid', `M${InkPath.at(x - 0.12, y)}h4.8M${InkPath.at(x, y - 0.12)}v4.8`);
    for (let k = 0; k < 2; k++) {
      if (this.uneven(at, 70 + k) > 0.6) { continue; }
      const to = [x + this.uneven(at, 72 + k), y + this.uneven(at, 74 + k)] as const;
      this.add('stones', InkPath.line(InkPath.ragged(to, 0.03 + this.uneven(at, 76 + k) * 0.05, 5, k)));
    }
  }
  private boulder(at: readonly [number, number]): void {
    this.add(`flag${Math.floor(this.uneven(at, 1) * 3)}`,
      InkPath.curve(InkPath.ragged([at[0] + 0.5, at[1] + 0.5], 0.62, 7, at[0] % 9 + at[1] % 7)));
  }
  private path(name: string, how: string): string {
    const d = this.paths.get(name);
    return d ? `<path d="${d}" ${how}/>` : '';
  }
  private drawn(): string {
    const { tone, plan: { width } } = this, line = 'fill="none" stroke=';
    return tone.flags.map((colour, i) => this.path(`flag${i}`, `fill="${colour}"`)).join('') + this.ledges()
      + this.path('lit', `${line}"${T.lantern}" stroke-width=".8" opacity=".14"`)
      + this.path('crack', `${line}"${tone.join}" stroke-width="1.1"`)
      + this.path('stones', `fill="${this.cave ? '#77695C' : '#827970'}"`)
      + this.path('grid', `${line}"${T.linen}" stroke-width=".8" opacity=".22"`)
      + (this.water.size ? this.pool(InkPath.patch(this.water, width)) : '')
      + this.path('ripple', `${line}"${T.ripple}" stroke-width=".9" opacity=".5"`);
  }
  // Water, its edge as soft as the rock's: wet ground about it, the shallows, and the deep.
  private pool(d: string): string {
    return `<path d="${d}" fill="none" stroke="#000" stroke-width="7" stroke-linejoin="round" opacity=".22"/>`
      + `<path d="${d}" fill="${T.water}" stroke="#3B6C78" stroke-width="2.2" stroke-linejoin="round" opacity=".93"/>`;
  }
  // The patches that lie higher, each with the face of its step on the side nearest whoever looks.
  private ledges(): string {
    if (!this.high.size) { return ''; }
    const d = InkPath.patch(this.high, this.plan.width);
    return `<path d="${d}" fill="${this.tone.join}" transform="translate(0 4.5)" opacity=".85"/>`
      + `<path d="${d}" fill="${this.tone.flags[3]}" stroke="#7B6F62" stroke-width=".9" stroke-opacity=".7"/>`;
  }
}
