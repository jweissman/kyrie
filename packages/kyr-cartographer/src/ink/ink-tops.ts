import type { FixtureKind, Point } from '../plan-types';
import { InkPath } from './ink-path';
import { InkTones as T } from './ink-tones';
import { Pen } from './pen';

// A thing from above, about its middle, its back to the top: how far across and how far along it is, in units; a number
// of its own, for what is uneven in it; and which corner of its room it is in.
export interface Top { a: number; l: number; own: number; corner: Point }

// What stands in a room, as it is seen from above: its top alone, for InkSolids to set at its height.
export class InkTops {
  private static readonly say = InkPath.say.bind(InkPath);
  private static odd(own: number, which: number): number { return InkPath.uneven(own, which, 3); }
  static of(kind: FixtureKind, t: Top): string {
    switch (kind) {
      case 'pillar': return Pen.circle([0, 0], 6.4, T.pale) + Pen.circle([-1, -1], 3.6, 'none', 'thin');
      case 'statue': return Pen.circle([0, 0], 3.2, T.pale);
      case 'tomb': return this.tomb(t);
      case 'bier': return this.bier(t);
      case 'altar': return this.altar(t);
      case 'throne': return this.throne(t);
      case 'brazier': return Pen.circle([0, 0], 5.6, T.iron) + Pen.circle([0, 0], 3.6, T.flame, 'thin');
      case 'hearth': return this.hearth(t);
      case 'fire': return this.fire();
      case 'anvil': return Pen.path('M-8 -3H5L8.5 0L5 3H-8Z', T.iron, 'heavy');
      case 'urn': return Pen.circle([0, 0], 4.6, T.stone) + Pen.circle([0, 0], 2.1, T.deep, 'thin');
      default: return this.wooden(kind, t);
    }
  }
  private static wooden(kind: FixtureKind, t: Top): string {
    const { a, l, own } = t, x = -a / 2, y = -l / 2;
    switch (kind) {
      case 'bench': return Pen.rect([x + 2, -3.4, a - 4, 6.8], T.wood, 'heavy', 1)
        + Pen.path(`M${this.say(x + 3)} 0H${this.say(-x - 3)}`);
      case 'table': return this.table(t);
      case 'stool': return Pen.circle([0, 0], 3.8, T.wood);
      case 'bed': return Pen.rect([x + 3.5, y + 2, a - 7, l - 4], T.cloth, 'heavy', 1.5)
        + Pen.rect([x + 5.5, y + 3.8, a - 11, 5.5], T.linen, 'thin', 1.5)
        + Pen.path(`M${this.say(x + 3.5)} ${this.say(y + 13)}H${this.say(-x - 3.5)}`);
      case 'shelf': return Pen.rect([x + 2, y + 2, a - 4, 8], T.wood) + Pen.path(Pen.many(Math.floor((a - 7) / 2.7), i =>
        `M${this.say(x + 4.2 + i * 2.7)} ${this.say(y + 3.6)}v${this.say(3 + this.odd(own, i) * 2.6)}`).join(''));
      case 'crate': return Pen.rect([-6.5, -6.5, 13, 13], T.wood) + Pen.path('M-5 -5l10 10m0 -10l-10 10');
      case 'barrel': return Pen.circle([0, 0], 6, T.wood) + Pen.circle([0, 0], 3.9, 'none', 'thin')
        + Pen.path('M-5.4 -1.5H5.4M-5.4 1.5H5.4');
      case 'rack': return Pen.rect([x + 2, y + 2, a - 4, 4.5], T.wood) + Pen.drawn(Pen.many(Math.floor((a - 4) / 6), i =>
        `M${this.say(x + 5 + i * 6)} ${this.say(y + 4)}v${this.say(9 + this.odd(own, i) * 4)}`).join(''), T.stone, 0.9);
      // Wood, bound with iron.
      case 'chest': return Pen.rect([-8, -5.5, 16, 11], T.wood, 'heavy', 1.5)
        + Pen.drawn('M-8 -1H8M-5 -5.5V5.5M5 -5.5V5.5', T.iron, 1.5) + Pen.rect([-1.7, -2.6, 3.4, 4], T.stone, 'thin', 0.5);
      default: return '';
    }
  }
  private static tomb({ a, l }: Top): string {
    const x = -a / 2, y = -l / 2, figure = l > InkPath.unit ? Pen.circle([0, y + 9.6], 2.4, T.pale, 'thin')
      + Pen.path(`M-3 ${this.say(y + 13.5)}L3 ${this.say(y + 13.5)}L1.8 ${this.say(-y - 7)}L-1.8 ${this.say(-y - 7)}Z`, T.pale) : '';
    return Pen.rect([x + 3, y + 2.5, a - 6, l - 5], T.stone, 'heavy', 1)
      + Pen.rect([x + 5.2, y + 5, a - 10.4, l - 10], 'none', 'thin', 1) + figure;
  }
  private static bier({ a, l }: Top): string {
    const x = -a / 2, y = -l / 2;
    return Pen.rect([x + 2, y + 2, a - 4, l - 4], T.deep, 'thin', 1)
      + Pen.rect([x + 4, y + 4, a - 8, l - 8], T.stone, 'heavy', 1)
      + Pen.rect([x + 7, y + 7, a - 14, l - 14], 'none', 'thin');
  }
  private static altar({ a, l }: Top): string {
    const x = -a / 2, y = -l / 2;
    return Pen.rect([x + 2, y + 3, a - 4, l - 6], T.pale, 'heavy', 1)
      + Pen.rect([-a * 0.2, y + 3, a * 0.4, l - 6], T.cloth, 'thin')
      + Pen.circle([x + 6, 0], 1.7, T.flame, 'thin') + Pen.circle([-x - 6, 0], 1.7, T.flame, 'thin');
  }
  private static table({ a, l }: Top): string {
    const x = -a / 2, y = -l / 2, plank = [x + a / 3, -x - a / 3].map(p => `M${this.say(p)} ${this.say(y + 3)}V${this.say(-y - 3)}`).join('');
    const on = l > 2.5 * InkPath.unit ? Pen.circle([1, -l * 0.22], 2, T.stone, 'thin') + Pen.circle([-2, l * 0.18], 2.4, T.stone, 'thin') : '';
    return Pen.rect([x + 3, y + 2, a - 6, l - 4], T.wood, 'heavy', 1) + Pen.path(plank) + on;
  }
  private static throne({ l }: Top): string {
    const y = -l / 2;
    return Pen.rect([-7, y + 2, 14, 11.5], T.stone, 'heavy', 1) + Pen.rect([-4.4, y + 5, 8.8, 7], T.cloth, 'thin', 1);
  }
  private static hearth({ a, l }: Top): string {
    const x = -a / 2, y = -l / 2, p = InkPath.raw.bind(InkPath);
    const jamb = [[x + 2, y + 2], [x + 2, y + 13], [x + 7, y + 13], [x + 7, y + 6]] as const;
    const line = [...jamb, ...[...jamb].reverse().map(([u, v]) => [-u, v] as const)].map(([u, v]) => p(u, v)).join('L');
    return Pen.path(`M${line}Z`, T.stone, 'heavy')
      + Pen.path(`M${p(-7, y + 12)}Q${p(-5, y + 5)} ${p(0, y + 6)}Q${p(5, y + 5)} ${p(7, y + 12)}Q${p(0, y + 15)} ${p(-7, y + 12)}Z`, T.flame, 'none');
  }
  private static fire(): string {
    return Pen.many(8, i => Pen.circle([Math.cos(i * 0.785) * 5.8, Math.sin(i * 0.785) * 5.8], 2.2, T.stone, 'thin')).join('')
      + Pen.path('M0 -5.5Q5 -1 3 3Q0 6 -3 3Q-5 -1 0 -5.5Z', T.flame, 'none');
  }
}
