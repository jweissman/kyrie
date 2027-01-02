import '../../src/boot/preload';
import { availableParallelism } from 'node:os';
import { HallClock } from '../../src/survival/hall-clock';
import { HallDraws } from '../../src/survival/hall-draws';
import type { Kept } from '../../src/survival/hall-kept';
import { HallNames } from '../../src/survival/hall-names';
import { HallRun } from '../../src/survival/hall-run';
import { HallSpace } from '../../src/survival/hall-space';
import type { FoeKind, Place, Receipt, SpellId } from '../../src/survival/hall-types';
import { ArenaSheets } from '../../src/topology/arenas/arena-sheets';
import { HallRoom } from '../../web/arenas/hall/hall-room';
import { ArenaBook } from '../arenas/arena-book';
import { HallHand, type Plays } from './hall-hand';

// A mage of the fifteenth level who has gone one way all along (DR-733): what they cast, what was grafted on it, and
// how a simple hand plays them; and which foes that way is weak to.
interface Build { spells: Kept['spells']; charms: Kept['charms'] & object; plays: Plays; weak: FoeKind; primary?: SpellId }
// How a build's run went, a number for each thing that two of them may differ in: seconds it lasted; how far off the
// nearest foe was; squares gone in a minute; what part of the time they stood still; how many fell in all; what part of
// the harm each thing did, and whose the harm was that was done to them.
interface Went { build: string; by: Plays; lasted: number; near: number; goes: number; still: number; fell: number;
  harm: Record<string, number>; hurts: Record<string, number> }

