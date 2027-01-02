import '../../src/boot/preload';
import { availableParallelism } from 'node:os';
import { Content } from '../../src/content';
import { HallClock } from '../../src/survival/hall-clock';
import { HallDraws } from '../../src/survival/hall-draws';
import type { Kept, KeptFoe } from '../../src/survival/hall-kept';
import { HallLessons } from '../../src/survival/hall-lessons';
import { HallNames } from '../../src/survival/hall-names';
import { HallRun } from '../../src/survival/hall-run';
import type { Ground, Hall, Place, Receipt, SpellId } from '../../src/survival/hall-types';
import { ArenaSheets } from '../../src/topology/arenas/arena-sheets';
import { HallRoom } from '../../web/arenas/hall/hall-room';
import { ArenaBook } from '../arenas/arena-book';
import { HallHand } from './hall-hand';
import { HallTally, type End } from './hall-tally';

type Age = typeof HallWorth.ages[number];
// What a spell did over some runs: how many castings there were, and how many of them met anybody; how many it met; and
// of all those how many in a hundred came to each of the ends there are (HallTally.ends).
export interface Worth { spell: SpellId; age: Age; cast: number; met: number; whom: number;
  ends: Readonly<Record<string, number>> }
// The least that is asked of a spell in the late crowd: in a hundred castings, how many meet somebody; and of a hundred
// whom it meets, how many come to this end, and to that.
type Floor = Readonly<{ met: number } & Partial<Record<End, number>>>;

