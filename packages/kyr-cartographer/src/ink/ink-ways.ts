import type { FloorPlan, PlanDoor, PlanLeaving, Point } from '../plan-types';
import { InkPath } from './ink-path';
import { InkTones as T, type Tone } from './ink-tones';
import { Pen } from './pen';

// The doors in their walls, with their height, and the stairs and holes a floor is left by.
export class InkWays {
  private static readonly high = 13;
  static door(plan: FloorPlan, d: PlanDoor): string {
    const { unit } = InkPath, x = (d.square % plan.width + 0.5 + [0.5, 0, -0.5, 0][d.side]!) * unit;
    const y = (Math.floor(d.square / plan.width) + 0.5 + [0, 0.5, 0, -0.5][d.side]!) * unit;
    return d.side % 2 ? this.across([x, y], d) : this.along([x, y], d);
  }
  private static open(d: PlanDoor): boolean { return d.kind === 'arch' && !d.shut; }
  // One that was hidden is of the wall's own stone, found or not.
  private static leaf(d: PlanDoor): string { return d.shut === 'hidden' ? '#5C5650' : T.wood; }
  private static post(x: number, y: number): string {
    return Pen.rect([x - 2.4, y - this.high - 1, 4.8, this.high + 3], '#625C56') + Pen.rect([x - 2.4, y - this.high - 3, 4.8, 4], '#958D83');
  }
  private static lock([x, y]: Point, d: PlanDoor): string {
    return d.shut === 'locked' ? Pen.circle([x, y - 5], 2, T.iron) : '';
  }
  // In a wall that runs across the page: seen from before.
  private static across([x, y]: Point, d: PlanDoor): string {
    const z = this.high, bars = Pen.many(5, i => `M${InkPath.raw(x - 6 + i * 3, y - z)}V${InkPath.say(y + 1)}`).join('');
    const leaf = this.open(d) ? '' : d.kind === 'gate' ? Pen.drawn(bars, '#A3A3A4', 1.3)
      : Pen.rect([x - 8, y - z, 16, z + 1], this.leaf(d))
        + Pen.path(`M${InkPath.raw(x - 2.7, y - z)}V${InkPath.say(y + 1)}M${InkPath.raw(x + 2.7, y - z)}V${InkPath.say(y + 1)}`);
    return leaf + this.post(x - 9.6, y + 1) + this.post(x + 9.6, y + 1)
      + (this.open(d) ? '' : Pen.rect([x - 9.6, y - z - 3, 19.2, 3.4], '#958D83')) + this.lock([x, y], d)
      + (d.shut === 'barred' ? Pen.drawn(`M${InkPath.raw(x - 10, y - 6)}h20`, '#A98459', 2.6) : '');
  }
  // In a wall that runs down it: its edge.
  private static along([x, y]: Point, d: PlanDoor): string {
    const z = this.high;
    const leaf = this.open(d) ? '' : d.kind === 'gate'
      ? Pen.drawn(`M${InkPath.raw(x, y - 5 - z)}V${InkPath.say(y + 8)}`, '#A3A3A4', 2.4, ' stroke-dasharray="1.6 1.6"')
      : Pen.rect([x - 2, y - 6 - z, 4, 18], this.leaf(d)) + Pen.rect([x - 2, y + 12 - z, 4, z - 3], T.plank);
    return this.post(x, y - 8.6) + leaf + this.post(x, y + 10) + this.lock([x, y - 1], d)
      + (d.shut === 'barred' ? Pen.drawn(`M${InkPath.raw(x, y - 14)}v16`, '#A98459', 2.6) : '');
  }
  // A flight of steps going up into the light or down out of it, or a floor that runs on into the dark.
  static leaving(l: PlanLeaving, tone: Tone): string {
    const [x, y, w, h] = l.at;
    if (l.inside) { return this.hole([x, y]); }
    const steps = (l.side % 2 ? h : w) * 3, z = 1 / 3;
    return Pen.many(steps, i => {
      const on = i * z, far = (i + 1) / steps,
        box = InkPath.box(([[x + on, y, z, h], [x, y + on, w, z], [x + w - on - z, y, z, h],
        [x, y + h - on - z, w, z]] as const)[l.side]);
      const line = l.goes === 'out' ? '' : ` stroke="${tone.join}" stroke-width=".9"`;
      const shade = l.goes === 'up' ? 0.26 * far : l.goes === 'down' ? 0.05 + 0.88 * far : 0.9 * far;
      return `<path d="${box}" fill="${tone.flags[l.goes === 'out' ? 2 : 3]}"${line}/>`
        + `<path d="${box}" fill="${l.goes === 'up' ? T.lantern : '#000'}" opacity="${Math.round(shade * 100) / 100}"/>`;
    }).join('');
  }
  // A hole in the floor, with a ladder in it.
  private static hole([x, y]: Point): string {
    const { unit } = InkPath, [u, v] = [x * unit, y * unit], rungs = [6, 11.6].map(d => `M${InkPath.raw(u + 6.6, v + d)}h6.8`);
    return Pen.rect([u + 1.6, v + 1.6, 17, 17], T.hole)
      + Pen.drawn([6.6, 13.4].map(d => `M${InkPath.raw(u + d, v + 1)}v16`).join('') + rungs.join(''), T.wood, 1.6);
  }
}
