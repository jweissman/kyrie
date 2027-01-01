import { HallClock } from './hall-clock';
import { HallRules } from './hall-rules';
import { HallSpace } from './hall-space';
import type { Armed } from './hall-standing';
import { HallTips } from './hall-tips';
import type { Body, Place } from './hall-types';

// An arrow in the air: where, which way it goes, a length of one, how far it has yet to go, how many more it goes
// through, and whom it has passed or met. force: how much of a blow it is; back: it is on its way home; from: where it
// was let go; parted: it is a part of another, or has turned from a wall once.
interface Shaft { id: number; at: Place; way: Place; left: number; more: number; met: Set<Body>; force: number;
  from: Place; back?: true; parted?: true; turned?: true }
// One that comes down out of the air: where, and at which tick.
interface Falling { id: number; to: Place; lands: number }

// The arrows of whoever plays (DR-739, OR-14375), from where they leave the string to where they stick: straight on,
// and very fast, into the first who is in the way; or up, and down on a place. Each that comes to somebody is a blow
// with the bow by the rules; and one that the rules have miss goes on past.
export class HallBow {
  // In squares: how far one goes in a second, how wide of its way it meets somebody yet, how much about where it falls,
  // and how far whoever it strikes is put back.
  static readonly pace = 34;
  private static readonly is = { wide: 0.12, falls: 0.32, back: 0.5, down: 0.25 } as const;
  // Of the feathers (HallQuiver): from how far off an unheard arrow strikes twice; how far one that seeks sees, how far
  // round, and how much it turns in a tick; and how far the parts of one that parts go, and with how much of its force.
  private static readonly feathers = { unheard: 5.5, sees: 6, round: 0.7, turns: 0.16, parts: 5, force: 0.5 } as const;
  readonly tips: HallTips;
  private shafts: Shaft[] = [];
  private falling: Falling[] = [];
  private many = 0;
  constructor(private readonly around: Armed) { this.tips = new HallTips(around); }
  // On its way to somebody, it is so far to where it would be in the floor.
  shoots(way: Place, { far, more, on }: { far: number; more: number; on?: Body }): void {
    const { player: { at }, say } = this.around, id = ++this.many, { arrow } = this.tips;
    this.shafts.push({ id, at, way, left: far, more, met: new Set(), force: 1, from: at });
    say({ kind: 'shoots', shaft: id, at, way, far, arrow, ...on && { to: on.fighter.id, off: HallSpace.far(at, on.at) } });
  }
  // All of them up at once, each to come down at a place of its own, after so many seconds.
  arcs(all: readonly { to: Place; lasts: number }[], tick: number): void {
    const { player: { at }, say } = this.around;
    const up = all.map(one => ({ ...one, shaft: ++this.many }));
    for (const { shaft, to, lasts } of up) {
      this.falling.push({ id: shaft, to, lands: tick + Math.round(lasts * HallClock.ticks) });
    }
    say({ kind: 'arcs', at, all: up, arrow: this.tips.arrow });
  }
  on(tick: number): void {
    this.tips.on(tick);
    for (const shaft of [...this.shafts]) { this.flies(shaft); }
    this.shafts = this.shafts.filter(s => s.left > 1e-6);
    const down = this.falling.filter(f => f.lands <= tick);
    this.falling = this.falling.filter(f => f.lands > tick);
    for (const one of down) { this.falls(one); }
  }
  private flies(shaft: Shaft): void {
    if (this.tips.arrow.feathers === 'seeking') { this.seeks(shaft); }
    const { ground } = this.around, { id, at: from, way } = shaft, by = Math.min(shaft.left,
      HallBow.pace / HallClock.ticks);
    const end: Place = [from[0] + way[0] * by, from[1] + way[1] * by];
    const part = ground.clear(from, end) ? 1 : this.clears(from, end), to = HallBow.along(from, end, part);
    for (const foe of this.meets(shaft, to)) {
      shaft.met.add(foe);
      if (!this.hurts(foe, shaft)) { continue; }
      this.parts(shaft, foe);
      // It has gone in, and stays there; or is out on the other side.
      if (shaft.more-- > 0) { continue; }
      shaft.left = 0;
      this.stays(shaft, foe.at, foe);
      return;
    }
    [shaft.at, shaft.left] = [to, part < 1 ? 0 : shaft.left - by];
    if (shaft.left > 1e-6) { return; }
    if (shaft.back) { this.around.say({ kind: 'homes', shaft: id }); return; }
    if (part < 1 && this.glances(shaft)) { return; }
    this.stays(shaft, to, part < 1 ? 'wall' : 'floor');
  }
  // It is where it stays; but one that comes back is out again, and goes for the hand.
  private stays(shaft: Shaft, at: Place, on: Body | 'wall' | 'floor'): void {
    const { id } = shaft, { say, player } = this.around, body = typeof on === 'object', far = HallSpace.far(at, player.at);
    if (!body) { this.tips.comes(id, at); }
    if (this.tips.arrow.feathers === 'returning' && !shaft.back && !shaft.parted && far > 0.5) {
      Object.assign(shaft, { at, way: HallSpace.way(at, player.at), left: far, more: Infinity, back: true,
        met: new Set(body ? [on] : []), force: HallBow.feathers.force });
      this.bends(shaft);
      return;
    }
    say({ kind: 'sticks', shaft: id, at, in: body ? 'body' : on, ...body && { who: on.fighter.id } });
  }
  private bends({ id: shaft, at, way, left: far }: Shaft): void { this.around.say({ kind: 'bends', shaft, at, way, far }); }
  // With wind in it one turns from a wall once, toward the nearest whom it can come to from there.
  private glances(shaft: Shaft): boolean {
    if (this.tips.arrow.shaft !== 'air' || shaft.turned) { return false; }
    const back = HallSpace.toward(shaft.at, shaft.from, 0.1), { reach } = HallBow, foe = this.nearest(back, reach);
    Object.assign(shaft, { turned: true });
    if (!foe) { return false; }
    Object.assign(shaft, { at: back, way: HallSpace.way(back, foe.at), left: reach });
    this.bends(shaft);
    return true;
  }
  // How far one goes that has turned.
  private static readonly reach = 7;
  private nearest(at: Place, far: number, not?: ReadonlySet<Body>): Body | undefined {
    const { foes, ground } = this.around;
    return HallSpace.nearest(at, foes().filter(f => !not?.has(f) && HallRules.up(f.fighter)
      && ground.clear(at, f.at)), far);
  }
  // A little toward whoever is the least out of its way.
  private seeks(shaft: Shaft): void {
    const { at, way: [x, y], met } = shaft, { sees, round, turns } = HallBow.feathers;
    const all = this.around.foes().filter(f => !met.has(f) && HallSpace.far(f.at, at) < sees)
      .map(({ at: [a, b] }) => Math.atan2(x * (b - at[1]) - y * (a - at[0]), x * (a - at[0]) + y * (b - at[1])))
      .filter(t => Math.abs(t) < round).sort((a, b) => Math.abs(a) - Math.abs(b));
    const by = Math.max(-turns, Math.min(turns, all[0] ?? 0));
    if (Math.abs(by) < 0.01) { return; }
    shaft.way = [x * Math.cos(by) - y * Math.sin(by), x * Math.sin(by) + y * Math.cos(by)];
    this.bends(shaft);
  }
  // Two lesser ones go on from whoever it struck, each to another.
  private parts(shaft: Shaft, foe: Body): void {
    const { tips: { arrow }, around: { say } } = this, { parts: far, force } = HallBow.feathers, { at } = foe;
    if (arrow.feathers !== 'parting' || shaft.parted) { return; }
    const met = new Set([...shaft.met]);
    for (let i = 0; i < 2; i++) {
      const on = this.nearest(at, far, met);
      if (!on) { return; }
      met.add(on);
      const id = ++this.many, way = HallSpace.way(at, on.at);
      this.shafts.push({ id, at, way, left: far, more: 0, met: new Set([foe]), force, from: at, parted: true });
      say({ kind: 'shoots', shaft: id, at, way, far, arrow, to: on.fighter.id, off: HallSpace.far(at, on.at),
        from: foe.fighter.id });
    }
  }
  // How much of its way is clear, to a hair's breadth.
  private clears(from: Place, end: Place): number {
    let [clear, shut] = [0, 1];
    for (let i = 0; i < 6; i++) {
      const half = (clear + shut) / 2;
      if (this.around.ground.clear(from, HallBow.along(from, end, half))) { clear = half; } else { shut = half; }
    }
    return clear;
  }
  private static along([x, y]: Place, [a, b]: Place, part: number): Place {
    return [x + (a - x) * part, y + (b - y) * part];
  }
  // Those it comes to on a length of its way, the nearest first.
  private meets({ at, met }: Shaft, to: Place): Body[] {
    return this.around.foes().filter(f => !met.has(f) && HallSpace.past(at, to, f.at) <= f.round + HallBow.is.wide)
      .sort((a, b) => HallSpace.far(a.at, at) - HallSpace.far(b.at, at));
  }
  // Into the nearest to where it comes down, if anybody is there; or the floor.
  private falls({ id, to }: Falling): void {
    const { falls: wide, down: back } = HallBow.is, { foes, say, player } = this.around;
    const near = foes().map(f => ({ f, off: HallSpace.far(f.at, to) - f.round })).filter(({ off }) => off < wide);
    const foe = near.sort((a, b) => a.off - b.off)[0]?.f;
    const { at } = player, one: Shaft = { id, at: to, way: HallSpace.way(at, to), left: 0, more: 0, met: new Set(),
      force: 1, from: at };
    const hurt = !!foe && this.hurts(foe, one, back);
    if (!hurt) { this.tips.comes(id, to); }
    say({ kind: 'sticks', shaft: id, at: hurt ? foe.at : to, in: hurt ? 'body' : 'floor',
      ...hurt && { who: foe.fighter.id } });
  }
  // An arrow that nobody heard, from far off, is two.
  private hurts(foe: Body, { id, way, force, from, back: home }: Shaft, back = HallBow.is.back): boolean {
    const { fighter, fighter: { hp } } = foe, { tips, tips: { arrow: { feathers } } } = this;
    const when = `${id}${home ? ':home' : ''}:${fighter.id}`, far = HallSpace.far(from, foe.at);
    const times = feathers === 'owl' && far > HallBow.feathers.unheard ? 2 : 1;
    for (let i = 0; i < times && HallRules.up(fighter); i++) {
      this.around.strikes(foe, { when: `arrow:${when}${i ? ':again' : ''}`, way, back, force, with: 'arrow' });
    }
    if (fighter.hp >= hp) { return false; }
    tips.strikes({ shaft: id, foe, way, when });
    return true;
  }
}
