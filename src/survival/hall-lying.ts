import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Body, Bolt, Happening, Place } from './hall-types';

// What is left where a bolt struck, and for how many ticks yet.
interface Left { bolt: Bolt; at: Place; left: number }
interface Fight { foes(): readonly Body[]; say(what: Happening): void; lands(bolt: Bolt, foe: Body): void }

// A bolt that does more where it strikes than at whom (OR-14434): it bursts, on all who are near, or something of it
// lies there a while, and whoever goes into that is struck by it.
export class HallLying {
  // How many squares about it reaches, for each time more that it is of its size.
  static readonly bursts = 2.2;
  // How much of its force those beside have, and whoever goes into it after; how far about it lies; how many times in a
  // second it tells; and how many lie at once.
  private static readonly is = { beside: 0.5, after: 0.25, far: 0.7, often: 2, most: 30 } as const;
  private all: Left[] = [];
  constructor(private readonly fight: Fight) {}
  lands(bolt: Bolt, on: Body): void {
    const { beside, far, most } = HallLying.is, { burst, staying, at, id, ability } = bolt;
    if (burst) { this.tells(bolt, on.at, { far: burst, part: beside, but: on }); }
    if (!staying || this.all.length >= most) { return; }
    this.all.push({ bolt, at, left: Math.round(staying * HallClock.ticks) });
    this.fight.say({ kind: 'stays', bolt: id, ability, at, far, lasts: staying });
  }
  on(): void {
    const { after, far, often } = HallLying.is;
    for (const one of this.all) {
      if (--one.left % (HallClock.ticks / often) === 0) { this.tells(one.bolt, one.at, { far, part: after }); }
    }
    this.all = this.all.filter(one => one.left > 0);
  }
  private tells(bolt: Bolt, at: Place, { far, part, but }: { far: number; part: number; but?: Body }): void {
    const force = (bolt.force ?? 1) * part;
    for (const foe of this.fight.foes().filter(f => f !== but && HallSpace.far(f.at, at) - f.round <= far)) {
      this.fight.lands({ ...bolt, force, back: undefined }, foe);
    }
  }
}
