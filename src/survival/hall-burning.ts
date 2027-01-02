import { HallClock } from './hall-clock';
import type { HallDraws } from './hall-draws';
import { HallSpace } from './hall-space';
import type { Body, Ground, Happening, Place } from './hall-types';

// What fire that has caught asks of the fight: its ground; who is there; to be told; to have the rules see whether one
// catches, by a save of theirs; and that fire has come to a place, so far about it, as to a web.
interface Near { ground: Ground; foes(): readonly Body[]; say(what: Happening): void;
  kindles(on: Body, when: string): void; fire(at: Place, far: number): void }
// One fire, from whoever caught it first to all it is passed on to: none catches it again who has had it.
interface Fire { had: Set<string>; force: number }
interface Alight extends Fire { foe: Body; until: number }

// Fire that catches (DR-728, OR-14343). That somebody burns, for how long, and what it takes of them is the rules' own:
// whoever outlives the harm of a fire saves, or is burning. What the hall adds is what it does to a crowd. Whoever
// burns runs wild, and comes at nobody meanwhile, but for the dead, who come on alight; they may set light to whoever
// they touch, and each of the two has half the force of it then, so that one spark never comes to more than sixteen;
// and a web that they cross burns.
export class HallBurning {
  // How likely the first to burn is to pass it on, each time that they touch one; beneath what force it goes no
  // further; how many ticks from one such time to the next; and how near a touch is, past the width of both.
  static readonly force = 0.6;
  static readonly least = 1 / 16;
  private static readonly every = HallClock.ticks / 3;
  private static readonly near = 0.35;
  // How much quicker one runs that burns; how far it runs one way, in squares; and for how many seconds.
  private static readonly wild = { quicker: 1.35, far: 4, least: 0.35, more: 0.5 } as const;
  private readonly all = new Map<string, Alight>();
  // Who is to burn by a fire that was passed to them, and whose it was.
  private readonly passed = new Map<string, Fire & { from: string }>();
  constructor(private readonly near: Near, private readonly draws: HallDraws) {}
  private static burns({ fighter: { statuses } }: Body): boolean { return statuses.some(s => s.id === 'burning'); }
  has(foe: Body): boolean { return this.all.has(foe.fighter.id); }
  // Whether one that burns has no mind for anything else.
  wild(foe: Body): boolean { return this.has(foe) && HallBurning.runs(foe); }
  private static runs({ kind, pace }: Body): boolean { return kind !== 'zombie' && kind !== 'ogre' && pace > 0; }
  // Sets light to somebody, if their save does not keep it off. force: how likely they are to pass it on.
  lights(foe: Body, when: string, { force = HallBurning.force, from, had = new Set<string>() }: { force?: number;
    from?: string; had?: Set<string> } = {}): boolean {
    const { id } = foe.fighter;
    if (this.has(foe) || had.has(id)) { return false; }
    this.near.kindles(foe, when);
    if (!HallBurning.burns(foe)) { return false; }
    if (from) { this.passed.set(id, { had, force, from }); } else { this.caught(foe, { had, force }); }
    return true;
  }
  private caught(foe: Body, { had, force }: Fire, from?: string): void {
    const { id } = foe.fighter;
    had.add(id);
    this.all.set(id, { foe, had, force, until: 0 });
    this.near.say({ kind: 'catches', who: id, ...from && { from } });
  }
  on(tick: number): void {
    const foes = this.near.foes();
    for (const foe of foes) {
      const { id } = foe.fighter;
      if (this.all.has(id) || !HallBurning.burns(foe)) { continue; }
      const { from, ...fire } = this.passed.get(id) ?? { had: new Set<string>(), force: HallBurning.force };
      this.caught(foe, fire, from as string | undefined);
    }
    this.passed.clear();
    for (const [id, { foe }] of this.all) {
      if (!foes.includes(foe) || !HallBurning.burns(foe)) { this.quenched(id, foe); }
    }
    for (const one of this.all.values()) { if (HallBurning.runs(one.foe)) { this.runs(one, tick); } }
    if (tick % HallBurning.every === 0) { for (const one of [...this.all.values()]) { this.touches(one, foes, tick); } }
  }
  // Said of one who is down, or has been healed of it, as of one it has burnt out on.
  private quenched(id: string, foe: Body): void {
    this.all.delete(id);
    if (HallBurning.runs(foe)) { [foe.to, foe.quick] = [undefined, undefined]; }
    this.near.say({ kind: 'quenched', who: id });
  }
  // This way and that, and as often as not at somebody who does not burn yet.
  private runs(one: Alight, tick: number): void {
    const { foe, foe: { at, fighter: { id } } } = one, { wild: { quicker, far, least, more } } = HallBurning;
    // One who has been thrown, or has slipped, was going nowhere since, and goes another way.
    if (typeof foe.to === 'object' && tick < one.until && HallSpace.far(at, foe.to) > 0.3) { return; }
    const { near: { ground, foes }, draws } = this, turn = draws.of('wild', id, tick) * 2 * Math.PI;
    const some = draws.of('at', id, tick) < 0.5
      && foes().find(f => !this.has(f) && !one.had.has(f.fighter.id) && HallSpace.far(f.at, at) < far);
    foe.to = some ? some.at : ground.stood([at[0] + Math.cos(turn) * far, at[1] + Math.sin(turn) * far], foe.round);
    foe.quick = quicker;
    one.until = tick + (least + more * draws.of('long', id, tick)) * HallClock.ticks;
  }
  private touches(one: Alight, foes: readonly Body[], tick: number): void {
    const { foe, foe: { at, round } } = one;
    this.near.fire(at, round);
    for (const other of foes) {
      if (one.force < HallBurning.least) { return; }
      if (other === foe || HallSpace.far(other.at, at) - other.round - round > HallBurning.near) { continue; }
      this.passes(one, other, tick);
    }
  }
  // One that is thrown has come against another, and burns (HallThrown).
  meets(by: Body, on: Body, tick: number): void {
    const one = this.all.get(by.fighter.id);
    if (one && one.force >= HallBurning.least) { this.passes(one, on, tick); }
  }
  private passes(one: Alight, other: Body, tick: number): void {
    const { foe: { fighter: { id } }, had } = one, { id: who } = other.fighter;
    if (had.has(who) || this.has(other) || this.draws.of('passes', id, who, tick) >= one.force) { return; }
    if (this.lights(other, `${id}:${tick}`, { force: one.force / 2, from: id, had })) { one.force /= 2; }
  }
}
