import type { Point } from 'kyr-cartographer';
import { HallClock } from '../../../src/survival/hall-clock';
import type { Receipt } from '../../../src/survival/hall-types';
import { Globe, type Globed, type Stain } from '../../effects/spells/globe';
import type { OnGlobe } from '../../effects/spells/globe-shape';
import { HallHex } from './hall-hex';

type Globes = Extract<Receipt, { kind: 'globes' }>;
type Dies = Extract<Receipt, { kind: 'dies' }>;
// A globe as it is seen: how far about them; for how many milliseconds it has yet to stand; how long it has; how clear
// it is, from 0 to 1; what has died on it, the last first; and how long since it broke.
interface Stood { key: string; far: number; left: number; since: number; clear: number; stains: Stain[];
  broke?: number }

// The Globe of Invulnerability about whoever plays (DR-735, OR-14363), as it is seen: set row by row from the floor up,
// then hardly there; clear again as a spell dies on it, which leaves its colour in that pane; and at its end it falls
// from about them, pane by pane. It goes with them, and the rules say when, and what has died on it, and where.
export class HallGlobed {
  // How long it takes to rise, in milliseconds; how long after that, and after a blow, it is clear, in seconds; and how
  // many colours it keeps at the most.
  private static readonly is = { rises: 620, clears: 0.75, most: 12 } as const;
  private all: Stood[] = [];
  private many = 0;
  clear(): void { this.all = []; }
  rises({ far, until, tick }: Globes): void {
    for (const one of this.all) { one.broke ??= 0; }
    this.all.push({ key: `globe/${++this.many}`, far, left: (until - tick) / HallClock.ticks * 1000, since: 0, clear: 1,
      stains: [] });
  }
  // you: where whoever plays is. Each spell comes to it a little higher or lower than the last.
  dies({ at, ability }: Dies, you: Point): void {
    const one = this.all.at(-1);
    if (!one || one.broke !== undefined) { return; }
    const high = 0.42 + 0.3 * (++this.many * 0.618 % 1);
      const on: OnGlobe = [Math.atan2(at[1] - you[1], at[0] - you[0]), high];
    one.stains = [{ key: `stain/${this.many}`, at: on, colour: HallHex.colour(ability), since: 0 }, ...one.stains]
      .slice(0, HallGlobed.is.most);
    one.clear = 1;
  }
  on(ms: number): void {
    const { rises, clears } = HallGlobed.is, s = ms / 1000;
    for (const one of this.all) {
      [one.since, one.left] = [one.since + ms, one.left - ms];
      for (const stain of one.stains) { stain.since += s; }
      one.stains = one.stains.filter(x => x.since < Globe.lasts.stains);
      if (one.since > rises) { one.clear *= Math.exp(-s / clears); }
      if (one.broke !== undefined) { one.broke += s; } else if (one.left <= 0) { one.broke = 0; }
    }
    this.all = this.all.filter(one => (one.broke ?? 0) <= Globe.lasts.breaks);
  }
  // For whoever would have nothing move, it is there whole, and goes by paling.
  shown(at: Point, still: boolean): Globed[] {
    return this.all.map(({ key, far, since, clear, stains, broke }) => {
      const one = { key, at, far, clear, stains }, rises = Math.min(1, since / HallGlobed.is.rises);
      if (!still) { return { ...one, rises, ...broke !== undefined && { broke } }; }
      return { ...one, rises: 1, strong: rises * (1 - Math.min(1, (broke ?? 0) / Globe.lasts.breaks)),
        stains: stains.map(s => ({ ...s, since: Math.max(1, s.since) })) };
    });
  }
}
