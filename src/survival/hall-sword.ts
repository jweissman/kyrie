import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body, SpellId } from './hall-types';

// Mage's Sword in the aura (DR-737): a sword of force that goes by itself for the greatest foe near, and not the
// nearest, strikes it once a round and throws it back, and goes for the next once it is down. The rules have its blow
// (Condition.pursuit); so whoever plays has the small ones to fear, and the large ones less.
export class HallSword implements Stands {
  // From how far off it goes for one, and how far off it lets it be, in squares; how far it flies in a second; how long
  // it is at the least in coming, and from one blow to the next; how many squares it throws back, and how many of one
  // that is heavy; and how long there is none, in seconds.
  static readonly is = { near: 8, lets: 11, pace: 15, comes: 0.45, every: 1.05, back: 2.6, heavy: 6,
    rests: 6 } as const;
  private static readonly wide = 0.7;
  private ready = 0;
  private until?: number;
  private foe?: Body;
  private strikes = 0;
  constructor(readonly ability: SpellId, private readonly around: Around) {}
  on(tick: number): void {
    const { ticks } = HallClock, { rests } = HallSword.is;
    if (this.until === undefined) {
      if (tick >= this.ready && this.greatest()) { this.rises(tick); }
      return;
    }
    if (tick >= this.until) {
      [this.until, this.foe, this.ready] = [undefined, undefined, tick + rests * ticks];
      return;
    }
    const { foe } = this;
    if (!foe || !this.around.foes().includes(foe) || this.off(foe) > HallSword.is.lets) { this.goes(tick); return; }
    if (tick >= this.strikes) { this.cuts(foe, tick); }
  }
  // For as many rounds as they have levels.
  private rises(tick: number): void {
    this.until = tick + this.around.level() * HallClock.ticks;
    this.around.say({ kind: 'hovers', until: this.until });
    this.goes(tick);
  }
  private off({ at }: Body): number { return HallSpace.far(at, this.around.player.at); }
  private greatest(): Body | undefined {
    const all = this.around.foes().filter(f => this.off(f) < HallSword.is.near);
    return all.reduce<Body | undefined>((a, b) => {
      const more = a ? b.fighter.maxHp - a.fighter.maxHp : 1;
      return more > 0 || (!more && this.off(b) < this.off(a!)) ? b : a;
    }, undefined);
  }
  // It sets out for another, if there is one.
  private goes(tick: number): void {
    const was = this.foe?.at ?? this.around.player.at, foe = this.foe = this.greatest();
    if (!foe) { return; }
    this.aims(foe, tick, Math.max(HallSword.is.comes, HallSpace.far(was, foe.at) / HallSword.is.pace));
  }
  private aims({ fighter: { id: who } }: Body, tick: number, lasts: number): void {
    this.strikes = tick + Math.round(lasts * HallClock.ticks);
    this.around.say({ kind: 'aims', who, lasts });
  }
  private cuts(foe: Body, tick: number): void {
    const { around, ability } = this, { at, fighter: { id: who } } = foe, { back, heavy, every } = HallSword.is;
    const way = HallSpace.way(around.player.at, at);
    around.say({ kind: 'hews', who, at, way });
    around.cuts(ability, foe, { when: String(tick), back: foe.round < HallSword.wide ? back : heavy });
    if (around.foes().includes(foe)) { this.aims(foe, tick, every); }
  }
  again(tick: number): void { if (this.foe) { this.strikes = tick; } else { this.ready = tick; } }
  ends(): void { if (this.until !== undefined) { this.around.say({ kind: 'hovers', until: 0 }); } }
}
