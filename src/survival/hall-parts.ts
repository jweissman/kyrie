import type { Step } from '../rules/charms';
import type { Bolt } from './hall-types';

// How much one bolt has of each thing that a bolt can have (DR-758, OR-14434), in small steps from 0, which is none of
// it, to 3, which is much: the rules give them, and its picture is drawn from them and from nothing else. A missile as
// it is first learned has none of any: a ball that goes at the nearest, and is spent on them. through: it goes on
// through so many more. speed, weight: it is quicker, and strikes harder, than a plain one. parting: it goes into two
// where it strikes, or four, or eight. burst: how far about there it reaches. seeking: how many times it goes on from
// one to the next. staying: for how many seconds something of it lies there.
export interface BoltParts { through: number; speed: number; weight: number; parting: number; burst: number;
  seeking: number; staying: number }

export class HallParts {
  static readonly most = 3;
  // How much each step is, of those that are not counted: of a plain one's speed and force, and of a square.
  static readonly steps = { speed: 0.3, weight: 0.5, burst: 0.6 } as const;
  static readonly none: BoltParts = { through: 0, speed: 0, weight: 0, parting: 0, burst: 0, seeking: 0, staying: 0 };
  // pace: how far a plain one goes in a tick.
  static of({ through = 0, pace, force = 1, on = [], burst = 0, staying = 0 }:
    Pick<Bolt, 'through' | 'pace' | 'force' | 'on' | 'burst' | 'staying'>, plain: number): BoltParts {
    const { steps, some } = this;
    return { through: some(through), speed: some((pace / plain - 1) / steps.speed),
      weight: some((force - 1) / steps.weight),
      parting: some(Math.log2(this.times(on, 'parts'))), burst: some(burst / steps.burst),
      seeking: some(this.sum(on, 'springs')), staying: some(staying) };
  }
  private static times(on: readonly Step[], does: Step['does']): number {
    return on.filter(s => s.does === does).reduce((all, s) => all * s.many, 1);
  }
  private static sum(on: readonly Step[], does: Step['does']): number {
    return on.filter(s => s.does === does).reduce((all, s) => all + s.many, 0);
  }
  private static some(this: void, n: number): number {
    return Math.max(0, Math.min(HallParts.most, Math.round(n * 10) / 10));
  }
}
