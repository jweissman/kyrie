import { HallClock } from './hall-clock';
import { HallSignature } from './hall-signature';
import { HallSpace } from './hall-space';
import type { Body, Bolt, Ground, Happening, Place, Signature, Slot } from './hall-types';

// What the shots ask of the fight: whoever plays, and whether they can do anything; the foes there are now; to be told;
// and to have the rules settle a bolt that has come to somebody.
interface Fight { player: Body; able(): boolean; foes(): readonly Body[]; say(what: Happening): void;
  lands(bolt: Bolt, foe: Body): void; flings(near: number, back: number): void }

// The spells of whoever plays (DR-683): those that go off by themselves, at the nearest foe that is seen and is in
// reach; the signature, let go by the hand toward a place; and every bolt of theirs in the air.
export class HallShots {
  bolts: Bolt[] = [];
  // How far is seen each way from whoever plays, in squares: all there is, until a page says how much it shows.
  sees: Place = [Infinity, Infinity];
  // The tick at which each slot can go off again.
  private readonly ready: number[];
  private many = 0;
  // How much further than its reach a thing will fly after somebody who goes away from it; and how wide a bolt is.
  private static readonly after = 1.25;
  private static readonly round = 0.15;
  constructor(private readonly fight: Fight, private readonly ground: Ground, private readonly slots: readonly Slot[],
    private readonly signature?: Signature) { this.ready = slots.map(() => 0); }
  // Each slot that is ready goes off, if there is anybody to go off at. It waits for somebody, and is not wasted.
  casts(tick: number): void {
    const { at } = this.fight.player;
    if (!this.fight.able()) { return; }
    for (const [n, slot] of this.slots.entries()) {
      const foes = tick >= this.ready[n]! ? this.aimed(at, slot) : [];
      if (!foes.length) { continue; }
      this.ready[n] = tick + Math.round(slot.every * HallClock.ticks);
      for (const foe of foes) { this.looses(slot, { to: foe.fighter.id, left: slot.reach * HallShots.after }); }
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
  // The signature, toward a place: its bolts spread to either side of that, or all round, and each goes straight on;
  // and whoever is at hand is thrown back.
  signed([x, y]: Place): void {
    const { signature, fight: { player: { at } } } = this;
    if (!signature || !this.fight.able()) { return; }
    const { many, spread, reach, back = 0 } = signature, gaps = spread < 6.28 ? many - 1 : many;
    const aim = Math.atan2(y - at[1], x - at[0]);
    this.fight.say({ kind: 'signs', at });
    this.fight.flings(HallSignature.near, back);
    for (let i = 0; i < many; i++) {
      const turn = aim + spread * (many > 1 ? i / gaps - 0.5 : 0);
      this.looses(signature, { toward: [Math.cos(turn), Math.sin(turn)], left: reach });
    }
  }
  private looses({ ability, pace, through, back, times, wide }: Slot,
    where: Pick<Bolt, 'to' | 'toward' | 'left'>): void {
    const { player: { at, fighter: { shots } } } = this.fight, charm = shots?.[ability];
    this.sends({ ability, at, pace: pace / HallClock.ticks, ...where, times, wide,
      back: HallShots.sum(back, charm?.back), through: HallShots.sum(through, charm?.through),
      springs: charm?.springs });
  }
  private static sum(a = 0, b = 0): number | undefined { return a + b || undefined; }
  private sends(bolt: Omit<Bolt, 'id'>, from?: Body): void {
    const id = ++this.many, { ability, at, to, toward } = bolt;
    this.bolts.push({ ...bolt, id });
    this.fight.say({ kind: 'looses', bolt: id, ability, by: this.fight.player.fighter.id, at,
      ...to === undefined ? { toward } : { to }, ...from && { from: from.fighter.id } });
  }
  // What a charm has one do that has harmed somebody (Shots): it leaps to so many of the nearest others, each leap with
  // half the harm; and one that went after somebody goes on, straight, through as many more as it can.
  private goesOn({ id: _, met = [], ...bolt }: Bolt, foe: Body, way: Place): void {
    const { beyond, leaps, wide } = HallShots.on, met_ = [...met, foe.fighter.id];
    const on = { ...bolt, at: foe.at, met: met_, springs: undefined };
    for (const next of this.others(foe, met_, bolt.springs ?? 0)) {
      this.sends({ ...on, through: undefined, half: true, toward: undefined, to: next.fighter.id, left: leaps * 1.5 },
        foe);
    }
    if (bolt.through && bolt.to) {
      this.sends({ ...on, to: undefined, toward: way, left: beyond, wide, through: bolt.through - 1 || undefined },
        foe);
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
      bolt.springs = undefined;
      (bolt.met ??= []).push(foe.fighter.id);
      this.fight.say({ kind: 'passes', bolt: bolt.id, on: foe.fighter.id, at: foe.at });
      this.fight.lands(bolt, foe);
    }
    if (bolt.left <= 1e-6) { this.stops(bolt, 'reach'); }
  }
  // Whether it got as far as a place, and was stopped by nothing.
  private goes(bolt: Bolt, to: Place, by: number): boolean {
    if (!this.ground.clear(bolt.at, to)) { this.stops(bolt, 'wall'); return false; }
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
  }
}
