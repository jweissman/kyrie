import type { Cost } from '../arenas/arena-painter';
import type { HallClock } from './hall-clock';
import kept from './hall-costs.json';

// A part of the picture: what it is called; what is said of it; and its place among those that give way, the first
// being the first to go, where it does.
interface Part { is: string; gives?: number }

// What each part of a hall costs (OR-14214), in the order they are drawn. Whoever adds an effect adds it here, names it
// to the clock where it is drawn (HallClock.at), and has what it costs measured and kept by scripts/arena-costs.ts.
// Tried and taken back: the tiles of the floor told twelve to a draw, each point asking which picture was its own, cost
// the card eight times what one draw to a tile does (.53 ms and .067).
export class HallLedger {
  static readonly parts: Readonly<Record<string, Part>> = {
    light: { is: 'the fires’ light' },
    mist: { is: 'mist', gives: 1 },
    under: { is: 'the storeys under this one' },
    floor: { is: 'the floor’s tiles' },
    sky: { is: 'light laid on the floor' },
    built: { is: 'buildings about the floor' },
    people: { is: 'people and their shadows' },
    net: { is: 'the net of light' },
    water: { is: 'water' },
    marks: { is: 'rings and blows' },
    things: { is: 'all that stands' },
    flames: { is: 'flames' },
    spells: { is: 'spells' },
    smoke: { is: 'smoke', gives: 2 },
    crown: { is: 'what hangs over' },
    over: { is: 'the storeys over this one' },
    birds: { is: 'birds in the air' },
  };
  // Those that give way where a screen does not keep up, the first to go first: what is missed the least for what it
  // costs. The hand, the floor and its light, and whoever stands there never do; nor does the net of light in water,
  // which went first, and takes a twentieth of a millisecond (the owner, 1 January: "Were the caustics too expensive").
  static readonly gives: readonly string[] = Object.entries(HallLedger.parts)
    .filter(([, p]) => p.gives !== undefined).sort(([, a], [, b]) => a.gives! - b.gives!).map(([name]) => name);
  // Which part a go of those who stand there is timed as (Mingled.goes).
  static drawn(kind: string): string {
    return kind === 'loose' ? 'things' : kind === 'people' ? 'people' : 'spells';
  }
  // Whether a part has given way, so many of them having.
  static gone(part: string, spared: number): boolean {
    const at = HallLedger.gives.indexOf(part);
    return at >= 0 && at < spared;
  }
  // What each has taken of late by the clock, beside what was kept of it.
  static costs(clock: HallClock, spared: number): Cost[] {
    const now = new Map(clock.told.map(t => [t.part, t])), was: Readonly<Record<string, readonly number[]>> = kept;
    return Object.entries(HallLedger.parts).map(([name, { is }]) => {
      const { thread, card } = now.get(name) ?? {};
      return { name, is, thread: thread?.[0], card: card?.[0], kept: was[name],
        gone: HallLedger.gone(name, spared) };
    });
  }
}
