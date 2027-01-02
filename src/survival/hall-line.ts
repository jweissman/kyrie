import { HallClock } from './hall-clock';
import type { Goes } from './hall-places';
import { HallRules } from './hall-rules';
import { HallSpace } from './hall-space';
import type { Around, Stands } from './hall-standing';
import { HallThrowing } from './hall-throwing';
import type { Body, Place } from './hall-types';

// Somebody whom it has hold of: until which tick; and to where they are drawn meanwhile.
interface Bound { body: Body; until: number; to?: Place }

// A rope in one of the places (DR-759, OR-14435). Flung again and again it catches the nearest, and throws them into
// the others; now and then it goes round the thickest of them, and hurls all those together; and it binds whoever
// strikes whoever plays, who then neither goes nor strikes. It does no harm of its own: what does is the throw
// (HallThrown). A fire that is on anybody it holds burns it through, and there is no more of it.
export class HallLine implements Stands {
  // How near one must be that it catches, and how wide at the most; seconds from one to the next, and for how long it
  // has hold of each; what part of the way to whoever plays it draws them in a tick; and how far they are thrown, to
  // strike how many, with one more for so many levels. another: for how many levels it catches one more at a time.
  private static readonly noose = { near: 7, round: 0.6, every: 0.55, holds: 0.2, draws: 0.16, far: 8, many: 5,
    more: 3, another: 4 } as const;
  // The same of the thickest: how far about one of them it goes, and round how many at the least and the most.
  private static readonly lasso = { near: 7.5, wide: 2.6, least: 2, most: 10, every: 5, holds: 0.7, draws: 0.14,
    far: 7, many: 3 } as const;
  // And for how long it binds whoever strikes, and one who is heavy; how many at once; how far off.
  private static readonly answers = { holds: 3.5, heavy: 1.2, every: 0.8, many: 2, near: 3 } as const;
  private bound: Bound[] = [];
  private ready = 0;
  private burnt = false;
  constructor(readonly ability: string, private readonly around: Around, private readonly goes: Goes) {}
  binds(body: Body): boolean { return this.bound.some(b => b.body === body); }
  ends(): void { for (const one of [...this.bound]) { this.frees(one); } }
  on(tick: number): void {
    if (this.burnt) { return; }
    // It lets go of the fallen.
    for (const one of this.bound) { if (!HallRules.up(one.body.fighter)) { this.frees(one); } }
    if (this.bound.some(b => this.around.alight(b.body))) { this.parts(); return; }
    for (const { body, to } of this.bound) {
      if (to) { body.at = this.drawn(body, to); }
    }
    const done = this.bound.filter(b => tick >= b.until);
    if (done.length) { this.lets(done); }
    if (tick < this.ready || this.bound.length) { return; }
    if (this.goes === 'heaves') { this.catches(tick); }
    if (this.goes === 'lassoes') { this.gathers(tick); }
  }
  blown(by: Body, tick: number): void {
    const { holds, heavy, every, many, near } = HallLine.answers, { player: { at } } = this.around;
    if (this.goes !== 'binds' || this.burnt || tick < this.ready || this.bound.length >= many || !this.free(by)
      || HallSpace.far(by.at, at) - by.round > near) { return; }
    this.ready = tick + every * HallClock.ticks;
    this.takes(by, tick, by.round > HallLine.noose.round ? heavy : holds);
  }
  // One whom nothing has yet, and no fire.
  private free(one: Body): boolean {
    return !this.binds(one) && !this.around.flies(one) && !this.around.alight(one) && HallRules.up(one.fighter);
  }
  private takes(body: Body, tick: number, lasts: number, to?: Place): void {
    this.bound.push({ body, until: tick + Math.round(lasts * HallClock.ticks), ...to && { to } });
    this.around.say({ kind: 'binds', who: body.fighter.id, lasts, goes: this.goes });
  }
  private drawn({ at, round }: Body, to: Place): Place {
    const { draws } = this.goes === 'heaves' ? HallLine.noose : HallLine.lasso;
    return HallSpace.far(at, to) < 0.6 ? at
      : this.around.ground.stood([at[0] + (to[0] - at[0]) * draws, at[1] + (to[1] - at[1]) * draws], round);
  }
  // All who are near enough, the nearest first.
  private near(far: number): Body[] {
    const { foes, player: { at }, ground } = this.around;
    return foes().filter(f => f.round <= HallLine.noose.round && HallSpace.far(at, f.at) < far && this.free(f)
      && ground.clear(at, f.at)).sort((a, b) => HallSpace.far(at, a.at) - HallSpace.far(at, b.at));
  }
  private catches(tick: number): void {
    const { near, every, holds, another } = HallLine.noose, { level, player: { at } } = this.around;
    const some = this.near(near).slice(0, 1 + Math.floor(level() / another));
    if (!some.length) { return; }
    this.ready = tick + Math.round(every * HallClock.ticks);
    for (const one of some) { this.takes(one, tick, holds, at); }
  }
  private gathers(tick: number): void {
    const { near, wide, least, most, every, holds } = HallLine.lasso, all = this.near(near);
    let best: Body[] = [];
    for (const one of all) {
      const round = all.filter(f => HallSpace.far(f.at, one.at) < wide);
      if (round.length > best.length) { best = round; }
    }
    if (best.length < least) { return; }
    this.ready = tick + Math.round(every * HallClock.ticks);
    const some = best.slice(0, most), middle: Place = [0, 1].map(i => some.reduce((n, f) => n + f.at[i]!, 0)
      / some.length) as [number, number];
    for (const one of some) { this.takes(one, tick, holds, middle); }
  }
  private frees({ body }: Bound): void {
    this.bound = this.bound.filter(b => b.body !== body);
    this.around.say({ kind: 'frees', who: body.fighter.id });
  }
  // Those it has had for long enough: thrown all one way, into the most of the others; or only let go.
  private lets(done: readonly Bound[]): void {
    const { around, around: { player: { at }, ground, foes, level } } = this;
    for (const one of done) { this.frees(one); }
    if (this.goes === 'binds') { return; }
    const { far, many } = this.goes === 'heaves' ? HallLine.noose : HallLine.lasso;
    const those = new Set(done.map(d => d.body)), from = done[0]!.body.at, off = HallSpace.way(at, from);
    const way = HallThrowing.toward(from, far, foes().filter(f => !those.has(f)), { ground, way: off }) ?? off;
    for (const body of those) {
      around.heaves(body, way, { squares: far, far, many: many + Math.floor(level() / HallLine.noose.more) });
    }
  }
  private parts(): void {
    this.burnt = true;
    for (const { body } of this.bound) { this.around.say({ kind: 'frees', who: body.fighter.id, burnt: true }); }
    this.bound = [];
    this.around.say({ kind: 'spent', of: this.ability, burnt: true });
  }
}
