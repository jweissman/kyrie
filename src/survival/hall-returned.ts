import type { Cast } from '../rules/charms';
import { HallClock } from './hall-clock';
import { HallNames } from './hall-names';
import { HallRules } from './hall-rules';
import { HallSpace } from './hall-space';
import type { Around } from './hall-standing';
import type { Body, Place } from './hall-types';

// What is stopped on its way to whoever plays: whose, and where; the spell that it is, or else an arrow or a stone.
interface Stopped { by: Body; at: Place; ability?: string }
// goes, lands: at which ticks; to: where whoever it goes back to stood as it went.
interface Back extends Stopped { goes: number; lands?: number; to?: Place; stone: number }

// What is grafted on a ward that stops things in the air (HallGlobe, HallArrows). One that returns lets each hang there
// a moment, and sends it back at whoever it came from, as hard as it came. With an echo it throws all who are
// near away from whoever plays, at every third that it stops: so what is no help against teeth is some, where
// somebody shoots too.
export class HallReturned {
  // hangs: for how many seconds each stays where it was stopped; pace, spell: how many squares it, or a spell, goes
  // in a second, then.
  private static readonly is = { hangs: 0.3, pace: 13, spell: 10.5 } as const;
  private static readonly ring = { each: 3, far: 4, back: 2 } as const;
  private all: Back[] = [];
  private many = 0;
  private took = 0;
  constructor(private readonly around: Around, private readonly cast: Pick<Cast, 'path' | 'again'>) {}
  // by: who it came from, if it can go back to them.
  takes(at: Place, tick: number, { by, ability }: { by?: Body | undefined; ability?: string }): void {
    const { cast: { path, again }, around: { player } } = this, { ring, is } = HallReturned;
    if (path === 'returns' && by) {
      // They are numbered downward, so that none is taken for one of theirs.
      this.all.push({ by, at, goes: tick + Math.round(is.hangs * HallClock.ticks), stone: --this.many,
        ...ability && { ability } });
    }
    if (!again || ++this.took % ring.each) { return; }
    this.around.say({ kind: 'gives', at: player.at, far: ring.far, blows: ring.each });
    for (const foe of this.around.foes()) {
      const off = HallSpace.far(player.at, foe.at);
      if (off - foe.round > ring.far || !this.around.ground.clear(player.at, foe.at)) { continue; }
      this.around.throws(foe, HallSpace.way(player.at, foe.at), Math.max(0, ring.far - off) + ring.back);
    }
  }
  on(tick: number): void {
    for (const one of this.all) {
      if (tick >= one.goes && one.lands === undefined) { this.goes(one, tick); }
      if (one.lands !== undefined && tick >= one.lands) { this.lands(one); }
    }
    this.all = this.all.filter(one => one.lands === undefined || tick < one.lands);
  }
  private goes(one: Back, tick: number): void {
    const { by, at, ability, stone } = one, { around } = this, far = HallSpace.far(at, by.at);
    one.lands = tick;
    if (!HallRules.up(by.fighter) || !around.ground.clear(at, by.at)) { return; }
    one.lands += Math.round(far / HallReturned.is[ability ? 'spell' : 'pace'] * HallClock.ticks);
    one.to = by.at;
    around.say({ kind: 'throws', stone, who: HallNames.you, at, way: HallSpace.way(at, by.at), far,
      what: ability ? 'spell' : by.kind === 'slinger' ? 'stone' : 'arrow', ...ability && { ability } });
  }
  private lands({ by, at, to, ability, stone }: Back): void {
    const { around } = this, how = { when: `returned:${stone}`, from: at };
    if (!to) { return; }
    around.say({ kind: 'breaks', stone, at: to, in: 'floor' });
    if (!around.foes().includes(by)) { return; }
    if (ability) { around.falls(ability, by, { ...how, force: 0.5 }); } else { around.gives(by, by, how); }
  }
}
