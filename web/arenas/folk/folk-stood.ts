import type { Point } from 'kyr-cartographer';
import { ArenaFigure } from '../arena-figure';
import type { Body, Stood } from '../arena-painter';
import { ArenaRatFigure } from '../arena-rat-figure';
import type { Trailed } from './folk-beside';
import type { Someone } from './folk-life';
import { FolkLooks } from './folk-looks';
import type { Sort, Spot } from './folk-types';
import { Works, type Work } from './works';

type Seen = Pick<Stood, 'id' | 'at' | 'tall' | 'wide' | 'draw'> & { body: Body };

// Whoever goes about a town, by the plain values that a painter draws them by (Stood), so far between two ticks.
export class FolkStood {
  // How high each stands and how far they reach to either side, in squares, with what they hold.
  private static readonly sizes: Readonly<Partial<Record<Sort, readonly [tall: number, wide: number]>>> = {
    child: [1.05, 0.42], guard: [1.95, 0.62], dog: [0.62, 0.62], cat: [0.42, 0.4], horse: [1.55, 1.15] };
  private static readonly person = [1.5, 0.62] as const;
  // How far back of where they stood they come to sit, which is where the step is.
  private static readonly back = Works.settles.back / 100;
  // A child's steps are shorter by as much as the child is.
  private static readonly small = 0.74;
  static of(s: Someone, part: number): Seen[] {
    const { soul: { id, of, n }, does, bears, looks, facing } = s, at = this.at(s, part), [tall, wide] = this.size(s);
    const gone = (s.before + (s.gone - s.before) * part) / (of === 'child' ? this.small : 1);
    const work = does && does.what !== 'stands' && !bears ? { ...does, what: does.what as Work,
      since: does.since + part / 30 } : undefined;
    const beast = ['dog', 'cat', 'horse'].includes(of), rower = of === 'rower';
    const who = beast ? n : FolkLooks.who(n, bears, work?.what),
      body: Body = { of: FolkLooks.of(rower ? 'man' : of), who,
      facing: rower ? facing + Math.PI : facing, gone, pace: s.pace, looks, turns: { spun: s.spun, by: Math.max(-1, Math.min(1, s.spin / 1.5)) }, ...bears && { bears },
        ...work && { work }, ...s.takes && { takes: s.takes } };
    const one = { id: `folk-${id}`, at, tall, wide, body, draw: beast
      ? ArenaRatFigure.as.bind(ArenaRatFigure, { facing, gone }) : ArenaFigure.as.bind(ArenaFigure, body) };
    return rower ? [this.boat(one), one] : s.cart ? [this.cart(one.id, s.cart, part), one] : [one];
  }
  private static cart(id: string, { at, was, facing, before, gone }: Trailed, part: number): Seen {
    return { id: `${id}-cart`, at: [was[0] + (at[0] - was[0]) * part, was[1] + (at[1] - was[1]) * part], tall: 0.95,
      wide: 1.5, body: { of: 'cart', facing, gone: before + (gone - before) * part, pace: 0 }, draw: FolkStood.none };
  }
  // The boat under whoever rows it, who sits with their back to where it goes.
  private static boat(one: Seen): Seen {
    return { ...one, id: `${one.id}-boat`, at: [one.at[0], one.at[1] - 0.01], tall: 0.6, wide: 1.5,
      body: { of: 'boat', facing: one.body.facing, gone: 0, pace: 0 } };
  }
  // A bench, behind where whoever sits on it stood.
  static seat({ id, at: [x, y], facing }: Spot): Seen {
    const back = this.back + 0.04;
    return { id: `seat-${id}`, at: [x - Math.cos(facing) * back, y - Math.sin(facing) * back - 0.02], tall: 0.4, wide: 0.6,
      body: { of: 'bench', facing, gone: 0, pace: 0 }, draw: FolkStood.none };
  }
  private static none(this: void): void { /* The plain painter has none. */ }
  private static size({ soul: { of }, does }: Someone): readonly [number, number] {
    return does?.what === 'rows' ? [1.5, 1.2] : this.sizes[of] ?? this.person;
  }
  private static at({ at, was, does, facing }: Someone, part: number): Point {
    const sits = does?.what === 'sits'
      ? Works.back(Math.min(does.since + part / 30, does.left - part / 30) / Works.settles.lasts) * this.back : 0;
    return [was[0] + (at[0] - was[0]) * part - Math.cos(facing) * sits,
      was[1] + (at[1] - was[1]) * part - Math.sin(facing) * sits];
  }
}
