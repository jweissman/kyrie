import type { Chance } from './chance';
import { FloorWear } from './floor-wear';
import { Furnisher } from './furnisher';
import type { AskedWay, FloorPlan, Made, PlanAsked, PlanDoor, PlanFixture, PlanLeaving, PlanWay } from './plan-types';
import { RoomSetter } from './room-setter';
import type { UseBook } from './use-book';
import { WayEnds } from './way-ends';
import { WayFinder } from './way-finder';

// A floor as it is laid: first the rooms there from the beginning, their corridors, stairs and furniture; then, a time
// after another, what is hidden and what has been added since, about all that stands. So whatever comes later, what was
// laid before it is as it was.
export class FloorLaying {
  private static readonly stray: Record<Made, number> = { built: 0, cut: 0.5, cave: 2 };
  readonly ways: PlanWay[] = [];
  readonly doors: PlanDoor[] = [];
  readonly leaving: PlanLeaving[] = [];
  readonly wet = new Set<number>();
  fixtures: PlanFixture[] = [];
  // The squares of each room that are trodden: from the doors it had as it was laid.
  readonly trodden = new Set<number>();
  private readonly setter: RoomSetter;
  private readonly finder: WayFinder;
  private readonly ends: WayEnds;
  constructor(readonly asked: PlanAsked, readonly book: UseBook, readonly chance: Chance, between: number) {
    this.setter = new RoomSetter(asked, book, chance, between);
    this.setter.set(0, () => false);
    this.finder = new WayFinder(this.ground, this.rooms, chance, FloorLaying.stray[asked.made]);
    this.ends = new WayEnds(asked, { ground: this.ground, rooms: this.rooms, finder: this.finder, chance });
    this.lead(0);
  }
  get ground() { return this.setter.ground; }
  get rooms() { return this.setter.rooms; }
  // How much of the corridors laid so far goes over another, or lies hard against another or against a room.
  get amiss(): number { return this.ways.reduce((n, w) => n + w.over.length * 2, 0) + this.finder.hard(this.ways); }
  // The rest of a time, once its corridors are led.
  finish(later: number): void {
    const rooms = this.rooms.filter(r => this.asked.places.some(p => p.id === r.id && (p.later ?? 0) === later));
    for (const d of this.ends.doors(this.ways.filter(w => this.time(w.id) === later))) { this.doors.push(d); }
    const leaving = this.ends.leaving(later);
    for (const l of leaving) { this.leaving.push(l); }
    for (const s of FloorWear.wet(this, rooms)) { this.wet.add(s); }
    for (const s of FloorWear.trodden(this, rooms)) { this.trodden.add(s); }
    this.fixtures = [...Furnisher.cleared(this, this.fixtures), ...Furnisher.of(this, rooms)];
    const [all, kept] = [this.fixtures, this.fixtures.filter(f => f.of !== undefined)]
      .map(of => of.flatMap(f => this.ground.squares(f.at)));
    this.finder.furnish(all!, kept!);
  }
  add(later: number): void {
    this.setter.set(later, s => this.finder.isUsed(s));
    this.lead(later);
    this.finish(later);
  }
  private time(way: string): number { return this.asked.ways.find(w => w.id === way)!.later ?? 0; }
  // The short ones before the long.
  private lead(later: number): void {
    const number = new Map(this.rooms.map((r, i) => [r.id, i + 1])), far = this.far();
    const order = this.asked.ways.filter(w => (w.later ?? 0) === later)
      .sort((p, q) => far.get(p)! - far.get(q)! || (p.id < q.id ? -1 : 1));
    for (const w of order) {
      this.ways.push(WayEnds.asWay(w, this.finder.lead(number.get(w.a)!, number.get(w.b)!)));
    }
  }
  // How many cells each way goes.
  private far(): Map<AskedWay, number> {
    const at = new Map(this.asked.places.map(p => [p.id, p.at]));
    return new Map(this.asked.ways.map(w => {
      const [x, y] = at.get(w.a)!, [i, j] = at.get(w.b)!;
      return [w, Math.abs(x - i) + Math.abs(y - j)];
    }));
  }
  plan(): FloorPlan {
    const { ground, rooms, ways, doors, leaving, fixtures } = this;
    return { width: ground.width, height: ground.height, made: this.asked.made, from: ground.from, rooms, ways, doors,
      leaving, fixtures, floor: FloorWear.of(this) };
  }
}
