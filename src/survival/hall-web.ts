import type { Cast } from '../rules/charms';
import { HallAim } from './hall-aim';
import { HallClock } from './hall-clock';
import { HallRested } from './hall-rested';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body, Place } from './hall-types';

// One web: its number; where the middle of it is; until which tick it stays, and from which it burns, if it does by
// itself; and whoever is in it.
interface Spun { id: number; at: Place; far: number; until: number; burns?: number; held: Set<string> }

// Web in a slot: spun behind whoever plays as they go, or toward the nearest while they stand, and it stays there. It
// holds whoever fails to spring clear of it, and slows all others, whoever plays among them; and fire burns it, and
// them in it. answering: it is spun as somebody strikes whoever plays, over where the blow came from, and not
// before; trails: small ones are left all along their way (DR-758).
//
// One that is forked is two lesser ones, the second over whoever the first is not; one that returns draws all who are
// near along the floor into it, as it is spun; and one with an echo takes fire a little after, by itself.
export class HallWeb extends HallRested implements Stands {
  readonly ability = 'web';
  // The books' twenty feet about its middle, in squares.
  static readonly far = 4;
  // How far off its edge is from whoever spins it at the most, and at the least; for how many it waits; how many
  // seconds one stays; and how many to the next. The same of one on whoever strikes, who is in it and whoever they
  // strike is not; and of the small ones.
  private static readonly is = { far: this.far, off: 3.2, near: 0.6, least: 3, lasts: 24, every: 8 } as const;
  private static readonly answer = { off: 0.3, least: 1, lasts: 12 } as const;
  // near: how near somebody must be that any is left.
  private static readonly trail = { far: 1.6, off: 0.4, least: 0, lasts: 7, every: 1.6, near: 7 } as const;
  // How much of its pace one keeps who has sprung clear, and is in it still.
  private static readonly slow = 0.5;
  // lesser: how large each of two is, as part of one; reach: how far off the second is thrown. draws: how far past its
  // edge it draws them in from. burns: after how many seconds it takes fire.
  private static readonly grafts = { lesser: 0.7, reach: 12, draws: 3, burns: 2.5 } as const;
  all: Spun[] = [];
  private many = 0;
  constructor(private readonly around: Around, private readonly cast: Cast, private readonly trails = false) {
    super();
  }
  private in({ at, far }: Pick<Spun, 'at' | 'far'>, body: Body): boolean {
    return HallSpace.far(body.at, at) <= far && this.around.ground.clear(at, body.at);
  }
  on(tick: number): void {
    const { around, around: { player } } = this;
    for (const web of this.all) {
      if (tick >= web.until) { this.goes(web); } else if (tick >= (web.burns ?? Infinity)) { around.fire(web.at, 0); }
    }
    if (this.due(tick)) { this.spins(tick); }
    player.slow = this.all.some(web => this.in(web, player)) ? HallWeb.slow : undefined;
    for (const foe of around.foes()) { foe.slow = undefined; }
    for (const web of this.all) { this.holds(web); }
  }
  private holds(web: Spun): void {
    const { around } = this, { id, held } = web;
    for (const foe of around.foes()) {
      const { fighter: { id: who } } = foe, inside = this.in(web, foe);
      if (!inside) { if (held.delete(who)) { HallWeb.free(foe); } continue; }
      if (!held.has(who)) {
        held.add(who);
        around.falls(this.ability, foe, { when: String(id) });
      }
      foe.slow = HallWeb.has(foe) ? 0 : HallWeb.slow;
    }
  }
  private spins(tick: number): void {
    const { around, around: { player: { at: own }, ground }, by, trails } = this, [x, y] = own;
    const is = { ...HallWeb.is, ...by && HallWeb.answer, ...trails && HallWeb.trail };
    const { off, every, least } = is;
    const far = is.far * (this.two ? HallWeb.grafts.lesser : 1);
    const [dx, dy] = by ? HallSpace.way(own, by.at) : around.back();
    const free = around.foes().filter(f => f.slow === undefined);
    const all = (by || trails ? [off] : [off, (off + HallWeb.is.near) / 2, HallWeb.is.near]).map(edge => {
      const at = ground.stood([x + dx * (far + edge), y + dy * (far + edge)], 0.3);
      const clear = ground.clear(own, at);
      return { at, many: clear ? HallAim.many(free.filter(this.in.bind(this, { at, far }))) : -1 };
    });
    // Where the most of them are whom it would reach, and of those alike the furthest off; and never past a wall.
    const { at, many } = all.reduce((a, b) => b.many > a.many ? b : a);
    if (many < least) { return; }
    if (trails && (this.all.some(w => HallSpace.far(w.at, at) < far * 1.5)
      || !around.foes().some(f => HallSpace.far(f.at, own) < HallWeb.trail.near))) { return; }
    this.gone(tick, every);
    this.hung(tick, at, { far, lasts: is.lasts });
    const other = this.two && new HallAim(around).thickest(free.filter(f => HallSpace.far(f.at, at) > far
      && HallSpace.far(f.at, own) <= HallWeb.grafts.reach && ground.clear(own, f.at)), far);
    if (other) { this.hung(tick, ground.stood(other.at, 0.3), { far, lasts: is.lasts }); }
  }
  private get two(): boolean { return this.cast.many > 1 && !this.trails; }
  private hung(tick: number, at: Place, { far, lasts }: { far: number; lasts: number }): void {
    const { around, cast: { again, path } } = this, { ticks } = HallClock, { burns, draws } = HallWeb.grafts;
    const web: Spun = { id: ++this.many, at, far, until: tick + lasts * ticks, held: new Set<string>(),
      ...again && { burns: tick + burns * ticks } };
    this.all.push(web);
    around.say({ kind: 'spins', web: web.id, at, far, lasts });
    if (path !== 'returns') { return; }
    for (const foe of around.foes()) {
      const gap = HallSpace.far(foe.at, at);
      if (gap < 1 || gap > far + draws || !around.ground.clear(at, foe.at)) { continue; }
      around.slips(foe, HallSpace.way(foe.at, at), gap - 0.5);
    }
  }
  private goes(web: Spun, from?: Place): void {
    for (const foe of this.around.foes()) { if (web.held.has(foe.fighter.id)) { HallWeb.free(foe); } }
    this.all = this.all.filter(w => w !== web);
    this.around.say({ kind: 'frays', web: web.id, burnt: !!from, ...from && { from } });
  }
  // Whether a web has a hold on one.
  static has({ fighter: { statuses } }: Body): boolean { return statuses.some(s => s.id === 'entangled'); }
  private static free(foe: Body): void {
    foe.slow = undefined;
    foe.fighter.statuses = foe.fighter.statuses.filter(s => s.id !== 'entangled');
  }
  ends(): void {
    for (const web of this.all) { this.goes(web); }
    this.around.player.slow = undefined;
  }
  burns(at: Place, far: number): void {
    for (const web of this.all) {
      if (HallSpace.far(at, web.at) > web.far + far) { continue; }
      const caught = this.around.foes().filter(this.in.bind(this, web));
      this.goes(web, at);
      for (const foe of caught) { this.around.ignites(foe, String(web.id)); }
    }
  }
}
