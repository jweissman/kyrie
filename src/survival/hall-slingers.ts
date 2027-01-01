import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Mind, Nerves } from './hall-standing';
import type { Body, Place } from './hall-types';

// A stone in the air: whose; where; which way it goes, a length of one; and how far it has yet to go.
interface Stone { id: number; by: Body; at: Place; way: Place; left: number }

// Kobolds with slings (OR-14280): one keeps off, stands and whirls for a while that can be seen, and lets go at where
// whoever plays is then. The stone goes straight, and so misses one who goes aside; and since whoever throws goes back
// slowly and waits between throws, they can be gone to.
export class HallSlingers implements Mind {
  // How near they let anybody come, and how far off they throw from, in squares; how long one whirls, and waits after
  // it, in seconds; and how far a stone goes in a second, and in all.
  private static readonly off = { least: 5, most: 8.5 } as const;
  static readonly whirls = 0.7;
  private static readonly waits = 1.8;
  private static readonly stone = { pace: 13, far: 12, round: 0.1 } as const;
  private static readonly edge = 0.8;
  private stones: Stone[] = [];
  private many = 0;
  private readonly ready = new WeakMap<Body, { from: number; until?: number }>();
  constructor(private readonly nerves: Nerves) {}
  on(all: readonly Body[], tick: number): void {
    for (const foe of all) { if (foe.kind === 'slinger') { this.minds(foe, tick); } }
    this.flies();
  }
  private minds(foe: Body, tick: number): void {
    const { nerves: { player: { at }, ground, say } } = this, { least, most } = HallSlingers.off;
    const far = HallSpace.far(foe.at, at), sees = far < most + 1 && this.seen(foe.at) && ground.clear(foe.at, at);
    const ready = this.ready.get(foe) ?? { from: 0 };
    this.ready.set(foe, ready);
    if (ready.until !== undefined) {
      foe.to = 'stays';
      if (tick >= ready.until) {
        this.ready.set(foe, { from: tick + HallSlingers.waits * HallClock.ticks });
        this.throws(foe);
      }
      return;
    }
    if (sees && tick >= ready.from) {
      ready.until = tick + Math.round(HallSlingers.whirls * HallClock.ticks);
      foe.to = 'stays';
      say({ kind: 'whirls', who: foe.fighter.id });
      return;
    }
    foe.to = !sees ? undefined : far < least ? HallSpace.toward(foe.at, at, -2) : far < most ? 'stays' : undefined;
  }
  // Whether whoever plays sees it, and not its feet alone: nobody is thrown at out of nowhere.
  private seen([x, y]: Place): boolean {
    const { player: { at }, sees } = this.nerves, [wide, tall] = sees(), { edge } = HallSlingers;
    return Math.abs(x - at[0]) < wide - edge && Math.abs(y - at[1]) < tall - edge;
  }
  private throws(by: Body): void {
    const { at } = this.nerves.player, far = HallSpace.far(by.at, at) || 1, id = ++this.many;
    const way: Place = [(at[0] - by.at[0]) / far, (at[1] - by.at[1]) / far];
    this.stones.push({ id, by, at: by.at, way, left: HallSlingers.stone.far });
    this.nerves.say({ kind: 'throws', stone: id, who: by.fighter.id, at: by.at, way });
  }
  private flies(): void {
    const { nerves: { player, ground, say, strikes } } = this, { pace, round } = HallSlingers.stone;
    for (const stone of this.stones) {
      const from = stone.at, by = Math.min(stone.left, pace / HallClock.ticks);
      const at: Place = [from[0] + stone.way[0] * by, from[1] + stone.way[1] * by];
      const met = HallSpace.past(from, at, player.at) <= player.round + round, stops = met || !ground.clear(from, at);
      [stone.at, stone.left] = [at, stops ? 0 : stone.left - by];
      if (stone.left > 1e-6) { continue; }
      say({ kind: 'breaks', stone: stone.id, at: met ? player.at : stops ? from : at });
      if (met) { strikes(stone.by, player); }
    }
    this.stones = this.stones.filter(s => s.left > 1e-6);
  }
  // Every stone in the air, for whoever would be out of its way.
  get flying(): readonly Pick<Stone, 'at' | 'way'>[] { return this.stones; }
}
