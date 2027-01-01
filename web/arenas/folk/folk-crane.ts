import type { Point } from 'kyr-cartographer';
import type { Crane } from './folk-types';

type Phase = 'fills' | 'up' | 'over' | 'down' | 'lands' | 'rises' | 'back' | 'sinks';

// A crane that goes by people walking in its wheel (DR-722): its net is filled at the one place and made fast, goes up,
// over and down, and is loosed at the other. It goes as fast as they walk, and not at all while nobody does.
export class FolkCrane {
  phase: Phase = 'fills';
  // How far through that it is, from 0 to 1; how far the wheel has gone, in squares, and a tick ago.
  part = 0;
  gone = 0;
  before = 0;
  private fast = 0;
  // How many walk in it just now.
  walkers = 0;
  // What each of its ways takes of the wheel, in squares of its rim; and how fast one alone walks it round.
  private static readonly takes: Readonly<Record<Phase, number>> = { fills: 0, up: 4.6, over: 3, down: 3, lands: 0, rises: 2.2,
    back: 2.6, sinks: 3.2 };
  private static readonly ways: readonly Phase[] = ['fills', 'up', 'over', 'down', 'lands', 'rises', 'back', 'sinks'];
  private static readonly pace = 0.42;
  // How high a net hangs at its highest over the floor.
  private static readonly high = 1.9;
  constructor(readonly crane: Crane, private readonly ends: readonly [from: Point, to: Point]) {}
  get goes(): boolean { return this.phase !== 'fills' && this.phase !== 'lands'; }
  // Its net made fast, or loosed: and up it goes.
  off(): void { if (!this.goes) { this.turns(); } }
  private turns(): void {
    const { ways } = FolkCrane;
    [this.phase, this.part] = [ways[(ways.indexOf(this.phase) + 1) % ways.length]!, 0];
  }
  on(seconds: number): void {
    this.before = this.gone;
    this.fast += ((this.goes ? FolkCrane.pace * this.walkers : 0) - this.fast) * 0.08;
    if (!this.goes) { return; }
    this.gone += this.fast * seconds;
    this.part += this.fast * seconds / FolkCrane.takes[this.phase];
    if (this.part >= 1) { this.turns(); }
  }
  // Where its net hangs, and how high; and which way the arm is.
  get net(): { at: Point; up: number; facing: number } {
    const { phase, crane: { at: [x, y], long } } = this, [a, b] = this.ends.map(([u, v]) => Math.atan2(v - y, u - x)) as [number, number];
    const { part } = this, e = part * part * (3 - 2 * part), { high } = FolkCrane;
    const by = { fills: 0, up: 0, over: e, down: 1, lands: 1, rises: 1, back: 1 - e, sinks: 0 }[phase];
    const up = { fills: 0, up: e, over: 1, down: 1 - e, lands: 0, rises: e, back: 1, sinks: 1 - e }[phase] * high;
    const facing = a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * by;
    return { at: [x + Math.cos(facing) * long, y + Math.sin(facing) * long], up, facing };
  }
}
