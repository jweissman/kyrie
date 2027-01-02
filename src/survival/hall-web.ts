import { HallClock } from './hall-clock';
import { HallRested } from './hall-rested';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import type { Body, Place } from './hall-types';

// One web: its number; where the middle of it is; until which tick it stays; and whoever is in it.
interface Spun { id: number; at: Place; until: number; held: Set<string> }

// Web in a slot: spun behind whoever plays as they go, or toward the nearest while they stand, and it stays there. It
// holds whoever fails to spring clear of it, and slows all others, whoever plays among them; and fire burns it, and
// them in it.
export class HallWeb extends HallRested implements Stands {
  readonly ability = 'web';
  // The books' twenty feet about its middle, in squares; how far off its edge is from whoever spins it; for how many it
  // waits; how many seconds one stays; and how many to the next.
  static readonly far = 4;
  private static readonly off = 3.2;
  private static readonly least = 3;
  private static readonly lasts = 24;
  private static readonly every = 8;
  // How much of its pace one keeps who has sprung clear, and is in it still.
  private static readonly slow = 0.5;
  all: Spun[] = [];
  private many = 0;
  constructor(private readonly around: Around) { super(); }
  private in({ at }: Spun, body: Body): boolean {
    return HallSpace.far(body.at, at) <= HallWeb.far && this.around.ground.clear(at, body.at);
  }
  on(tick: number): void {
    const { around, around: { player } } = this;
    for (const web of this.all) { if (tick >= web.until) { this.goes(web); } }
    if (tick >= this.ready) { this.spins(tick); }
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
        around.lays(foe, { of: 'strung', laid: 2, from: this.ability });
      }
      foe.slow = HallWeb.has(foe) ? 0 : HallWeb.slow;
    }
  }
  private spins(tick: number): void {
    const { around, around: { player: { at: [x, y] }, ground } } = this, [dx, dy] = around.back();
    const { far, off, lasts, every } = HallWeb, out = far + off;
    const at = ground.stood([x + dx * out, y + dy * out], 0.3);
    const free = around.foes().filter(f => f.slow === undefined && HallSpace.far(f.at, at) <= far);
    if (free.length < this.least(HallWeb.least)) { return; }
    const web = { id: ++this.many, at, until: tick + lasts * HallClock.ticks, held: new Set<string>() };
    this.rests(tick, every);
    this.all.push(web);
    around.say({ kind: 'spins', web: web.id, at, far, lasts });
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
  burns(at: Place, far: number, by: string): void {
    for (const web of this.all) {
      if (HallSpace.far(at, web.at) > HallWeb.far + far) { continue; }
      const caught = this.around.foes().filter(this.in.bind(this, web));
      this.goes(web, at);
      for (const foe of caught) { this.around.ignites(foe, String(web.id), { of: this.ability, by }); }
    }
  }
}
