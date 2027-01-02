import { HallClock } from './hall-clock';
import type { FoeKind } from './hall-types';

// Who else comes into the hall besides the rats, and when (OR-14280, OR-14330). Each kind asks for other feet than the
// last, and comes first at a time of its own, so that in the first five minutes there is always another that has not
// been met. They come by bands, and a band is not made up again while most of it still stands.
export class HallBands {
  // How many foes of every kind there are at the most, the rats among them: more than the page can draw in time helps
  // nobody.
  static readonly all = 145;
  // How many ogres there are at once at the most, whoever calls for them: one club takes a third of what somebody has,
  // and more than two cannot be watched. In the place of each that would come besides, so many goblins do.
  static readonly ogres = 2;
  private static readonly instead = 3;
  // From when a kind comes, and how many seconds from one band to the next; how many are in a band; the most there are
  // at once; and whether they come from all sides and not by the nearest doors.
  private static readonly kinds: Readonly<Record<Exclude<FoeKind, 'rat'>, { from: number; every: number; band: number;
    most: number; about?: true }>> = {
      slinger: { from: 30, every: 14, band: 1, most: 2 },
      trapper: { from: 60, every: 18, band: 1, most: 2 },
      ogre: { from: 45, every: 25, band: 1, most: HallBands.ogres },
      goblin: { from: 75, every: 14, band: 6, most: 12 },
      archer: { from: 100, every: 20, band: 2, most: 4 },
      wolf: { from: 135, every: 15, band: 5, most: 10, about: true },
      zombie: { from: 195, every: 30, band: 22, most: 30, about: true },
      adept: { from: 225, every: 16, band: 2, most: 5 },
      gnoll: { from: 255, every: 10, band: 3, most: 9 },
      // It comes alone, when it is its time, and in no band (DR-745).
      captain: { from: Infinity, every: 1, band: 0, most: 0 },
      boar: { from: Infinity, every: 1, band: 0, most: 0 },
    };
  // From when more and more of them come in each band, and may be there at once, in place of rats (HallTide.many); how
  // many seconds it takes to be as many again; and how many times as many they come to be (rises). There were more of
  // the dead from the first than can be got by, and of ogres there are never more.
  private static readonly grows = { from: 90, as: 45, most: 5 } as const;
  private static rises(tick: number): number {
    const { from, as, most } = this.grows, past = tick / HallClock.ticks - from;
    return Math.max(1, Math.min(most, 1 + past / as));
  }
  // Whether a kind harms from afar.
  static afar(kind: FoeKind): boolean { return kind === 'slinger' || kind === 'trapper' || kind === 'archer'; }
  // Those who come in at a tick, with so many of each kind here; each of a band by itself.
  static come(tick: number, here: (kind: FoeKind) => number, throws = 1): { kind: FoeKind; about: boolean }[] {
    return Object.entries(this.kinds).flatMap(([name, { from, every, band, most, about = false }]) => {
      const kind = name as FoeKind, since = tick - from * HallClock.ticks;
      if (since < 0 || since % (every * HallClock.ticks)) { return []; }
      const rises = this.rises(tick);
      const times = (kind === 'zombie' || kind === 'ogre' ? 1 : rises) * (this.afar(kind) ? throws : 1);
      const room = Math.round(most * times) - here(kind);
      const more = kind === 'ogre' ? (Math.round(band * rises) - band) * this.instead : 0;
      return [...Array.from({ length: Math.min(Math.round(band * times), Math.max(0, room)) }, () => ({ kind, about })),
        ...Array.from({ length: more }, () => ({ kind: 'goblin' as const, about }))];
    });
  }
}
