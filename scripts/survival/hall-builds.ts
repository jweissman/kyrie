import '../../src/boot/preload';
import type { VirtueName } from '../../src/rules/virtues';
import { HallClock } from '../../src/survival/hall-clock';
import { HallDraws } from '../../src/survival/hall-draws';
import type { Kept } from '../../src/survival/hall-kept';
import { HallNames } from '../../src/survival/hall-names';
import { HallRun } from '../../src/survival/hall-run';
import { HallSpace } from '../../src/survival/hall-space';
import type { FoeKind, Place, Receipt, SpellId } from '../../src/survival/hall-types';
import { HallHand, type Plays } from './hall-hand';
import { HallWorkers } from './hall-workers';

// A mage of the fifteenth level who has gone one way all along (DR-733): what they cast, what was grafted on it, and
// how a simple hand plays them; and which foes that way is weak to.
interface Build { spells: Kept['spells']; charms: Kept['charms'] & object; plays: Plays; weak: FoeKind; primary?: SpellId }
// How a build's run went, a number for each thing that two of them may differ in: seconds it lasted; how far off the
// nearest foe was; squares gone in a minute; what part of the time they stood still; how many fell in all; what part of
// the harm each thing did, and whose the harm was that was done to them.
interface Went { build: string; by: Plays; lasted: number; near: number; goes: number; still: number; fell: number;
  harm: Record<string, number>; hurts: Record<string, number> }

