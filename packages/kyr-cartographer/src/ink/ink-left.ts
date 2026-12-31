import type { FixtureKind, Point } from '../plan-types';
import { InkPath } from './ink-path';
import { InkTones as T } from './ink-tones';
import type { Top } from './ink-tops';
import { Pen } from './pen';

// What time and water have left in a room: flat on its floor, or in its corners.
export class InkLeft {
  private static readonly say = InkPath.say.bind(InkPath);
  static of(kind: FixtureKind, t: Top): string {
    switch (kind) {
      case 'rubble': return this.rubble(t.own);
      case 'web': return this.web(t);
      case 'bones': return this.bones(t.own);
      case 'mushroom': return [[-4, -2, 3.4], [3, 1, 4.2], [-1, 5.6, 2.4]].map(([x, y, r]) =>
        Pen.circle([x!, y!], r!, T.cap) + Pen.circle([x! - 0.6, y! - 0.6], r! * 0.35, 'none', 'thin')).join('');
      case 'roots': return Pen.drawn('M-6 -8C-8 -2 0 -2 -3 4C-4 6 -7 6 -7.5 8M-1 -8C3 -4 -2 0 4 3C6 5 5 7 7.5 8'
        + 'M4 -8C5 -5 8 -4 7.5 0', T.wood, 1.2, ' stroke-linecap="round"');
      default: return '';
    }
  }
  private static odd(own: number, i: number, which: number): number { return InkPath.uneven(own, i, which); }
  private static rubble(own: number): string {
    return Pen.many(5, i => {
      const at = [(this.odd(own, i, 1) - 0.5) * 0.46, (this.odd(own, i, 2) - 0.5) * 0.46] as const;
      return Pen.path(InkPath.line(InkPath.ragged(at, 0.06 + this.odd(own, i, 3) * 0.08, 5, own % 50 + i * 9)),
        T.stone);
    }).join('');
  }
  private static web({ corner }: Top): string {
    const at = this.from.bind(this, corner);
    return Pen.drawn([4, 8, 12, 16].map(q => `M${at(q, 0)}Q${at(q * 0.45, q * 0.45)} ${at(0, q)}`).join('')
      + `M${at(0, 0)}L${at(18, 3)}M${at(0, 0)}L${at(12, 12)}M${at(0, 0)}L${at(3, 18)}`, T.linen, 0.6, ' opacity=".45"');
  }
  // So far along each wall from a corner.
  private static from([i, j]: Point, p: number, q: number): string { return InkPath.raw(i * (10 - p), j * (10 - q)); }
  private static bones(own: number): string {
    return Pen.drawn(Pen.many(3, i => {
      const x = (this.odd(own, i, 4) - 0.5) * 8, y = (this.odd(own, i, 5) - 0.5) * 8,
        turn = this.odd(own, i, 6) * 3.1;
      const [u, v] = [Math.cos(turn) * 4, Math.sin(turn) * 4];
      return `M${this.say(x - u)} ${this.say(y - v)}L${this.say(x + u)} ${this.say(y + v)}`;
    }).join(''), T.linen, 1.5, ' stroke-linecap="round"');
  }
}
