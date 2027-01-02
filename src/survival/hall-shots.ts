import { Charms, type Cast } from '../rules/charms';
import { HallCast } from './hall-cast';
import { HallClock } from './hall-clock';
import { HallLying } from './hall-lying';
import { HallNova, type Novas } from './hall-nova';
import { HallParts } from './hall-parts';
import { HallRules } from './hall-rules';
import { HallSpace } from './hall-space';
import { HallVolley } from './hall-volley';
import type { Body, Bolt, Ground, Happening, Place, Signature, Signed, Slot } from './hall-types';

// What the shots ask of the fight: whoever plays, and whether they can do anything; from where a spell goes off, and
// from where only one bolt of it does (lesser); the foes there are now; to be told; and to have the rules settle a
// bolt that has come to somebody; and of the signature, what stands in its place, and what its sphere does.
interface Fight { player: Body; able(): boolean; casters(): readonly Place[]; lesser(): readonly Place[];
  foes(): readonly Body[];
  say(what: Happening): void;
  lands(bolt: Bolt, foe: Body): void; breaks(at: Place, far: number): void; signs(): Signed;
  nova: Pick<Novas, 'strikes' | 'chills' | 'throws' | 'draws'> }

// The spells of whoever plays (DR-683): those that go off by themselves, at the nearest foe that is seen and is in
// reach; the signature, let go by the hand toward a place; and every bolt of theirs in the air.
export class HallShots {
  bolts: Bolt[] = [];
  // How far is seen each way from whoever plays, in squares: all there is, until a page says how much it shows.
  sees: Place = [Infinity, Infinity];
  // The tick at which each slot can go off again.
  private readonly ready: number[];
  private many = 0;
  private readonly nova: HallNova;
  private readonly volley: HallVolley;
  private readonly lying: HallLying;
  // How much further than its reach a thing will fly after somebody who goes away from it; and how wide a bolt is.
  private static readonly after = 1.25;
  private static readonly round = 0.15;
  constructor(private readonly fight: Fight, private readonly ground: Ground, private readonly slots: readonly Slot[],
    private readonly signature?: Signature) {
    this.ready = slots.map(() => 0);
    this.lying = new HallLying(fight);
    this.nova = new HallNova({ names: this.names.bind(this), near: this.near.bind(this),
      about: this.about.bind(this), say: fight.say,
      breaks: fight.breaks, ...fight.nova });
    this.volley = new HallVolley({ at: this.at.bind(this), near: this.near.bind(this), looses: this.each.bind(this),
      draws: this.nova.drawn.bind(this.nova) });
  }
  // Each slot that is ready goes off, if there is anybody to go off at. It waits for somebody, and is not wasted.
  casts(tick: number): void {
    if (!this.fight.able()) { return; }
    for (const [n, slot] of this.slots.entries()) {
      if (tick < this.ready[n]!) { continue; }
      const all = [...this.fight.casters().map(at => ({ at, foes: this.aimed(at, slot) })),
        ...this.fight.lesser().map(at => ({ at, foes: this.aimed(at, { ...slot, many: 1 }) }))];
      if (!all.some(a => a.foes.length)) { continue; }
      this.ready[n] = tick + Math.round(slot.every * HallClock.ticks);
      for (const { at, foes } of all) {
        for (const foe of foes) { this.looses(slot, { at, to: foe.fighter.id, left: slot.reach * HallShots.after }); }
      }
    }
  }
  // The nearest, as many as it goes off at; and first those that nothing is on its way to yet.
  private aimed(at: Place, { reach, many = 1 }: Slot): readonly Body[] {
    const after = new Set(this.bolts.map(b => b.to)), out: Body[] = [];
    for (const fresh of [true, false]) {
      while (out.length < many) {
        const foe = this.nearest(at, reach, f => !out.includes(f) && !after.has(f.fighter.id) === fresh);
        if (!foe) { break; }
        out.push(foe);
      }
    }
    return out;
  }
  private at(): Place { return this.fight.player.at; }
  // One of many that go at once, which goes as any other of its kind.
  private each(slot: Signature, at: Place, to: Body): void {
    this.looses({ ...slot, times: 1, cast: this.slots.find(s => s.ability === slot.ability)?.cast ?? slot.cast },
      { at, to: to.fighter.id, left: slot.far * HallShots.after, all: true });
  }
  // A missile that a place other than the first lets go (HallOrbs, HallMissiles).
  // from: what it leaves, where that is neither a hand nor a foe.
  missile(at: Place, to: Body, cast: Cast, from?: string): void {
    const { flies: pace } = HallCast, far = HallShots.seen;
    this.looses({ ability: 'magic_missile', every: 1, reach: far, pace, times: 1, cast },
      { at, to: to.fighter.id, left: far * HallShots.after, all: true }, from);
  }
  private static readonly seen = 12;
  // The signature, from where whoever plays stands, by the spell that is in its place.
  signed(): boolean {
    const { signature, fight: { player: { at } } } = this;
    if (!signature || !this.fight.able()) { return false; }
    this.fight.say({ kind: 'signs', at });
    const { spell, sphere, skins, large } = this.fight.signs();
    if (sphere) { this.nova.signed({ ...signature, ability: spell, far: signature.far * large }, at, skins); } else {
      this.volley.signed(signature, skins);
    }
    return true;
  }
  private names(): number { return ++this.many; }
  // Those who are seen from there, and are in reach.
  private near(at: Place, reach: number): readonly Body[] {
    return this.about(at, reach).filter(f => this.seen(f.at) && this.ground.clear(at, f.at))
      .sort((a, b) => HallSpace.far(at, a.at) - HallSpace.far(at, b.at));
  }
  // Whoever is up and no further off, behind a pillar or not.
  private about(at: Place, reach: number): readonly Body[] {
    return this.fight.foes().filter(f => HallRules.up(f.fighter) && HallSpace.far(at, f.at) <= reach);
  }
  // What is grafted on a spell, and the charm in the socket of its slot, which springs on to so many others.
  private looses({ ability, pace, through, back, times, wide, cast }: Slot,
    where: Pick<Bolt, 'at' | 'to' | 'toward' | 'left' | 'all'>, from?: string): void {
    const { player: { fighter: { shots } } } = this.fight, charm = shots?.[ability], springs = charm?.springs;
    this.sends({ ability, pace: pace / HallClock.ticks, ...where, times, wide,
      back: HallShots.sum(back, charm?.back), through: HallShots.sum(through, charm?.through),
      on: [...cast?.on ?? [], ...springs ? [{ does: 'springs' as const, many: springs }] : []], force: cast?.force,
      ...cast && cast.large > 1 && { burst: HallLying.bursts * (cast.large - 1) },
      ...cast?.stays && { staying: cast.stays / 2 } }, from);
  }
  private static sum(a = 0, b = 0): number | undefined { return a + b || undefined; }
  private sends(bolt: Omit<Bolt, 'id'>, from?: string): void {
    if (this.bolts.length >= HallShots.most) { return; }
    const id = ++this.many, { ability, at, to, toward } = bolt, { at: own, fighter } = this.fight.player;
    this.bolts.push({ ...bolt, id });
    this.fight.say({ kind: 'looses', bolt: id, ability, by: from || at === own ? fighter.id : 'double', at,
      ...to === undefined ? { toward } : { to }, ...from ? { from } : bolt.all && { all: true },
      parts: HallParts.of(bolt, HallCast.flies / HallClock.ticks) });
  }
  // The most that are in the air at once.
  private static readonly most = 120;
  // What one that has come to somebody does next (Charms.next): it goes on to so many of the nearest others, each with
  // less force, and where there are not so many others it flies aside of its way; and one that went after somebody goes
  // on, straight, through as many more as it can.
  private goesOn({ id: _, met = [], ...bolt }: Bolt, foe: Body, way: Place): void {
    const { beyond, leaps, wide } = HallShots.on, met_ = [...met, foe.fighter.id];
    const next = Charms.next(bolt.on ?? [], bolt.force ?? 1), on = { ...bolt, at: foe.at, met: met_, on: [] };
    const others = next ? this.others(foe, met_, next.many) : [];
    for (let n = 0; next && n < next.many; n++) {
      const other = others[n], goes = { ...on, through: undefined, on: next.on, force: next.force, left: leaps * 1.5 };
      if (other) { this.sends({ ...goes, toward: undefined, to: other.fighter.id }, foe.fighter.id); continue; }
      if (next.does === 'springs') { break; }
      const turn = Math.atan2(way[1], way[0]) + (n - (next.many - 1) / 2) * 1.2;
      this.sends({ ...goes, to: undefined, toward: [Math.cos(turn), Math.sin(turn)], left: leaps }, foe.fighter.id);
    }
    if (bolt.through && bolt.to) {
      this.sends({ ...on, to: undefined, toward: way, left: beyond, wide, through: bolt.through - 1 || undefined },
        foe.fighter.id);
    }
  }
  private others({ at, fighter: { id } }: Body, met: readonly string[], many: number): readonly Body[] {
    const out: Body[] = [];
    while (out.length < many) {
      const next = this.nearest(at, HallShots.on.leaps, f => f.fighter.id !== id && !met.includes(f.fighter.id)
        && !out.includes(f));
      if (!next) { break; }
      out.push(next);
    }
    return out;
  }
  // How far on past somebody one goes, and how far aside of its way it meets the next; and how far off one leaps to.
  private static readonly on = { beyond: 6, wide: 0.5, leaps: 5 } as const;
  private seen([x, y]: Place): boolean {
    const { sees: [wide, tall], fight: { player: { at } } } = this;
    return Math.abs(x - at[0]) <= wide && Math.abs(y - at[1]) <= tall;
  }
  // The nearest foe that is seen from a place, no further off than so many squares, of those that are asked for.
  nearest(at: Place, reach: number, of?: (foe: Body) => boolean): Body | undefined {
    let best: Body | undefined, least = reach;
    for (const foe of this.fight.foes()) {
      const far = HallSpace.far(at, foe.at) - Math.max(0, foe.round - 0.5);
      if ((best ? far < least : far <= least) && (!of || of(foe)) && this.seen(foe.at)
        && this.ground.clear(at, foe.at)) {
        [best, least] = [foe, far];
      }
    }
    return best;
  }
  flies(): void {
    this.nova.on();
    this.volley.on();
    this.lying.on();
    for (const bolt of this.bolts) { if (bolt.toward) { this.straight(bolt, bolt.toward); } else { this.follows(bolt);
      } }
    this.bolts = this.bolts.filter(b => b.left > 0);
  }
  // It goes after the one it was loosed at, whichever way they go, and is stopped by a wall.
  private follows(bolt: Bolt): void {
    const foe = this.fight.foes().find(f => f.fighter.id === bolt.to);
    if (!foe) { this.stops(bolt, 'nobody'); return; }
    const far = HallSpace.far(bolt.at, foe.at), by = Math.min(bolt.pace, far);
    const way: Place = far ? [(foe.at[0] - bolt.at[0]) / far, (foe.at[1] - bolt.at[1]) / far] : [1, 0];
    if (!this.goes(bolt, HallSpace.toward(bolt.at, foe.at, by), by)) { return; }
    if (far - by <= foe.round) {
      this.lands(bolt, foe);
      this.goesOn(bolt, foe, way);
    } else if (bolt.left <= 0) { this.stops(bolt, 'reach'); }
  }
  // It goes straight on, to the first who is in its way, or through as many more as it goes through.
  private straight(bolt: Bolt, [x, y]: Place): void {
    const from = bolt.at, by = Math.min(bolt.pace, bolt.left);
    if (!this.goes(bolt, [from[0] + x * by, from[1] + y * by], by)) { return; }
    const met = this.fight.foes().filter(foe => !bolt.met?.includes(foe.fighter.id)
      && HallSpace.past(from, bolt.at, foe.at) <= foe.round + (bolt.wide ?? HallShots.round))
      .sort((a, b) => HallSpace.far(from, a.at) - HallSpace.far(from, b.at));
    for (const foe of met) {
      if (!bolt.through) { this.lands(bolt, foe); this.goesOn(bolt, foe, [x, y]); return; }
      bolt.through--;
      this.goesOn({ ...bolt, through: undefined }, foe, [x, y]);
      bolt.on = [];
      (bolt.met ??= []).push(foe.fighter.id);
      this.fight.say({ kind: 'passes', bolt: bolt.id, on: foe.fighter.id, at: foe.at });
      this.fight.lands(bolt, foe);
    }
    if (bolt.left <= 1e-6) { this.stops(bolt, 'reach'); }
  }
  // Whether it got as far as a place, and was stopped by nothing.
  private goes(bolt: Bolt, to: Place, by: number): boolean {
    if (!HallSpace.goes(this.ground, bolt.at, to)) { this.stops(bolt, 'wall'); return false; }
    [bolt.at, bolt.left] = [to, bolt.left - by];
    return true;
  }
  private stops(bolt: Bolt, by: 'wall' | 'reach' | 'nobody'): void {
    bolt.left = 0;
    this.fight.say({ kind: 'stopped', bolt: bolt.id, by, at: bolt.at });
  }
  private lands(bolt: Bolt, foe: Body): void {
    bolt.left = 0;
    this.fight.say({ kind: 'lands', bolt: bolt.id, on: foe.fighter.id, at: bolt.at });
    this.fight.lands(bolt, foe);
    this.lying.lands(bolt, foe);
  }
}
