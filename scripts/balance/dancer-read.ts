import '../../src/boot/preload';
import { Battle } from '../../src/battle';
import { CombatProjection } from '../../src/combat-projection';
import { Content } from '../../src/content';
import { ItemCatalog } from '../../src/item-catalog';
import type { CombatEvent, Fighter } from '../../src/model';
import { Dancers, type Dancer, type Hand } from './dancer';
import { VirtueCompany } from './virtue-company';

// How the laboratory's dancer fares (OR-13402): the same bodies on the same seeds, and only who fights, and how, is
// changed.
// One alone against one foe, or against the like of a calling, each on either side as often as the other where both are
// people; every figure told is read from the fights' own events.
//   bun scripts/balance/dancer-read.ts [--levels=1,5] [--fights=400] [--from=0] [--against=warrior,wolf]
//     [--of=follows,melee,warrior] [--clock]
// clock: fought on the clock, as play is unless a reader chooses rounds, and not in rounds.
export interface Trials { fights: number; from?: number }
export interface Fared {
  wins: number[]; rounds: number; given: number; taken: number; mended: number; acts: Record<string, number>;
  figures: Record<string, number>;
}
export class DancerRead {
  static readonly turns = 160;
  static clock = false;
  static readonly foes: Readonly<Record<number, readonly string[]>> = {
    1: ['wolf', 'snake', 'kobold_guard', 'gnoll_guard', 'zombie', 'boar', 'thief', 'mage'],
    5: ['wolf', 'bear', 'ghoul', 'zombie', 'panther', 'mummy', 'thief', 'cleric', 'warrior'] };
  // Who is read: the dancer who follows the figure, whichever it is, or one alone; a bard with no dance and a warrior,
  // by the game's own tactics; and by the name of an ability, the dancer who repeats that one step.
  static readonly hands: Readonly<Record<string, { classId: string; dances: boolean; hand: Hand; hollow?: true }>> = {
    follows: { classId: 'bard', dances: true, hand: 'figures' },
    reaps: { classId: 'bard', dances: true, hand: 'the Reaping' },
    mourns: { classId: 'bard', dances: true, hand: 'the Lament' },
    homeward: { classId: 'bard', dances: true, hand: 'the Homecoming' },
    // The same steps with nothing in them.
    hollow: { classId: 'bard', dances: true, hand: 'figures', hollow: true },
    plain: { classId: 'bard', dances: false, hand: 'tactics' },
    warrior: { classId: 'warrior', dances: false, hand: 'tactics' },
  };
  private static hand(name: string): { classId: string; dances: boolean; hand: Hand; hollow?: true } {
    return this.hands[name] ?? { classId: 'bard', dances: true, hand: name };
  }
  private static person(classId: string): boolean { return !!Content.classes[classId as keyof typeof Content.classes]; }
  // Whoever else is in it, by calling or by kind (wolf, or wolf:3 for one of its third level).
  private static other(against: string, level: number, seed: string, { id, team }: { id: string; team: Fighter['team'] }):
    Fighter {
    if (this.person(against)) {
      return Dancers.made({ classId: against, level, dances: false, hand: 'tactics' }, `${id}:${seed}`, { id, team });
    }
    const [raceId, at = level] = against.split(':');
    return CombatProjection.fighter(ItemCatalog.canon, new Content(`dancer:${id}:${seed}`).createCreature(
      ItemCatalog.canon, id, { raceId: raceId as 'human', level: Number(at) }), team);
  }
  // against: one foe, or several (warrior+cleric+mage), and then the one read has the rest of the like beside them.
  static begun(who: Dancer, against: string, seed: number): { battle: Battle; team: Fighter['team'] } {
    const foes = against.split('+'), people = foes.every(f => this.person(f)), swapped = people && seed % 2 === 1;
    const key = String(people ? seed >> 1 : seed);
    const sides = swapped ? ['goblins', 'fighters'] as const : ['fighters', 'goblins'] as const;
    const all = [Dancers.made(who, key, { id: 'who', team: sides[0] }),
      ...foes.slice(1).map((f, i) => this.other(f, who.level, key, { id: `friend${i}`, team: sides[0] })),
      ...foes.map((f, i) => this.other(f, who.level, key, { id: `foe${i}`, team: sides[1] }))];
    return { battle: new Battle({ id: 'dancer', combatants: swapped ? all.reverse() : all, abilities: Content.abilities,
      rehearsed: true, activeTime: this.clock }, `dancer:${key}`, this.turns * foes.length), team: sides[0] };
  }
  static fought(who: Dancer, against: string, seed: number): { battle: Battle; team: Fighter['team'] } {
    const { battle, team } = this.begun(who, against, seed);
    while (battle.offered.length) {
      battle.step(battle.acting === 'who' ? Dancers.chosen(battle, who.hand) : battle.chosen());
    }
    return { battle, team };
  }
  private static tally(t: Fared, e: CombatEvent): void {
    if (e.type === 'initiative') { t.rounds++; }
    else if (e.type === 'damage') {
      if (e.target === 'who') { t.taken += e.amount; } else if (e.target.startsWith('foe')) { t.given += e.amount; }
    }
    else if (e.type === 'heal' && e.target === 'who') { t.mended += e.amount; }
    else if (e.type === 'action' && e.command.actor === 'who') {
      t.acts[e.command.ability] = (t.acts[e.command.ability] ?? 0) + 1;
    } else if (e.type === 'status' && ['the_reaping', 'the_lament', 'the_homecoming'].includes(e.detail)) {
      t.figures[e.detail] = (t.figures[e.detail] ?? 0) + 1;
    }
  }
  static read(name: string, level: number, against: string, { fights, from = 0 }: Trials): Fared {
    return Dancers.within(() => {
      const t: Fared = { wins: [], rounds: 0, given: 0, taken: 0, mended: 0, acts: {}, figures: {} };
      for (let seed = from; seed < from + fights; seed++) {
        const { battle, team } = this.fought({ ...this.hand(name), level }, against, seed), { outcome } = battle.view;
        t.wins.push(outcome === team ? 1 : outcome === 'draw' ? 0.5 : 0);
        battle.record.forEach(e => { this.tally(t, e); });
      }
      for (const key of ['rounds', 'given', 'taken', 'mended'] as const) { t[key] /= fights; }
      for (const counts of [t.acts, t.figures]) { for (const id of Object.keys(counts)) { counts[id]! /= fights; } }
      return t;
    }, this.hand(name).hollow);
  }
  private static list(counts: Record<string, number>): string {
    return Object.entries(counts).sort(([, a], [, b]) => b - a).slice(0, 6).map(([k, n]) => `${k} ${n.toFixed(1)}`)
      .join(', ');
  }
  // Its share won, with its spread, and how much oftener than the first of those read, fight for fight.
  static won(name: string, t: Pick<Fared, 'wins'>, first = t): string {
    const { more, spread } = VirtueCompany.over(t, first), pct = VirtueCompany.pct;
    return `  ${name.padEnd(9)} won ${pct(VirtueCompany.mean(t.wins))} ±${pct(VirtueCompany.spread(t.wins))}`
      + (first === t ? '' : ` (${pct(more)} ±${pct(spread)})`);
  }
  private static line(name: string, t: Fared, first?: Fared): string {
    return `${this.won(name, t, first)}, ${t.rounds.toFixed(1)} rounds, gave ${t.given.toFixed(1)}, took `
      + `${t.taken.toFixed(1)}, mended ${t.mended.toFixed(1)}; ${this.list(t.acts)}; ${this.list(t.figures)}`;
  }
  static report(level: number, trials: Trials, { foes, of }: { foes: readonly string[]; of: readonly string[] }):
    string {
    const out: string[] = [], all = new Map(of.map(name => [name, { wins: [] as number[] }])), first = all.get(of[0]!);
    for (const against of foes) {
      const told = of.map(name => this.read(name, level, against, trials));
      out.push(`level ${level}, against ${against} (${trials.fights} fights from ${trials.from ?? 0})`,
        ...told.map((t, i) => this.line(of[i]!, t, told[0])));
      told.forEach((t, i) => { all.get(of[i]!)!.wins.push(...t.wins); });
    }
    return [...out, `level ${level}, against all of them (${first!.wins.length} fights)`,
      ...[...all].map(([name, t]) => this.won(name, t, first))].join('\n');
  }
}

if (import.meta.main) {
  const said = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
  DancerRead.clock = 'clock' in said;
  const trials = { fights: Number(said.fights ?? 400), from: Number(said.from ?? 0) };
  const of = (said.of ?? Object.keys(DancerRead.hands).join() + ',melee,inspire').split(',');
  for (const level of (said.levels ?? '1,5').split(',').map(Number)) {
    console.log(DancerRead.report(level, trials, { foes: said.against?.split(',') ?? DancerRead.foes[level] ?? [], of }));
  }
}
