import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Body, Bolt, Happening, Place, Signature } from './hall-types';
import { HallWave } from './hall-wave';

// What it asks of the shots: a name for a bolt; whom one can come down on, from a place and no further off than so
// many squares, the nearest first; to be told; to have the rules settle what the ring does to somebody; to have a
// missile come to somebody, with whatever its charm does then; and that the ring has come to a place.
interface Shots { names(): number; near(at: Place, reach: number): readonly Body[]; say(what: Happening): void;
  strikes(bolt: Bolt, foe: Body): void; comes(bolt: Bolt, foe: Body): void; breaks(at: Place, far: number): void }
interface Ring { at: Place; of: Signature; since: number; met: Set<Body> }
// A missile over the crowd: how many ticks it is until it turns down, and then until it comes to somebody (on).
interface Dart { bolt: number; on: Body; turns: number; lands: number; of: Signature; at: Place }

// The signature as it goes (OR-14388, DR-743): a ring of force runs out over the floor, and harms and throws each of
// them as it passes them. And as many missiles as there are foes in reach go up from one's hand together, hang there a
// moment, and come down, each on one of them, nearly at once. With nobody in reach there are none.
export class HallNova {
  // How long they go up, hang and come down, and how long it is from the first that strikes to the last, in seconds.
  static readonly times = { lifts: 0.3, hangs: 0.17, falls: 0.24, all: 0.14 } as const;
  // How much longer one takes whose foe has fallen, to come to another.
  private static readonly again = 0.12;
  private rings: Ring[] = [];
  private darts: Dart[] = [];
  // Whom one has struck in this tick.
  private readonly struck = new Set<Body>();
  constructor(private readonly shots: Shots) {}
  private static ticks(seconds: number): number { return Math.round(seconds * HallClock.ticks); }
  signed(of: Signature, at: Place): void {
    const { shots, shots: { say } } = this, { lifts, hangs, falls, all } = HallNova.times;
    this.rings.push({ at, of, since: 0, met: new Set() });
    const near = shots.near(at, of.reach).slice(0, of.many), turns = HallNova.ticks(lifts + hangs);
    const darts = near.map((on, i): Dart => ({ bolt: shots.names(), on, turns, of, at,
      lands: turns + HallNova.ticks(falls + all * i / near.length) }));
    if (!darts.length) { return; }
    for (const d of darts) { this.darts.push(d); }
    say({ kind: 'soars', at, lasts: lifts, bolts: darts.map(({ bolt, on }) => ({ bolt, on: on.fighter.id })) });
  }
  on(): void {
    for (const ring of this.rings) { this.runs(ring); }
    this.rings = this.rings.filter(r => r.since < HallWave.is.lasts * HallClock.ticks);
    const turning = this.darts.filter(d => --d.turns === 0);
    if (turning.length) { this.turns(turning); }
    this.struck.clear();
    for (const d of this.darts) { d.lands--; if (d.turns <= 0) { this.falls(d); } }
    this.darts = this.darts.filter(d => d.lands > 0);
  }
  // The ring is a tick further out, and meets whoever it has come to since the last.
  private runs(ring: Ring): void {
    const { shots } = this, { at, of, met } = ring;
    const wide = HallWave.wide(++ring.since / (HallWave.is.lasts * HallClock.ticks));
    shots.breaks(at, wide);
    for (const foe of shots.near(at, HallWave.is.far)) {
      const off: Place = [foe.at[0] - at[0], foe.at[1] - at[1]];
      if (met.has(foe) || HallWave.to(off) - foe.round > wide) { continue; }
      met.add(foe);
      const bolt = shots.names();
      shots.say({ kind: 'passes', bolt, on: foe.fighter.id, at: foe.at });
      shots.strikes({ ...HallNova.bolt(bolt, of, foe.at), times: 1, back: of.back, toward: HallSpace.way(at, foe.at) },
        foe);
    }
  }
  private static bolt(id: number, { ability, times }: Signature, at: Place): Bolt {
    return { id, ability, at, left: 0, pace: 0, times };
  }
  // They turn down, each on one of those who stand yet. Where the ring has left fewer than there are missiles, each of
  // the others goes with one that is on its way already, to whoever will have the most left.
  private turns(darts: readonly Dart[]): void {
    const { at, of } = darts[0]!, near = this.shots.near(at, of.reach), spoken = new Set(darts.map(d => d.on));
    const spare = near.filter(f => !spoken.has(f)), left = new Map(near.map(f => [f, f.fighter.hp]));
    const first = new Map<Body, Dart>();
    for (const d of darts) {
      const on = near.includes(d.on) ? d.on : spare.shift() ?? HallNova.most(left);
      if (!on) { continue; }
      d.lands = (first.get(on) ?? d).lands;
      first.set(on, first.get(on) ?? d);
      left.set(on, left.get(on)! - HallNova.each * (of.times ?? 1));
      this.down(d, on);
    }
  }
  // About so much harm is in each bolt of one.
  private static readonly each = 3.5;
  private static most(left: ReadonlyMap<Body, number>): Body | undefined {
    return [...left].reduce<[Body?, number?]>((a, b) => a[1] === undefined || b[1] > a[1] ? b : a, [])[0];
  }
  private down(d: Dart, on: Body): void {
    d.on = on;
    this.shots.say({ kind: 'dives', bolt: d.bolt, on: on.fighter.id, lasts: d.lands / HallClock.ticks });
  }
  // One whose foe has fallen before it came goes for whoever is nearest to where they were.
  private falls(d: Dart): void {
    const { shots } = this, { at, of: { reach }, on } = d, near = shots.near(at, reach);
    // Two that come together both strike, though the first has felled them.
    if (!near.includes(on) && !this.struck.has(on)) {
      const next = [...near].sort((a, b) => HallSpace.far(a.at, on.at) - HallSpace.far(b.at, on.at))[0];
      if (!next) { d.lands = 0; shots.say({ kind: 'stopped', bolt: d.bolt, by: 'nobody', at: on.at }); return; }
      d.lands = Math.max(d.lands, HallNova.ticks(HallNova.again));
      this.down(d, next);
    }
    if (d.lands <= 0) {
      this.struck.add(d.on);
      shots.comes(HallNova.bolt(d.bolt, d.of, d.on.at), d.on);
    }
  }
}