// What each spell of the hall does in play, in one table (DR-749, OR-14412): every one in turn in its slot, with no
// missile beside it, over the same seeded runs, by a hand that runs round and round and is not brought down.
//   bun scripts/survival/hall-worth.ts [runs] [seconds] [spell,spell]
// early: at a minute, as the slots begin to fill; late: in the crowd of the sixteenth level (hall-late.json). A spell
// does one thing early and another late, as what it fells outright is not there to burn.
export class HallWorth {
  // Each is some two thirds of what it does (1 January 2027), and is raised as the spell is made better. One of five
  // Burning Hands meets nobody since the ogres come by two and no more, where there was always one of them before it.
  static readonly floors: Readonly<Record<SpellId, Floor>> = {
    magic_missile: { met: 90, harmed: 90, fell: 25 }, burning_hands: { met: 80, harmed: 80, fell: 55,
      burning: 15 },
    force_shield: { met: 7 }, flaming_sphere: { met: 65, harmed: 90, fell: 50, thrown: 65, burning: 25 },
    web: { met: 90, held: 35 },
    fireball: { met: 60, harmed: 80, fell: 65, thrown: 65 }, invulnerability: { met: 50 },
    protection_from_arrows: { met: 65 }, ray_of_frost: { met: 90, harmed: 12, cold: 60 },
    scorching_ray: { met: 90, harmed: 30, fell: 25, burning: 20 }, acid_arrow: { met: 90, harmed: 30, fell: 25 },
    grease: { met: 60, held: 40, thrown: 40 }, gust_of_wind: { met: 60, thrown: 80 },
    shatter: { met: 60, thrown: 80 }, lightning_bolt: { met: 60, harmed: 80, fell: 65 },
    ice_storm: { met: 60, harmed: 65, cold: 20 }, cone_of_cold: { met: 60, harmed: 80, fell: 65 },
  };
  // What is asked of it besides, and is not so yet. One that has come to it goes among the floors.
  static readonly wants: Readonly<Partial<Record<SpellId, Omit<Floor, 'met'>>>> = { scorching_ray: { harmed: 75 },
    cone_of_cold: { cold: 15 } };
  // Each thing in which a spell is under what is asked of it.
  static under({ cast, met, whom, ends }: Worth, { met: least = 0, ...of }: Partial<Floor>): string[] {
    return [...this.part(met, cast) < least ? [`met ${Math.round(this.part(met, cast))} < ${least}`] : [],
      ...Object.entries(of).filter(([end, n]) => this.part(ends[end] ?? 0, whom) < n)
        .map(([end, n]) => `${end} ${Math.round(this.part(ends[end] ?? 0, whom))} < ${n}`)];
  }
  private static part(n: number, all: number): number { return n / (all || 1) * 100; }
  static readonly ages = ['early', 'late'] as const;
  private static where?: { room: Hall; ground: Ground };
  private static hall(): { room: Hall; ground: Ground } {
    if (this.where) { return this.where; }
    const room = HallRoom.told(ArenaSheets.sheet(ArenaBook.all.laid('hall-of-the-tree', 'one')));
    return this.where = { room, ground: HallRoom.ground(room) };
  }
  // The run that one is cast in. Another spell, which it has not, stands in the place of the missile, and so there is
  // none.
  private static of(age: Age, spell: SpellId, late: Kept): Kept {
    const own = spell === 'magic_missile', { start } = this.hall().room, bare = { spells: own ? [] : [spell], found: [], charms: {}, whole: true,
      got: 0, things: [], ...!own && { primary: (spell === 'fireball' ? 'web' : 'fireball') as SpellId } } as const;
    // Early is the fifth level, a minute in; and for what the books teach later, as many seconds after as a run takes.
    const level = Math.max(5, 2 * (Content.abilities.find(a => a.id === spell)?.spell?.level ?? 0) - 1);
    return age === 'late' ? { ...late, ...bare, foes: [...late.foes, ...this.comers(spell, late.at)] } : { ...bare, tick: (60 + (level - 5) * 8) * HallClock.ticks,
      at: start, level, foes: this.comers(spell, start), gold: [] };
  }
  // Early nobody shoots and nobody casts yet, and a ward against those has a few who do about it.
  private static comers(spell: SpellId, [x, y]: Place): KeptFoe[] {
    const kind = spell === 'invulnerability' ? 'adept' : spell === 'protection_from_arrows' ? 'archer' : undefined;
    return kind ? Array.from({ length: 6 }, (_, n): KeptFoe =>
      [kind, false, 900 + n, x + Math.cos(n) * 8, y + Math.sin(n) * 8, 9]) : [];
  }
  static async tells(age: Age, spell: SpellId, { runs, seconds }: { runs: number;
    seconds: number }): Promise<Worth> {
    const late = await Bun.file(`${import.meta.dir}/hall-late.json`).json() as Kept, tally = new HallTally(spell);
    for (let n = 0; n < runs; n++) { this.plays(tally, this.of(age, spell, late), { key: `worth-${n}`, seconds }); }
    return { spell, age, ...tally.sums() };
  }
  private static plays(tally: HallTally, kept: Kept, { key, seconds }: { key: string; seconds: number }): void {
    const { room, ground } = this.hall(), run = new HallRun(key, ground, room), draws = new HallDraws(`${key}:hand`);
    run.resumes(kept);
    const hand = new HallHand('circles', run, ground, kept.at);
    hand.home = kept.at;
    tally.begins();
    // No level is won in it, which would bring something else.
    for (let i = 0; i < seconds * HallClock.ticks; i++) {
      run.got = 0;
      const { at, hand: does } = hand.next(() => draws.of('takes', run.level));
      const said: readonly Receipt[] = run.on(at, { ...does, signs: undefined });
      tally.on(run.fight, said.filter(r => r.kind !== 'harms' || r.by === HallNames.you || r.who === HallNames.you));
    }
  }
  static table(all: readonly Worth[]): string {
    const { ends } = HallTally, head = ['', 'cast', 'met', 'whom', ...ends].map((w, i) => i ? w.padStart(8) : w.padEnd(24));
    return [head.join(''), ...all.map(({ spell, cast, met, whom, ends: of }) => [spell.padEnd(24), ...[String(cast),
      `${Math.round(met / (cast || 1) * 100)}%`, (whom / (cast || 1)).toFixed(1),
      ...ends.map(e => of[e] ? `${Math.round(of[e] / (whom || 1) * 100)}%` : '-')].map(w => w.padStart(8))].join(''))]
      .join('\n');
  }
  private static async every(runs: string, seconds: string, spells: string): Promise<Worth[]> {
    const of = Math.max(1, Math.min(3, availableParallelism() - 3));
    const parts = Array.from({ length: of }, (_, n) => Bun.spawn(['bun', '--smol', import.meta.path, runs, seconds, spells,
      `${n}`, `${of}`], { stdout: 'pipe', stderr: 'inherit' }));
    return (await Promise.all(parts.map(p => new Response(p.stdout).json() as Promise<Worth[]>))).flat();
  }
  static async start([runs = '4', seconds = '20', spells = '', n, of]: readonly string[]): Promise<void> {
    const ids = (spells ? spells.split(',') : Object.keys(HallLessons.all)) as SpellId[], all: Worth[] = [];
    if (n && of) {
      const mine = ids.flatMap(id => this.ages.map(age => ({ id, age })))
        .filter((_, i) => i % Number(of) === Number(n));
      for (const { id, age } of mine) {
        all.push(await this.tells(age, id, { runs: Number(runs), seconds: Number(seconds) }));
      }
      console.log(JSON.stringify(all));
      return;
    }
    const those = await this.every(runs, seconds, spells);
    for (const age of this.ages) {
      console.log(`${age}\n${this.table(ids.map(id => those.find(w => w.spell === id && w.age === age)!))}\n`);
    }
    for (const one of those.filter(w => w.age === 'late')) {
      const under = this.under(one, this.floors[one.spell]), wants = this.under(one, this.wants[one.spell] ?? {});
      if (under.length) { console.log(`${one.spell} is under its floor: ${under.join(', ')}`); }
      if (wants.length) { console.log(`${one.spell} does not do yet what is asked: ${wants.join(', ')}`); }
    }
  }
}
if (import.meta.main) { await HallWorth.start(process.argv.slice(2)); }
