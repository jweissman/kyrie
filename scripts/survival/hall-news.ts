import { HallClock } from '../../src/survival/hall-clock';
import type { HallRun } from '../../src/survival/hall-run';
import type { Body, Receipt } from '../../src/survival/hall-types';

// What a run has shown that it had not shown before, and when, in seconds: a kind of foe that is seen, a thing that is
// left on the floor, or a choice of spells. Another rat, and another potion, are nothing new.
export class HallNews {
  // For how long it is asked that there be something new, and how often, in seconds.
  static readonly asked = { until: 300, every: 30 } as const;
  readonly all: [seconds: number, what: string][] = [];
  private readonly known = new Set<string>();
  on(run: HallRun, receipts: readonly Receipt[]): void {
    const now = run.fight.tick / HallClock.ticks, { foes, player } = run.fight;
    for (const foe of foes) {
      const [x, y] = [foe.at[0] - player.at[0], foe.at[1] - player.at[1]];
      if (Math.abs(x) < 14 && Math.abs(y) < 10) { this.add(now, HallNews.kind(foe)); }
    }
    for (const r of receipts) {
      if (r.kind === 'lies') { this.add(now, r.of); }
      if ((r.kind === 'level' || r.kind === 'offers') && r.offers) { this.add(now, `level ${r.level}`); }
    }
  }
  private static kind({ kind, great, fighter }: Body): string { return kind ?? (great ? 'dire rat' : fighter.id.split('-')[0]!); }
  private add(now: number, what: string): void {
    if (this.known.has(what)) { return; }
    this.known.add(what);
    this.all.push([now, what]);
  }
  // The longest that nothing new came, and from when, in a run that lasted so long: of its first five minutes.
  longest(seconds: number): { long: number; from: number } {
    const end = Math.min(seconds, HallNews.asked.until);
    const at = [0, ...this.all.map(([s]) => s).filter(s => s < end), end];
    return at.slice(1).map((s, i) => ({ long: s - at[i]!, from: at[i]! })).reduce((a, b) => a.long >= b.long ? a : b);
  }
}
