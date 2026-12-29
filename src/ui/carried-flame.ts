import { FictionalTime } from '../time';
import type { PlayerSnapshot } from '../presentation/player-view';
import type { Screen } from '../presentation/screen-types';

// The flame the company goes by somewhere unlit, for the stage's own glow (Friday's surprise, the flame you carry):
// the brightest that burns, a lantern before a torch, a torch before a candle, a flame before a light conjured, and of
// those the one with most left. None where nothing burns, nor in the light of day, where a flame is put out, nor in the
// hand of one who is down, where it fell with them (see ScreenModel.light, which says the same light in words).
export class CarriedFlame {
  static readonly kinds: Record<string, NonNullable<Screen['expedition']['flame']>['kind']> = { lamplit: 'lantern',
    torchlit: 'torch', candlelit: 'candle', lit: 'conjured' };
  // How bright a light would burn, by the condition its use lays, 0 the brightest: which is lit first of several.
  static bright(status: string): number {
    const order = Object.keys(this.kinds);
    return order.includes(status) ? order.indexOf(status) : order.length;
  }
  static of(view: PlayerSnapshot, unlit: boolean): Pick<Screen['expedition'], 'flame'> {
    const order = Object.keys(this.kinds), burning = unlit ? view.party.flatMap(m => m.conditions
      .filter(c => this.kinds[c] && !this.fallen(m, c))
      .map(c => ({ c, who: m.name, left: this.left(view, m, c, true) }))) : [];
    const best = burning.toSorted((a, b) => order.indexOf(a.c) - order.indexOf(b.c)
      || (b.left ?? Number.MAX_SAFE_INTEGER) - (a.left ?? Number.MAX_SAFE_INTEGER))[0];
    return best ? { flame: { kind: this.kinds[best.c]!, who: best.who,
      ...best.left === undefined ? {} : { left: best.left } } } : {};
  }
  // The minutes a light has left. It burns by the watch, and the watch it goes out in is partly gone already: a torch
  // said to have ten minutes left at nineteen minutes past went out at twenty past, as the prize it was lit for was
  // taken up (OR-12255). One that is not burning (by day) has the whole of what it kept.
  static left(view: Pick<PlayerSnapshot, 'minutes'>, m: { lasting?: Record<string, number> }, status: string, burns: boolean):
    number | undefined {
    const watches = m.lasting?.[status];
    return watches === undefined ? undefined : watches * FictionalTime.minutesPerTick - (burns ? view.minutes ?? 0 : 0);
  }
  // A flame whose bearer is down: out until they are up (Presence.sensed says whose). A light conjured hangs on.
  static fallen(m: { hp: number }, status: string): boolean {
    return m.hp <= 0 && !!this.kinds[status] && this.kinds[status] !== 'conjured';
  }
  // Every flame borne, by whose pack it is in, for the pack to show (OR-6187: a torch lit is spent from the pack, and a
  // lantern lit was shown there as if it were cold, the light said only in the provisions); out by day, and kept for
  // the dark, where the pack had not shown it at all (OR-12932).
  static alight(view: PlayerSnapshot, unlit: boolean): Pick<Screen['expedition'], 'alight'> {
    const all = view.party.flatMap(m => m.conditions.filter(c => this.kinds[c] && this.kinds[c] !== 'conjured')
      .map(c => ({ owner: m.id, kind: this.kinds[c]!, ...!unlit ? { out: true as const }
        : this.fallen(m, c) ? { out: 'fallen' as const } : {},
        ...m.lasting?.[c] === undefined ? {} : { left: this.left(view, m, c, unlit)! } })));
    return all.length ? { alight: all } : {};
  }
}
