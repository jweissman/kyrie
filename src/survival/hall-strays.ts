import { HallClock } from './hall-clock';
import { HallNames } from './hall-names';
import { HallRules } from './hall-rules';
import { HallSpace } from './hall-space';
import type { Falls } from './hall-standing';
import type { Body, Ground, Happening, Place } from './hall-types';

// What those who are not their own ask of the fight: its ground, the foes, to be told, and to have the rules settle a
// blow of one of them on another.
interface Fight { ground: Ground; foes(): readonly Body[]; say(what: Happening): void;
  gives(by: Body, on: Body, how: Falls): void; }
interface Stray { foe: Body; until: number; rests: number; lost: boolean }

// Foes who do not go for whoever plays, for a while (DR-739): some are lost, and blinded run wherever their feet take
// them; and some are turned, and go for the rest and strike at them with their own blow, as one does who was woken.
export class HallStrays {
  // How far one that is lost goes one way, in squares; from how far one that is turned sees another; and how long it
  // rests between two blows, in seconds.
  private static readonly is = { far: 5, sees: 8, rests: 0.8 } as const;
  private readonly all = new Map<Body, Stray>();
  constructor(private readonly fight: Fight) {}
  has(foe: Body): boolean { return this.all.has(foe); }
  lost(foe: Body, seconds: number): void {
    if (this.all.get(foe)?.lost === false) { return; }
    this.goes(foe, seconds, true);
  }
  turned(foe: Body, seconds: number, side: NonNullable<Body['side']> = 'turned'): void {
    foe.side = side;
    this.goes(foe, seconds, false);
  }
  private goes(foe: Body, seconds: number, lost: boolean): void {
    const until = Math.round(seconds * HallClock.ticks), was = this.all.get(foe);
    this.all.set(foe, { foe, until: this.tick + until, rests: was?.rests ?? 0, lost });
  }
  private tick = 0;
  on(tick: number): void {
    this.tick = tick;
    const { fight } = this, foes = fight.foes();
    for (const one of this.all.values()) {
      if (!foes.includes(one.foe)) { this.all.delete(one.foe); } else if (tick >= one.until) { this.ends(one); }
      else if (one.lost) { this.runs(one); } else { this.strikes(one, foes); }
    }
  }
  // Itself again; but whoever was woken lies down.
  private ends({ foe }: Stray): void {
    this.all.delete(foe);
    foe.to = undefined;
    if (foe.side === 'woken') { foe.fighter.hp = 0; } else { foe.side = undefined; }
  }
  private runs({ foe, until }: Stray): void {
    if (foe.to && foe.to !== 'stays' && HallSpace.far(foe.at, foe.to) > 0.4) { return; }
    const turn = HallNames.number(foe.fighter.id) * 2.39996 + until, { far } = HallStrays.is;
    foe.to = this.fight.ground.stood([foe.at[0] + Math.cos(turn) * far, foe.at[1] + Math.sin(turn) * far], foe.round);
  }
  private strikes(one: Stray, foes: readonly Body[]): void {
    const { foe } = one, { sees, rests } = HallStrays.is;
    const all = foes.filter(f => f.side === undefined && HallRules.up(f.fighter));
    const near = HallSpace.nearest(foe.at, all, sees);
    foe.to = near ? near.at : 'stays';
    if (!near || this.tick < one.rests) { return; }
    if (HallSpace.far(near.at, foe.at) - near.round - foe.round > HallSpace.blow) { return; }
    one.rests = this.tick + rests * HallClock.ticks;
    this.fight.say({ kind: 'swings', who: foe.fighter.id });
    this.fight.gives(foe, near, { when: `turned:${foe.fighter.id}:${this.tick}`, from: foe.at as Place, back: 0.4 });
  }
}
