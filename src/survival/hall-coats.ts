import { Coats, type Blast, type Blow, type Coat } from '../rules/coats';
import { HallClock } from './hall-clock';
import { HallCold } from './hall-cold';
import { HallSpace } from './hall-space';
import type { Body, Ground, Happening, Place, Poured } from './hall-types';

// What coats ask of the fight: its ground; who is there; to be told; to have the rules settle one that goes off, on
// whoever is near it, with the whole of its harm or a half; and that fire has come to a place, so far about it.
interface Near { ground: Ground; foes(): readonly Body[]; say(what: Happening): void;
  blasts(on: Body, blast: Blast, how: { with: string; when: string; half: boolean; from: Place }): void;
  fire(at: Place, far: number, by: string): void }
// One that has been set off: on whom, by what, and at which tick it goes.
interface Due { who: Body; coat: Coat; blast: Blast; by: string; tick: number }
interface Pool extends Poured { id: number; until: number; met: Map<string, number> }

// What lies on the foes of the hall and waits there (OR-14341, OR-14368): laid by one thing, worked further in by
// another, passed on, and set off by a third. What each is, and what sets it off, the rules know (Coats). The hall has
// where it happens: in a pool upon the floor; on whoever one that is thrown comes against; and from one to the next, as
// one that goes off sets off those beside it. Each goes off once, and so it always ends.
export class HallCoats {
  // How many ticks after it was set off one goes; and how many from one wetting to the next of whoever is in a pool.
  private static readonly is = { waits: 4, wets: HallClock.ticks } as const;
  // How much of its pace one keeps who goes through a pool.
  private static readonly slow = 0.6;
  // What a pool is seen as, and what it is numbered from, so that it is none of a spell's.
  private static readonly spilt = 'grease';
  private static readonly first = 1e6;
  private due: Due[] = [];
  pools: Pool[] = [];
  private wet = false;
  private many = 0;
  private tick = 0;
  constructor(private readonly near: Near) {}
  lays(foe: Body, coat: Coat, by = coat.from): void {
    const { fighter } = foe, was = Coats.on(fighter, coat.of), rimed = coat.of === 'rimed';
    const { laid, from } = Coats.lays(fighter, rimed ? { ...coat, laid: HallCold.takes(foe, coat.laid) } : coat);
    // How deep the cold is now, the hall says by itself (HallCold).
    if (laid > was && !rimed) { this.near.say({ kind: 'coats', who: foe.fighter.id, of: coat.of, laid, from, by }); }
  }
  // A harm has met one of them, by what it was struck with; a wound or a fire that goes on is no blow.
  meets(foe: Body, harm: string, by: string, how: Blow = {}): void {
    const { near, tick } = this, { id: who } = foe.fighter;
    for (const came of Coats.meets(foe.fighter, harm, by, how)) {
      const { coat, coat: { of, laid, from } } = came;
      if (came.blast) {
        this.due.push({ who: foe, coat, by, blast: came.blast, tick: tick + HallCoats.is.waits });
        continue;
      }
      // How deep the cold is now, the hall says by itself (HallCold).
      if (of === 'rimed') { continue; }
      near.say(came.does === 'lifts' ? { kind: 'lifts', who, of, by } : { kind: 'coats', who, of, laid, from, by });
    }
  }
  // One is thrown by something: what is brittle on them breaks, but for what that very thing has just laid.
  throws(foe: Body, by: string): void {
    const all = Coats.all(foe.fighter);
    if (all.length && !all.some(c => c.from === by || c.of === by)) { this.meets(foe, Coats.thrown, by); }
  }
  // Something of what lies on one comes off on another who has none of it.
  rubs({ fighter }: Body, on: Body, by: string): void {
    for (const c of Coats.carried(fighter)) { if (!Coats.on(on.fighter, c.of)) { this.lays(on, c, by); } }
  }
  pours(pool: Poured): void {
    const id = HallCoats.first + ++this.many, { lasts, at, far } = pool;
    this.pools.push({ ...pool, id, until: this.tick + lasts * HallClock.ticks, met: new Map() });
    this.near.say({ kind: 'casts', id, ability: HallCoats.spilt, at, far, lasts });
  }
  // Fire has come to a place: a pool that it reaches burns off, and all that lies on whoever is in it goes.
  burns(at: Place, far: number, by: string): void {
    for (const pool of this.pools.filter(p => HallSpace.far(p.at, at) < p.far + far)) {
      // One beside it may have burnt it off by now.
      if (!this.pools.includes(pool) || !Coats.kinds[pool.coat.of].sets.includes('fire')) { continue; }
      this.dries(pool, at);
      for (const foe of this.in(pool)) { this.lays(foe, pool.coat); this.meets(foe, 'fire', by); }
      this.near.fire(pool.at, pool.far, by);
    }
  }
  private in({ at, far }: Pool): Body[] {
    return this.near.foes().filter(f => HallSpace.far(f.at, at) - f.round / 2 <= far);
  }
  private dries(pool: Pool, burnt?: Place): void {
    this.pools = this.pools.filter(p => p !== pool);
    this.near.say({ kind: 'ceases', id: pool.id, ability: HallCoats.spilt, ...burnt && { burnt } });
  }
  on(tick: number): void {
    this.tick = tick;
    for (const foe of this.pools.length || this.wet ? this.near.foes() : []) { foe.stiff = undefined; }
    this.wet = this.pools.length > 0;
    for (const pool of [...this.pools]) { this.lies(pool); }
    const now = this.due.filter(d => d.tick <= tick);
    this.due = this.due.filter(d => d.tick > tick);
    for (const one of now) { this.goes(one); }
  }
  private lies(pool: Pool): void {
    const { tick } = this, { met, coat } = pool;
    if (tick >= pool.until) { this.dries(pool); return; }
    for (const foe of this.in(pool)) {
      const { id } = foe.fighter;
      foe.stiff = HallCoats.slow;
      if (tick < (met.get(id) ?? 0)) { continue; }
      met.set(id, tick + HallCoats.is.wets);
      this.lays(foe, coat);
    }
  }
  private goes({ who, coat: { of, laid, from }, blast, by, tick }: Due): void {
    const { near } = this, { at } = who, { far, harm } = blast;
    near.say({ kind: 'blasts', who: who.fighter.id, of, laid, from, by, at, far });
    for (const foe of [...near.foes()]) {
      if (foe !== who && (HallSpace.far(foe.at, at) - foe.round > far || !near.ground.clear(at, foe.at))) { continue; }
      near.blasts(foe, blast, { with: of, when: `${who.fighter.id}:${tick}`, half: foe !== who, from: at });
    }
    if (harm === 'fire') { near.fire(at, far, of); }
  }
}
