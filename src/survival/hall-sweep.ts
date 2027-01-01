import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { HallStance } from './hall-stance';
import type { Armed, Stands } from './hall-standing';
import type { Body } from './hall-types';

// Once round with all of their weight, as soon as enough of them stand near (DR-737, OR-14369): whoever it meets is
// struck as the books' sweeping stroke strikes, and goes back from it. Learned again, it goes round twice.
export class HallSweep implements Stands {
  readonly ability = 'sweep';
  // From one to the next, by how they stand or go (HallStance.time); how long it is drawn back, and how long until it
  // comes round again, in seconds; how far off it lands, past the width of both, and how much more for a level; how
  // many must stand there; and how far back they go.
  private static readonly is = { every: 4.2, up: 0.3, again: 0.36, far: 1.75, more: 0.03, least: 3,
    back: 2.1 } as const;
  private ready = 0;
  private due: number[] = [];
  twice = false;
  constructor(private readonly around: Armed, private readonly stance: HallStance) {}
  // Whether it is under way, and nothing else can be begun.
  get busy(): boolean { return this.due.length > 0; }
  private get far(): number { return HallSweep.is.far + HallSweep.is.more * this.around.level(); }
  on(tick: number): void {
    const { is } = HallSweep, { ticks } = HallClock, { player: { at }, say } = this.around;
    if (this.due.length) {
      if (tick >= this.due[0]!) { this.due.shift(); this.round(tick); }
      return;
    }
    if (this.stance.time < this.ready || this.near().length < is.least) { return; }
    const first = tick + Math.round(is.up * ticks);
    this.due = this.twice ? [first, first + Math.round(is.again * ticks)] : [first];
    this.ready = this.stance.time + Math.round(is.every * ticks);
    say({ kind: 'circles', at, up: is.up, far: this.far, rounds: this.due.length, again: is.again });
  }
  private near(): Body[] {
    const { foes, player: { at, round }, ground } = this.around, { far } = this;
    return foes().filter(f => HallSpace.far(at, f.at) - round - f.round < far && ground.clear(at, f.at));
  }
  private round(tick: number): void {
    const { around: { player: { at }, strikes, say } } = this, all = this.near();
    say({ kind: 'circled', at, far: this.far, met: all.length });
    for (const foe of all) {
      // A little the way that the blade goes, and mostly out.
      const [x, y] = HallSpace.way(at, foe.at), to = [x - y * 0.35, y + x * 0.35] as const, long = Math.hypot(...to);
      strikes(foe, { when: `${tick}:round:${foe.fighter.id}`, way: [to[0] / long, to[1] / long],
        back: HallSweep.is.back, act: 'sweep' });
    }
  }
}
