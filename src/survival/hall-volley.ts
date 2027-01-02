import { HallClock } from './hall-clock';
import type { Body, Place, Signature, Skins } from './hall-types';
import { HallWave } from './hall-wave';

// What it asks of the shots: from where it goes; whom one can see from there and no further off than so many squares,
// the nearest first; one missile to be loosed at somebody; and all who are so near to be drawn in.
export interface Volleys { at(): Place; near(at: Place, reach: number): readonly Body[];
  looses(of: Signature, at: Place, to: Body): void; draws(at: Place, far: number): void }

// A missile let go by the hand (DR-773, OR-14441): a few small ones all at once, one to each who is near, and a second
// to the nearest where there are more of them than foes. Each is a missile as any other, with all that is on it. By the
// charm of the place half as many follow, or they are drawn in first, or a few go on leaving for a while.
export class HallVolley {
  // How many times a few more leave, and what part of them each time; and how many seconds are between.
  private static readonly lingers = { times: 4, part: 0.34, every: 0.7 } as const;
  private due: { at: number; many: number; of: Signature }[] = [];
  private tick = 0;
  constructor(private readonly shots: Volleys) {}
  signed(of: Signature, { goes }: Skins): void {
    const { many = 1 } = of, { follows, draws } = HallWave.is, { times, part, every } = HallVolley.lingers;
    if (goes === 'draws') { this.shots.draws(this.shots.at(), of.far); }
    this.sends(of, many, goes === 'draws' ? draws : 0);
    if (goes === 'follows') { this.sends(of, many / 2, follows); }
    for (let n = 1; goes === 'stands' && n <= times; n++) { this.sends(of, many * part, n * every); }
  }
  private sends(of: Signature, many: number, after: number): void {
    this.due.push({ of, many: Math.ceil(many), at: this.tick + 1 + Math.round(after * HallClock.ticks) });
  }
  on(): void {
    this.tick++;
    for (const { of, many } of this.due.filter(d => d.at <= this.tick)) {
      const at = this.shots.at(), all = this.shots.near(at, of.far);
      for (let n = 0; all.length && n < many; n++) { this.shots.looses(of, at, all[n % all.length]!); }
    }
    this.due = this.due.filter(d => d.at > this.tick);
  }
}