// Three builds as unlike as the hall can make them yet, to be played by hand and measured with no page.
//   bun scripts/survival/hall-late.ts plays --build=<fire|shield|many>     an address to play one at
//     --build=<first|second|sphere|ring|found|ways|choice|rope|oil|grown>   and others that are only to be tried
//   bun scripts/survival/hall-builds.ts [runs] [seconds]                   how each goes by its own hand, and others'
// Two of them are two strategies, and not one in two coats, where the hand of each does clearly worse with the things
// of the other than the hand that they are for (OR-14371): each hand plays each build over the same runs, and the last
// lines say which do.
export class HallBuilds {
  static readonly all: Readonly<Record<'fire' | 'shield' | 'many', Build>> = {
    fire: { spells: ['burning_hands', 'flaming_sphere', 'fireball'], plays: 'minds', weak: 'archer', primary: 'burning_hands',
      charms: { grafts: { burning_hands: ['widen', 'fork'], flaming_sphere: ['chain'], fireball: ['chain'] } } },
    shield: { spells: ['force_shield'], plays: 'stands', weak: 'ogre', primary: 'force_shield',
      charms: { slots: { signature: 'echo' }, grafts: { force_shield: ['return', 'echo'] } } },
    many: { spells: [], plays: 'circles', weak: 'wolf',
      charms: { slots: { area: 'fork', aura: 'fork', signature: 'fork' }, grafts: { magic_missile: ['fork'] } } },
  };
  private static readonly level = 15;
  // And some that are no way of their own, to be tried: whoever has just begun, with what the signature is then; one
  // with a great sphere in its place (DR-773); and one with a rope, and with a flask of
  // oil, beside a fire (DR-759).
  private static readonly tried: Readonly<Record<string, Partial<Kept>>> = {
    first: { level: 1, tick: 20 * HallClock.ticks, found: [], spells: [], charms: {}, things: [], holds: true },
    second: { level: 1, tick: 20 * HallClock.ticks, got: 1e6, found: [], spells: [], charms: {}, things: [] },
    sphere: { level: 8, tick: 120 * HallClock.ticks, found: [], spells: ['burning_hands', 'fireball'],
      charms: { signs: 'fireball' }, holds: true },
    found: { level: 8, tick: 120 * HallClock.ticks, found: ['rope', 'looking_glass',
      'ring_of_protection', 'bracers_of_defense'], spells: ['burning_hands', 'fireball', 'ray_of_frost'], places: { rope: 'reaction', fireball: 'aura' },
      charms: { slots: { signature: 'echo' }, grafts: { magic_missile: ['fork'], fireball: ['widen'] } }, holds: true },
    ways: { level: 4, tick: 60 * HallClock.ticks, got: 1e6, found: [], spells: ['burning_hands'], charms: {} },
    ring: { level: 8, tick: 120 * HallClock.ticks, found: [], spells: ['burning_hands', 'ray_of_frost'],
      places: { ray_of_frost: 'aura' }, charms: { signs: 'burning_hands' }, holds: true },
    choice: { level: 6, tick: 90 * HallClock.ticks, got: 1e6, found: [], spells: ['burning_hands', 'fireball'],
      places: { fireball: 'aura' }, charms: { grafts: { magic_missile: ['fork'] } } },
    rope: { level: 8, tick: 120 * HallClock.ticks, found: ['rope'], spells: ['ray_of_frost'],
      places: { rope: 'primary', ray_of_frost: 'area' }, charms: {}, holds: true },
    grown: { level: 14, tick: 240 * HallClock.ticks, got: 1e6, found: [], spells: ['fireball', 'ray_of_frost', 'burning_hands'],
      places: { ray_of_frost: 'aura', burning_hands: 'reaction' }, charms: { slots: { signature: 'echo' }, grafts: {
        magic_missile: ['fork', 'chain'], fireball: ['widen', 'chain'], ray_of_frost: ['fork', 'widen'],
        burning_hands: ['widen', 'linger'] } } },
    oil: { level: 8, tick: 120 * HallClock.ticks, found: ['oil_flask'], spells: ['fireball', 'burning_hands'],
      places: { oil_flask: 'area', fireball: 'aura', burning_hands: 'reaction' }, charms: {}, holds: true },
  };
  // The run that is kept, taken up by one of them.
  static of(name: string, kept: Kept): Kept {
    const tried = this.tried[name];
    if (tried) {
      const foes = tried.level === 1 || name === 'rope' || name === 'oil' ? this.rats(kept.at) : kept.foes.slice(0, 12);
      return { ...kept, got: 0, foes, gold: [], ...tried };
    }
    const build = (this.all as Readonly<Record<string, Build>>)[name];
    if (!build) { throw new Error(`No build ${name}: ${Object.keys(this.all).join(', ')}`); }
    return { ...kept, level: this.level, got: 0, spells: build.spells, charms: build.charms,
      primary: build.primary };
  }
  // Two rings of them about a place.
  private static rats([x, y]: Place): Kept['foes'] {
    return Array.from({ length: 24 }, (_, n) => {
      const turn = n * Math.PI / 6, far = n < 12 ? 5 : 8;
      return ['rat', false, n + 1, x + Math.cos(turn) * far, y + Math.sin(turn) * far, 2] as const;
    });
  }
  private static plays(key: string, kept: Kept, { build, by }: Pick<Went, 'build' | 'by'>, seconds: number): Went {
    const room = HallRoom.told(ArenaSheets.sheet(ArenaBook.all.laid('hall-of-the-tree', 'one')));
    const ground = HallRoom.ground(room), run = new HallRun(key, ground, room), draws = new HallDraws(`${key}:hand`);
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
  private static get names(): string[] { return Object.keys(this.all); }
  // Every hand with every build, over so many runs, of which one of several programs plays its part.
  private static async part(runs: number, seconds: number, [n, of]: readonly [number, number]): Promise<Went[]> {
    const late = await Bun.file(`${import.meta.dir}/hall-late.json`).json() as Kept;
    const all = this.names.flatMap(build => this.names.flatMap(whose => Array.from({ length: runs }, (_, i) =>
      ({ build, by: this.all[whose as keyof typeof this.all].plays, key: `build-${i}` }))));
    return all.filter((_, i) => i % of === n).map(({ key, ...one }) =>
      this.plays(key, this.of(one.build, late), one, seconds));
  }
  private static async every(runs: string, seconds: string): Promise<Went[]> {
    const of = Math.max(1, Math.min(12, availableParallelism() - 3));
    const parts = Array.from({ length: of }, (_, n) => Bun.spawn(['bun', import.meta.path, runs, seconds, `${n}`, `${of}`],
      { stdout: 'pipe', stderr: 'inherit' }));
    return (await Promise.all(parts.map(p => new Response(p.stdout).json() as Promise<Went[]>))).flat();
  }
  private static middle(all: readonly Went[], of: 'lasted' | 'near' | 'goes' | 'still' | 'fell'): number {
    return all.map(w => w[of]).sort((a, b) => a - b)[Math.floor(all.length / 2)]!;
  }
  // How much worse a hand has to do with another's things before it is said to: so much of what they do with their own.
  private static readonly worse = 0.75;
  // The runs of a build by the hand that is for it, or for another.
  private static some(all: readonly Went[], build: string, whose: string): Went[] {
    const { plays } = (this.all as Readonly<Record<string, Build>>)[whose]!;
    return all.filter(w => w.build === build && w.by === plays);
  }
  private static says(those: readonly Went[], whose: string, seconds: string): string {
    const { build, by } = those[0]!, is = this.middle.bind(this, those);
    return `${build}, by the hand of ${whose} (${by}): lasted ${is('lasted').toFixed(0)} of ${seconds} s; felled ${
      is('fell')}; nearest ${is('near').toFixed(1)}; goes ${is('goes').toFixed(0)} a minute; still ${
      Math.round(is('still') * 100)}%; harm by ${this.parts(those.map(w => w.harm))}; hurt by ${
      this.parts(those.map(w => w.hurts))}`;
  }
  private static tell(all: readonly Went[], seconds: string): string[] {
    const { names } = this;
    return [...names.flatMap(build => names.map(whose => this.says(this.some(all, build, whose), whose, seconds))),
      ...names.flatMap(build => names.filter(whose => whose !== build).map(whose => {
        const [own, other] = [build, whose].map(w => this.middle(this.some(all, build, w), 'fell')) as [number, number];
        return `with what ${build} has, its own hand fells ${own} and the hand of ${whose} ${other}: ${
          other < own * this.worse ? 'clearly worse' : 'NOT clearly worse'}`;
      }))];
  }
  static async start([runs = '20', seconds = '20', n, of]: readonly string[]): Promise<void> {
    console.log(n && of ? JSON.stringify(await this.part(Number(runs), Number(seconds), [Number(n), Number(of)]))
      : this.tell(await this.every(runs, seconds), seconds).join('\n'));
  }
}
if (import.meta.main) { await HallBuilds.start(process.argv.slice(2)); }