// Three builds as unlike as the hall can make them yet, to be played by hand and measured with no page. Each is made of
// things of which one makes what another uses (OR-14368): grease under them, and any fire; cold that deepens in all who
// crowd about, and blows given back that throw them and so break it; a wind that draws them in, and one stroke through
// them all.
//   bun scripts/survival/hall-late.ts plays --build=<fire|shield|many>     an address to play one at
//   bun scripts/survival/hall-builds.ts [runs] [seconds] [builds|virtues]  how each goes by its own hand, and others'
// Two of them are two strategies, and not one in two coats, where the hand of each does clearly worse with the things
// of the other than the hand that they are for (OR-14371): each hand plays each build over the same runs, and the last
// lines say which do. Of the virtues, all else alike, they say how a hand does with the one that it plays to and how with
// each of the others (OR-14370).
export class HallBuilds {
  static readonly all: Readonly<Record<'fire' | 'shield' | 'many', Build>> = {
    fire: { spells: ['burning_hands', 'grease', 'fireball'], plays: 'minds', weak: 'archer',
      primary: 'burning_hands',
      charms: { grafts: { burning_hands: ['widen', 'fork'], fireball: ['chain'],
        grease: ['fork'] } } },
    shield: { spells: ['force_shield', 'cone_of_cold'], plays: 'stands', weak: 'ogre', primary: 'force_shield',
      charms: { slots: { signature: 'echo' }, grafts: { force_shield: ['return', 'echo'], cone_of_cold: ['fork'] } } },
    many: { spells: ['lightning_bolt', 'gust_of_wind'], plays: 'circles', weak: 'wolf',
      charms: { slots: { aura: 'fork', signature: 'fork' }, grafts: { magic_missile: ['fork'], lightning_bolt: ['fork'],
        gust_of_wind: ['return'] } } },
  };
  // One mage with one virtue changed, and a hand that plays to each.
  private static readonly alike = { spells: ['burning_hands', 'force_shield'], weak: 'ogre',
    charms: { grafts: { magic_missile: ['fork'] } } } as const;
  private static leans(virtue: VirtueName, plays: Plays): Build {
    const { spells, weak, charms: { grafts } } = this.alike;
    return { spells, weak, plays, charms: { grafts: { magic_missile: [...grafts.magic_missile] }, virtues: [virtue] } };
  }
  static readonly virtues: Readonly<Record<VirtueName, Build>> = { tree: this.leans('tree', 'plants'),
    moon: this.leans('moon', 'weaves'), sword: this.leans('sword', 'mingles'), eye: this.leans('eye', 'shies') };
  private static set: Readonly<Record<string, Build>> = this.all;
  private static readonly level = 15;
  // The run that is kept, taken up by one of them.
  static of(name: string, kept: Kept): Kept {
    const all: Readonly<Record<string, Build>> = { ...this.all, ...this.virtues }, build = all[name];
    if (!build) { throw new Error(`No build ${name}: ${Object.keys(all).join(', ')}`); }
    return { ...kept, level: this.level, got: 0, spells: build.spells, charms: build.charms,
      primary: build.primary };
  }
  private static plays(key: string, kept: Kept, { build, by }: Pick<Went, 'build' | 'by'>, seconds: number): Went {
    const { room, ground } = HallWorkers.hall('hall-of-the-tree'), run = new HallRun(key, ground, room), draws = new HallDraws(`${key}:hand`);
    run.resumes(kept);
    const hand = new HallHand(by, run, ground, kept.at), went: Went = { build, by, lasted: 0, near: 0, goes: 0,
      still: 0, fell: 0, harm: {}, hurts: {} };
    hand.home = kept.at;
    let was: Place = kept.at, ticks = 0;
    for (; ticks < seconds * HallClock.ticks && !run.over; ticks++) {
      const { at, hand: does } = hand.next(() => draws.of('takes', run.level)), gone = HallSpace.far(was, at);
      this.tells(went, run.on(at, does));
      went.goes += gone;
      went.still += gone < 0.02 ? 1 : 0;
      let near = 20;
      for (const f of run.fight.foes) { near = Math.min(near, HallSpace.far(f.at, at)); }
      went.near += near;
      was = at;
    }
    return { ...went, lasted: ticks / HallClock.ticks, near: went.near / ticks, still: went.still / ticks,
      goes: went.goes * 60 * HallClock.ticks / ticks, fell: run.fell };
  }
  private static tells(went: Went, all: readonly Receipt[]): void {
    for (const r of all) {
      if (r.kind !== 'harms') { continue; }
      const [to, by] = r.who === HallNames.you ? [went.hurts, r.by.split('-')[0]!] : [went.harm, r.with];
      to[by] = (to[by] ?? 0) + Math.min(r.harm, r.had);
    }
  }
  private static parts(all: readonly Record<string, number>[]): string {
    const sum: Record<string, number> = {};
    for (const one of all) { for (const [k, n] of Object.entries(one)) { sum[k] = (sum[k] ?? 0) + n; } }
    const whole = Object.values(sum).reduce((a, b) => a + b, 0) || 1;
    return Object.entries(sum).sort((a, b) => b[1] - a[1]).slice(0, 4)
      .map(([k, n]) => `${k} ${Math.round(n / whole * 100)}%`).join(', ');
  }
  private static get names(): string[] { return Object.keys(this.set); }
  // Every hand with every build, over so many runs, of which one of several programs plays its part.
  private static async part(runs: number, seconds: number, [n, of]: readonly [number, number]): Promise<Went[]> {
    const late = await Bun.file(`${import.meta.dir}/hall-late.json`).json() as Kept;
    const all = this.names.flatMap(build => this.names.flatMap(whose => Array.from({ length: runs }, (_, i) =>
      ({ build, by: this.set[whose]!.plays, key: `build-${i}` }))));
    return all.filter((_, i) => i % of === n).map(({ key, ...one }) =>
      this.plays(key, this.of(one.build, late), one, seconds));
  }
  private static async every(runs: string, seconds: string, set: string): Promise<Went[]> {
    return HallWorkers.every<Went>(import.meta.path, [runs, seconds, set]);
  }
  private static middle(all: readonly Went[], of: 'lasted' | 'near' | 'goes' | 'still' | 'fell'): number {
    return all.map(w => w[of]).sort((a, b) => a - b)[Math.floor(all.length / 2)]!;
  }
  // How much worse a hand has to do with another's things before it is said to: so much of what they do with their own.
  private static readonly worse = 0.75;
  // The runs of a build by the hand that is for it, or for another.
  private static some(all: readonly Went[], build: string, whose: string): Went[] {
    const { plays } = this.set[whose]!;
    return all.filter(w => w.build === build && w.by === plays);
  }
  private static says(those: readonly Went[], whose: string, seconds: string): string {
    const { build, by } = those[0]!, is = this.middle.bind(this, those);
    return `${build}, by the hand of ${whose} (${by}): lasted ${is('lasted').toFixed(0)} of ${seconds} s; felled ${
      is('fell')}; nearest ${is('near').toFixed(1)}; goes ${is('goes').toFixed(0)} a minute; still ${
      Math.round(is('still') * 100)}%; harm by ${this.parts(those.map(w => w.harm))}; hurt by ${
      this.parts(those.map(w => w.hurts))}`;
  }
  // How a hand does with the virtue that it plays to, and with each of the others.
  private static leant(all: readonly Went[]): string[] {
    const fell = (build: string, whose: string): number => this.middle(this.some(all, build, whose), 'fell');
    return this.names.flatMap(own => this.names.filter(other => other !== own).map(other => {
      const [with_, without] = [fell(own, own), fell(other, own)];
      return `the hand of ${own} fells ${with_} with it and ${without} with ${other}: ${
        without < with_ ? 'better' : 'NOT better'} with its own`;
    }));
  }
  private static tell(all: readonly Went[], seconds: string): string[] {
    const { names } = this;
    if (this.set === this.virtues) { return [...names.flatMap(build => names.map(whose =>
      this.says(this.some(all, build, whose), whose, seconds))), ...this.leant(all)]; }
    return [...names.flatMap(build => names.map(whose => this.says(this.some(all, build, whose), whose, seconds))),
      ...names.flatMap(build => names.filter(whose => whose !== build).map(whose => {
        const [own, other] = [build, whose].map(w => this.middle(this.some(all, build, w), 'fell')) as [number, number];
        return `with what ${build} has, its own hand fells ${own} and the hand of ${whose} ${other}: ${
          other < own * this.worse ? 'clearly worse' : 'NOT clearly worse'}`;
      }))];
  }
  static async start([runs = '20', seconds = '20', set = 'builds', n, of]: readonly string[]): Promise<void> {
    this.set = set === 'virtues' ? this.virtues : this.all;
    console.log(n && of ? JSON.stringify(await this.part(Number(runs), Number(seconds), [Number(n), Number(of)]))
      : this.tell(await this.every(runs, seconds, set), seconds).join('\n'));
  }
}
if (import.meta.main) { await HallBuilds.start(process.argv.slice(2)); }
