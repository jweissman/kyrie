import type { Point } from 'kyr-cartographer';
import { ArenaDraws } from '../arena-draws';
import { ArenaGround } from '../arena-ground';
import type { Arena } from '../arena-types';
import { FolkCrane } from './folk-crane';
import { FolkGait } from './folk-gait';
import type { Barrow, Hand, Someone } from './folk-hand';
import { FolkStock } from './folk-stock';
import { FolkTasks } from './folk-tasks';
import type { Act, Place, Soul, Stand, Step, Town } from './folk-types';
import { FolkWalks, type Him } from './folk-walks';
import { Works } from './works';

// The people of a town at their work, on all of its floors at once and seen or not (DR-721, DR-723), by ticks and by
// draws, so that the same key has the same day. Nobody has a route: each takes what waits for them, and every thing
// they carry is counted.
export class FolkLife {
  readonly all: readonly Someone[];
  readonly barrows: readonly Barrow[];
  readonly stock: FolkStock;
  readonly crane?: FolkCrane;
  private readonly some: Hand[] = [];
  private readonly walks: FolkWalks;
  private readonly tasks: FolkTasks;
  private tick = 0;
  // How many jars have been sealed, by which the tenth is told.
  private sealed = 0;
  constructor(readonly town: Town, grounds: Readonly<Record<string, ArenaGround>>, private readonly draws: ArenaDraws) {
    const { places, flights, souls, crane } = town;
    this.stock = new FolkStock(places);
    this.barrows = places.filter(p => p.role === 'cart')
      .map((place): Barrow => ({ ...FolkLife.still(place, FolkWalks.cart), place }));
    if (crane) { this.crane = new FolkCrane(crane, [this.lies(crane.from), this.lies(crane.to)]); }
    this.tasks = new FolkTasks(this.stock, this.some, this.barrows, this.crane);
    for (const soul of souls) { this.some.push(this.born(soul)); }
    for (const s of this.some) {
      const own = this.tasks.tread(s.soul.id);
      if (own) { [s.at, s.was, s.facing] = [own.at, own.at, own.facing]; }
    }
    this.all = this.some;
    const stands = places.filter(p => p.wide).map(p => ({ floor: p.floor, at: p.lies?.at ?? p.at, wide: p.wide! }));
    this.walks = new FolkWalks(grounds, flights, stands, this.some, this.barrows);
  }
  // On those of the arenas that are floors of theirs.
  static of(town: Town, arenas: readonly Arena[]): FolkLife {
    const floors = new Set(town.places.map(p => p.floor));
    return new FolkLife(town, Object.fromEntries(arenas.filter(a => floors.has(a.kind))
      .map(a => [a.kind, new ArenaGround(a)])), new ArenaDraws(`folk ${arenas[0]?.key}`));
  }
  private place(id: string): Place { return this.town.places.find(p => p.id === id)!; }
  private lies(id: string): Point { const { lies, at } = this.place(id); return lies?.at ?? at; }
  private static still({ floor, at, facing }: Stand, wide: number): Omit<Barrow, 'place'> {
    return { floor, at, was: at, facing, wide, going: [0, 0], gone: 0, before: 0, pace: 0, spin: 0, spun: 0 };
  }
  private born(soul: Soul): Hand {
    const post = this.place(soul.post), trade = FolkStock.trades[soul.trade]!;
    const at = trade.carts ? FolkTasks.behind(post) : post.keeper ?? post;
    return { ...FolkLife.still(at, FolkWalks.wide), soul, trade, post, up: 0, rose: 0, looks: 0, within: false,
      steps: [], has: 0, way: [], stuck: 0 };
  }
  // Those on a floor, or on a stair to it or from it, who can be seen there.
  on(floor: string): readonly Someone[] {
    return this.some.filter(s => !s.within && (s.floor === floor || s.to === floor));
  }
  // Everything there is, wherever it is: in a place, or in somebody's hands.
  get things(): number { return this.stock.total + this.some.reduce((sum, s) => sum + s.has, 0); }
  // What somebody is about, in a few words.
  about(id: string): string { return this.some.find(s => s.soul.id === id)?.steps[0]?.end ?? ''; }
  // Where a body that would be at a place on a floor is put by whoever stands there.
  out(floor: string, [x, y]: Point, wide: number): [number, number] {
    const at: [number, number] = [x, y];
    for (const o of [...this.some.filter(s => !s.within && !s.climbs), ...this.barrows]) {
      const [dx, dy] = [at[0] - o.at[0], at[1] - o.at[1]], far = Math.hypot(dx, dy), want = wide + o.wide;
      if (o.floor !== floor || far >= want || far < 1e-6) { continue; }
      [at[0], at[1]] = [o.at[0] + dx / far * want, o.at[1] + dy / far * want];
    }
    return at;
  }
  // A tick of them all. him: whoever is played, and on which floor.
  next(him?: Him): void {
    const each = 1 / FolkWalks.ticks, { crane } = this;
    this.tick++;
    this.stock.on(each);
    for (const b of this.barrows) { [b.was, b.before] = [b.at, b.gone]; }
    for (const s of this.some) {
      [s.was, s.before, s.rose] = [s.at, s.gone, s.up];
      this.does(s, each, him);
      this.heeds(s, him);
    }
    if (!crane) { return; }
    const walk = this.some.filter(s => s.does?.what === 'treads');
    crane.walkers = walk.length;
    crane.on(each);
    for (const s of walk) { s.gone += crane.gone - crane.before; }
  }
  private does(s: Hand, each: number, him?: Him): void {
    if (!s.steps.length) {
      s.steps = this.tasks.work(s) ?? this.tasks.rests(s, this.draws.of('rests', s.soul.id, this.tick));
    }
    const [step] = s.steps as [Step];
    // Whoever only rests leaves that for any work, and rises first if they sit.
    if (step.idle && !s.climbs && (this.tick + s.soul.n) % 8 === 0) {
      const work = this.tasks.work(s);
      if (work) { FolkLife.leaves(s, work); return; }
    }
    if (step.to) { this.comes(s, step, him); } else { this.at(s, step, { each, him }); }
  }
  private static leaves(s: Hand, work: Step[]): void {
    const { does } = s, rises = does ? Math.min(Works.settles.lasts, does.since, does.left) : 0;
    if (does?.what !== 'sits') { [s.steps, s.does] = [work, undefined]; return; }
    does.left = rises;
    s.steps = [{ end: work[0]!.end, does: 'sits', lasts: rises }, ...work];
  }
  private comes(s: Hand, { to }: Step, him?: Him): void {
    s.does = undefined;
    // One who is asked after may have gone on.
    const aim = s.asks && s.steps[1]?.act === 'asks' ? FolkLife.after(s, s.asks) : to!;
    if (this.walks.goes(s, aim, him)) { s.steps.shift(); FolkLife.answers(s); }
  }
  private static after(s: Hand, whom: Hand): Stand {
    const { aim } = s, far = aim ? Math.hypot(aim.at[0] - whom.at[0], aim.at[1] - whom.at[1]) : 9;
    return aim && far < 1.4 && far > 0.7 && aim.floor === whom.floor ? aim : FolkTasks.beside(whom, s);
  }
  // Whoever is asked stops and hears it.
  private static answers({ asks, steps: [step] }: Hand): void {
    if (!asks || step?.act !== 'asks' || asks.climbs || asks.takes) { return; }
    asks.steps.unshift({ end: 'to answer for it', does: asks.bears ? 'stands' : 'hears', lasts: step.lasts! });
    asks.does = undefined;
  }
  // At it, where they are, until it is done; and something comes of it.
  private at(s: Hand, step: Step, { each, him }: { each: number; him?: Him | undefined }): void {
    const { lasts = 1, stoops, does: what = 'stands' } = step, does = s.does ??= { what, since: 0, left: lasts };
    does.since += each;
    does.left -= each;
    s.within = !!step.indoors;
    if (step.idle && s.aim && what !== 'sits') { this.walks.yields(s, s.aim, him); } else { this.walks.stays(s, FolkLife.faces(s)); }
    if (stoops) { this.stoops(s, step, lasts); }
    if (does.left > 0) { return; }
    if (step.act && !stoops) { this.comesOf(s, step.act); }
    // One who goes on with the same has not left it.
    if (what === 'treads' && this.crane?.goes) { does.left = lasts; return; }
    s.steps.shift();
    [s.takes, s.within, s.does] = [undefined, false, undefined];
  }
  private static faces({ aim, asks, at: [x, y], steps: [step] }: Hand): number | undefined {
    return asks && step?.act === 'asks' ? Math.atan2(asks.at[1] - y, asks.at[0] - x) : aim?.facing;
  }
  // Down to it and up with it, or the other way: it is theirs, or no longer, as their hands are at the floor.
  private stoops(s: Hand, { stoops, act }: Step, lasts: number): void {
    const { job, does } = s, part = Math.min(1, does!.since / lasts), { holds } = Works.stoops;
    if (!job) { return; }
    s.takes = { what: job.load, part: stoops === 'takes' ? part : 1 - part };
    if (part >= holds && part - 1 / FolkWalks.ticks / lasts < holds) { this.comesOf(s, act!); }
  }
  // What comes of a thing that is done.
  private comesOf(s: Hand, act: Act): void {
    switch (act) {
      case 'lifts': this.lifts(s); return;
      case 'lays': this.stock.lays(s.job!); [s.job, s.has, s.bears] = [undefined, 0, undefined]; return;
      case 'hooks': this.hooks(s); return;
      case 'seals': this.seals(s); return;
      case 'takes hold': s.barrow = this.barrows.find(b => b.place === s.post)!; s.barrow.by = s; s.bears = 'cart'; return;
      case 'lets go': s.barrow!.by = undefined; [s.barrow, s.bears] = [undefined, undefined]; return;
      case 'unloads': this.unloads(s); return;
      case 'asks': s.asks = undefined; return;
    }
  }
  private lifts(s: Hand): void {
    s.has = this.stock.lifts(s.job!);
    if (s.has) { s.bears = s.job!.load; return; }
    // Somebody else has had it: there is nothing to go on with.
    [s.job, s.steps] = [undefined, s.steps.slice(0, 1)];
  }
  // The net goes up full; and it is emptied where it lands.
  private hooks({ trade }: Hand): void {
    const { crane, stock } = this, { net, to } = crane!.crane, many = trade.hooks === 'to' ? stock.has({ id: net }, 'jar') : 0;
    stock.put({ id: net }, 'jar', -many);
    stock.put({ id: to }, 'jar', many);
    crane!.off();
  }
  private seals({ trade, post }: Hand): void {
    const { from, to, every, tenth } = trade.seals!;
    this.sealed++;
    this.stock.put(post, from, -1);
    this.stock.put(post, this.sealed % every ? to : tenth, 1);
  }
  private unloads(s: Hand): void {
    const { good, to } = s.trade.carts!, many = this.stock.has(s.post, good);
    this.stock.put(s.post, good, -many);
    this.stock.put(this.town.places.find(p => p.role === to)!, good, many);
  }
  // Turned to whoever is played, when they come by, for a while, and then to what they were at.
  private heeds(s: Hand, him?: Him): void {
    const [dx, dy] = him ? [him.at[0] - s.at[0], him.at[1] - s.at[1]] : [0, 0], far = Math.hypot(dx, dy);
    const off = FolkGait.off(s, Math.atan2(dy, dx));
    const sees = him?.floor === s.floor && far < 4.5 && far > 0.1 && Math.abs(off) < 1.9
      && (this.tick / FolkWalks.ticks + this.draws.of('heeds', s.soul.id) * 7) % 7 < 4.5;
    s.looks += ((sees ? Math.max(-1, Math.min(1, off / 0.95)) : 0) - s.looks) * 0.12;
  }
}
