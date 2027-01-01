import '../../src/boot/preload';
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
// nearest foe was; squares gone in a minute; how many fell in one; and what part of the harm each thing did.
interface Went { lasted: number; near: number; goes: number; fell: number; harm: Record<string, number>;
  hurts: Record<string, number> }

// Three builds as unlike as the hall can make them yet, to be played by hand and measured with no page.
//   bun scripts/survival/hall-late.ts plays --build=<fire|shield|many>     an address to play one at
//   bun scripts/survival/hall-builds.ts [runs] [seconds]                   how each goes by its own hand, and others'
export class HallBuilds {
  static readonly all: Readonly<Record<'fire' | 'shield' | 'many', Build>> = {
    fire: { spells: ['burning_hands', 'flaming_sphere', 'fireball'], plays: 'keeps', weak: 'archer', primary: 'burning_hands',
      charms: { grafts: { burning_hands: ['widen', 'fork'], flaming_sphere: ['chain'], fireball: ['chain'] } } },
    shield: { spells: ['force_shield'], plays: 'stands', weak: 'ogre', primary: 'force_shield',
      charms: { slots: { signature: 'echo' }, grafts: { force_shield: ['return', 'echo'] } } },
    many: { spells: [], plays: 'circles', weak: 'wolf',
      charms: { slots: { area: 'fork', aura: 'fork', signature: 'fork' }, grafts: { magic_missile: ['fork'] } } },
  };
  private static readonly level = 15;
  // The run that is kept, taken up by one of them.
  static of(name: string, kept: Kept): Kept {
    const build = (this.all as Readonly<Record<string, Build>>)[name];
    if (!build) { throw new Error(`No build ${name}: ${Object.keys(this.all).join(', ')}`); }
    return { ...kept, level: this.level, got: 0, spells: build.spells, charms: build.charms,
      primary: build.primary };
  }
  private static plays(key: string, kept: Kept, plays: Plays, seconds: number): Went {
    const room = HallRoom.told(ArenaSheets.sheet(ArenaBook.all.laid('hall-of-the-tree', 'one')));
    const ground = HallRoom.ground(room), run = new HallRun(key, ground, room), draws = new HallDraws(`${key}:hand`);
    run.resumes(kept);
    const hand = new HallHand(plays, run, ground, kept.at), went: Went = { lasted: 0, near: 0, goes: 0, fell: 0,
      harm: {}, hurts: {} };
    hand.home = kept.at;
    let was: Place = kept.at, ticks = 0;
    for (; ticks < seconds * HallClock.ticks && !run.over; ticks++) {
      const { at, hand: does } = hand.next(() => draws.of('takes', run.level));
      this.tells(went, run.on(at, does));
      went.goes += HallSpace.far(was, at);
      went.near += Math.min(20, ...run.fight.foes.map(f => HallSpace.far(f.at, at)));
      was = at;
    }
    const minutes = ticks / HallClock.ticks / 60;
    return { ...went, lasted: ticks / HallClock.ticks, near: went.near / ticks, goes: went.goes / minutes,
      fell: run.fell / minutes };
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
  static async start([runs = '4', seconds = '60']: readonly string[]): Promise<void> {
    const late = await Bun.file(`${import.meta.dir}/hall-late.json`).json() as Kept;
    for (const [name, { plays }] of Object.entries(this.all)) {
      const kept = this.of(name, late);
      for (const by of new Set<Plays>([plays, 'stands', 'circles'])) {
        const all = Array.from({ length: Number(runs) }, (_, n) => this.plays(`${name}-${n}`, kept, by, Number(seconds)));
        const [near, goes, fell] = (['near', 'goes', 'fell'] as const)
          .map(of => (all.reduce((n, w) => n + w[of], 0) / all.length).toFixed(1));
        console.log(`${name}, ${by}: lasted ${all.map(w => w.lasted.toFixed(0)).join(' ')}; nearest ${near}, goes ${
          goes}, fell ${fell} a minute; harm by ${this.parts(all.map(w => w.harm))}; hurt by ${
          this.parts(all.map(w => w.hurts))}`);
      }
    }
  }
}
if (import.meta.main) { await HallBuilds.start(process.argv.slice(2)); }
