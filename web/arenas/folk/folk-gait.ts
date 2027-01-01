import type { Point } from 'kyr-cartographer';
import type { Mover } from './folk-steps';

// What of somebody tells how they are seen to go: which way they face, how far they have walked, and how fast; and how
// fast they turn where they stand, and how far they have turned so in all, both in radians.
export interface Goer extends Mover { facing: number; gone: number; before: number; pace: number; spin: number; spun: number }

// How a body of some weight gets going, turns and comes to a stand (DR-720), by ticks.
export class FolkGait {
  // How much of the way to a new pace it gets in a tick; how fast it turns as it goes, and at the most where it
  // stands.
  private static readonly gathers = 0.2;
  private static readonly bends = 5;
  private static readonly spins = 2.9;
  // It goes no way until it faces that within so much, and not at its full pace until it all but does.
  private static readonly fronts = [1.25, 0.5] as const;
  static off(s: Pick<Goer, 'facing'>, to: number): number {
    const turn = to - s.facing;
    return Math.atan2(Math.sin(turn), Math.cos(turn));
  }
  // Which way it goes in the next tick, by where it would: and if it would stay, which way it would face.
  static heads(s: Goer, want: Point, ticks: number, face?: number): void {
    const long = Math.hypot(...want as [number, number]), to = long > 0.05 ? Math.atan2(want[1], want[0]) : face;
    const off = to === undefined ? 0 : this.off(s, to), [never, all] = this.fronts;
    const part = long > 0.05 ? Math.max(0, Math.min(1, (never - Math.abs(off)) / (never - all))) : 1;
    const { gathers } = this, fast = Math.hypot(...s.going as [number, number]);
    s.going = [s.going[0] + (want[0] * part - s.going[0]) * gathers, s.going[1] + (want[1] * part - s.going[1]) * gathers];
    // One who goes turns as they go; one who stands, by steps.
    const walks = fast > 0.3 && Math.abs(off) < never, most = walks ? this.bends : this.spins;
    const spin = Math.max(-most, Math.min(most, off * (walks ? 7 : 4.6)));
    s.spin += (spin - s.spin) * (walks ? 0.5 : 0.24);
    s.facing += s.spin / ticks;
    s.spun += walks ? 0 : Math.abs(s.spin) / ticks;
  }
  // And how it is seen to go, by how far it has come.
  static went(s: Goer, far: number, ticks: number): void {
    const fast = far * ticks, pace = fast > 2.5 ? 1 : Math.min(0.5, fast * 0.4);
    s.gone += far;
    s.pace = fast < 0.05 && s.pace < 0.03 ? 0 : s.pace + (pace - s.pace) * 0.4;
  }
}
