import { HallClock } from './hall-clock';
import { HallNames } from './hall-names';
import { HallSpace } from './hall-space';
import type { Mind, Nerves, Target } from './hall-standing';
import type { Body, FoeKind, Missile, Place } from './hall-types';

// How a kind shoots. least, most: how near they let anybody come, and how far off they shoot from, in squares; ready:
// for how long it is seen that they are about to, and waits, how long they rest after it, in seconds; pace: how far
// what they shoot goes in a second; past: how far beyond whoever it is meant for it comes down. spells: of one that
// casts, what it has, of which each has one.
interface Shoots { what: Missile; least: number; most: number; ready: number; waits: number; pace: number;
  past: number; spells?: readonly string[] }
// A stone or an arrow in the air: whose; where; which way it goes, a length of one; and how far it has yet to go.
interface Shot { id: number; by: Body; at: Place; way: Place; left: number;
  ability?: string }

// Whoever shoots from afar (OR-14280, OR-14334): a kobold that whirls a sling, and kobolds and goblins that draw a
// short bow, and a goblin adept with a staff (OR-14363). One keeps off, stands and makes ready for a while that can be
// seen, and lets go at where whoever plays is then. What it shoots goes straight, and so misses one who goes aside;
// and since whoever shoots goes back slowly and waits between shots, they can be gone to.
export class HallShooters implements Mind {
  static readonly of: Readonly<Partial<Record<FoeKind, Shoots>>> = {
    slinger: { what: 'stone', least: 5, most: 8.5, ready: 0.7, waits: 1.8, pace: 13, past: 3 },
    trapper: { what: 'arrow', least: 5, most: 9, ready: 0.9, waits: 2.2, pace: 17, past: 2 },
    archer: { what: 'arrow', least: 5.5, most: 9.5, ready: 0.9, waits: 1.8, pace: 17, past: 2 },
    adept: { what: 'spell', least: 6, most: 10, ready: 1.1, waits: 2.6, pace: 10.5, past: 4,
      spells: ['scorching_ray', 'acid_arrow', 'ray_of_frost'] } };
  private static readonly round = 0.1;
  private static readonly edge = 0.8;
  // How far ahead one that shoots looks at the most, in seconds.
  private static readonly ahead = 0.6;
  private shots: Shot[] = [];
  private many = 0;
  private readonly ready = new WeakMap<Body, { from: number; until?: number }>();
  constructor(private readonly nerves: Nerves) {}
  static shoots(kind?: FoeKind): Shoots | undefined { return kind && HallShooters.of[kind]; }
  on(all: readonly Body[], tick: number): void {
    for (const foe of all) {
      const how = HallShooters.shoots(foe.kind);
      if (how) { this.minds(foe, how, tick); }
    }
    this.flies();
  }
  private minds(foe: Body, how: Shoots, tick: number): void {
    const { nerves: { ground, say, whom } } = this, { least, most } = how, { at } = whom(foe);
    const far = HallSpace.far(foe.at, at), sees = far < most + 1 && this.seen(foe.at) && ground.clear(foe.at, at);
    const ready = this.ready.get(foe) ?? { from: 0 };
    this.ready.set(foe, ready);
    if (ready.until !== undefined) {
      foe.to = 'stays';
      if (tick >= ready.until) {
        this.ready.set(foe, { from: tick + how.waits * HallClock.ticks });
        this.shoots(foe, how);
      }
      return;
    }
    if (sees && tick >= ready.from) {
      ready.until = tick + Math.round(how.ready * HallClock.ticks);
      foe.to = 'stays';
      say({ kind: how.what === 'stone' ? 'whirls' : 'draws', who: foe.fighter.id });
      return;
    }
    foe.to = !sees ? undefined : far < least ? HallSpace.toward(foe.at, at, -2) : far < most ? 'stays' : undefined;
  }
  // Whether whoever plays sees it, and not its feet alone: nobody is shot at out of nowhere.
  private seen([x, y]: Place): boolean {
    const { player: { at }, sees } = this.nerves, [wide, tall] = sees(), { edge } = HallShooters;
    return Math.abs(x - at[0]) < wide - edge && Math.abs(y - at[1]) < tall - edge;
  }
  // Every second one is let go at where they will be.
  private shoots(by: Body, { what, past, pace, spells = [] }: Shoots): void {
    const { nerves: { soon } } = this, whom = this.nerves.whom(by), id = ++this.many;
    const at = soon(id % 2 ? 0 : Math.min(HallShooters.ahead, HallSpace.far(by.at, whom.at) / pace), whom);
    const off = HallSpace.far(by.at, at), far = off + past;
    const way: Place = [(at[0] - by.at[0]) / (off || 1), (at[1] - by.at[1]) / (off || 1)];
    const ability = spells[HallNames.number(by.fighter.id) % spells.length], spell = ability ? { ability } : {};
    this.shots.push({ id, by, at: by.at, way, left: far, ...spell });
    this.nerves.say({ kind: 'throws', stone: id, who: by.fighter.id, at: by.at, way, what, far, ...spell });
  }
  private flies(): void {
    const { nerves: { those, ground, say, stops: kept, hangs } } = this;
    for (const shot of this.shots) {
      const { ability, by: whose } = shot, from = shot.at;
      const by = Math.min(shot.left, HallShooters.of[shot.by.kind!]!.pace / HallClock.ticks);
      const at: Place = [from[0] + shot.way[0] * by, from[1] + shot.way[1] * by];
      const dies = ability && kept({ ability, by: whose.at, from, to: at, who: whose });
      if (dies) {
        shot.left = 0;
        say({ kind: 'dies', stone: shot.id, ability, from: whose.at, at: dies });
        continue;
      }
      const hung = ability ? undefined : hangs(whose, from, at);
      if (hung) {
        shot.left = 0;
        say({ kind: 'hangs', stone: shot.id, at: hung });
        continue;
      }
      const met = those().find(one => HallSpace.past(from, at, one.at) <= one.round + HallShooters.round);
      const stops = !!met || !HallSpace.goes(ground, from, at);
      [shot.at, shot.left] = [at, stops ? 0 : shot.left - by];
      if (shot.left > 1e-6) { continue; }
      // What does no harm to whoever it comes to falls at their feet.
      say({ kind: 'breaks', stone: shot.id, at: met ? met.at : stops ? from : at,
        in: met ? this.meets(shot, met) ? 'body' : 'floor' : stops ? 'wall' : 'floor' });
    }
    this.shots = this.shots.filter(s => s.left > 1e-6);
  }
  // What has come to somebody, who is no more by it if they are an image. Whether it did any harm.
  private meets({ by, ability }: Shot, met: Target): boolean {
    const { casts, strikes } = this.nerves;
    return ability && !met.image ? casts(by, ability) : strikes(by, met);
  }
  // All that is in the air, for whoever would be out of its way.
  get flying(): readonly Pick<Shot, 'at' | 'way'>[] { return this.shots; }
}
