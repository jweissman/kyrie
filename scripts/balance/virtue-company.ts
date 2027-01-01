import '../../src/boot/preload';
import { Battle } from '../../src/battle';
import { CombatProjection } from '../../src/combat-projection';
import { Content } from '../../src/content';
import { HeavyBlow } from '../../src/heavy-blow';
import { ItemCatalog } from '../../src/item-catalog';
import type { CombatEvent, Command, Fighter, Team } from '../../src/model';
import { Virtues } from '../../src/virtues/virtues';

// Virtues borne in a fight (the closing experiment of 29 December, DR-592): the same people met on the same seeds, and
// only what one side bears changed. Both sides fight by the game's own tactics, each on either side of the field as
// often as the other, and everything told is read from the fights' own events.
//   bun scripts/balance/virtue-company.ts [--read=bearers|ring|own|deaf] [--of=warrior,cleric] [--levels=1,5,9]
//     [--fights=200] [--from=0]
export type Borne = readonly (readonly string[])[];
// How many fights, and from which seed, so that figures settled on some are read again on others. deaf: with what the
// virtues incline their bearers to taken away and all else left (Virtues.within), for how much of it was choosing.
export interface Trials { fights: number; from?: number; deaf?: boolean }
export interface Meeting {
  // The callings of either side, its first the one read; and what each of them bears, by place, on either side (own:
  // the one virtue of each one's role).
  company: readonly string[]; level: number; bears: Borne | 'own'; against?: Borne;
}
type Counts = Record<string, number>;
// A fight's means: what the side gave, took and mended, and what its first alone did (own, hers); what the other side
// mended (theirs); blows its first took for another (between); the rounds to the end. And of its first's acts, the
// share of each kind and of each by name (acts, did), whom its harm was aimed at (at, by place), and how often that was
// the foe with the least of its life left, where one of several was hurt (weakest).
export interface Told {
  won: number; rounds: number; given: number; taken: number; mended: number; own: number; hers: number; theirs: number;
  between: number; acts: Counts; did: Counts; at: Counts; weakest: number; wins: number[];
}
interface Aims { weak: number; of: number }
export class VirtueCompany {
  static readonly turns = 240;
  private static side(m: Meeting, seed: string, side: 'us' | 'them', team: Team): Fighter[] {
    const bears = side === 'us' ? m.bears : m.against ?? [];
    return m.company.map((classId, i) => {
      const id = `${side}${i}`, content = new Content(`virtues:${seed}:${i}`);
      const who = CombatProjection.fighter(ItemCatalog.canon, content.createCreature(ItemCatalog.canon, id,
        { raceId: 'human', classId, level: m.level }, id), team);
      return Virtues.bear(who, bears === 'own' ? [Virtues.own(who)] : bears[i] ?? []);
    });
  }
  // What an act is, by what its effects do: of two kinds, the first of them here.
  static kind(id: string): string {
    const effects = Content.ability(id)?.effects ?? [];
    if (HeavyBlow.screens(Content.ability(id))) { return 'shields'; }
    if (effects.some(e => e.kind === 'heal' || e.kind === 'revive')) { return 'mends'; }
    if (effects.some(e => e.kind === 'apply' && e.target === 'enemy') && id.startsWith('virtue_')) { return 'hinders'; }
    if (effects.some(e => ['attack', 'damage', 'drain'].includes(e.kind))) { return 'strikes'; }
    return effects.some(e => e.kind === 'apply' && e.target === 'enemy') ? 'hinders' : 'readies';
  }
  private static aimed(fighters: readonly Fighter[], { ability, target }: Command, aims: Aims): void {
    const foes = fighters.filter(f => f.id.startsWith('them') && f.hp > 0), life = foes.map(f => f.hp / f.maxHp);
    const i = foes.findIndex(f => f.id === target), least = Math.min(...life);
    if (i < 0 || foes.length < 2 || least === 1 || ['mends', 'shields'].includes(this.kind(ability))) { return; }
    aims.of++; aims.weak += Number(life[i] === least);
  }
  static fought(m: Meeting, seed: number, aims: Aims = { weak: 0, of: 0 }): { battle: Battle; team: Team } {
    const team = seed % 2 ? 'goblins' : 'fighters', of = String(seed >> 1);
    const us = this.side(m, of, 'us', team), them = this.side(m, of, 'them', seed % 2 ? 'fighters' : 'goblins');
    const battle = new Battle({ id: 'virtues', combatants: seed % 2 ? [...them, ...us] : [...us, ...them],
      abilities: Content.abilities, rehearsed: true }, `virtues:${of}`, this.turns);
    while (battle.offered.length) {
      const command = battle.chosen();
      if (command.actor === 'us0') { this.aimed(battle.view.combatants, command, aims); }
      battle.step(command);
    }
    return { battle, team };
  }
  private static add(to: Counts, key: string): void { to[key] = (to[key] ?? 0) + 1; }
  private static tally(t: Told, e: CombatEvent, company: readonly string[]): void {
    if (e.type === 'initiative') { t.rounds++; }
    else if (e.type === 'intercept' && e.actor === 'us0') { t.between++; }
    else if (e.type === 'heal' || e.type === 'damage') {
      const ours = e.target.startsWith('us'), first = e.actor === 'us0' ? e.amount : 0;
      if (e.type === 'damage') { t[ours ? 'taken' : 'given'] += e.amount; t.own += ours ? 0 : first; }
      else { t[ours ? 'mended' : 'theirs'] += e.amount; t.hers += first; }
    } else if (e.type === 'action' && e.command.actor === 'us0') {
      const { ability, target } = e.command;
      this.add(t.did, ability); this.add(t.acts, this.kind(ability));
      if (target.startsWith('them')) {
        const i = Number(target.slice(4));
        this.add(t.at, i ? company[i]! : 'first');
      }
    }
  }
  private static shares(counts: Counts): Counts {
    const all = Object.values(counts).reduce((n, x) => n + x, 0);
    return Object.fromEntries(Object.entries(counts).sort(([, a], [, b]) => b - a).map(([k, n]) => [k, n / all]));
  }
  static read(m: Meeting, { fights, from = 0, deaf }: Trials): Told {
    return Virtues.within(() => {
      const t: Told = { won: 0, rounds: 0, given: 0, taken: 0, mended: 0, own: 0, hers: 0, theirs: 0, between: 0,
        acts: {}, did: {}, at: {}, weakest: 0, wins: [] }, aims: Aims = { weak: 0, of: 0 };
      for (let seed = from; seed < from + fights; seed++) {
        const { battle, team } = this.fought(m, seed, aims), { outcome } = battle.view;
        t.wins.push(outcome === team ? 1 : outcome === 'draw' ? 0.5 : 0);
        battle.record.forEach(e => { this.tally(t, e, m.company); });
      }
      for (const key of ['rounds', 'given', 'taken', 'mended', 'own', 'hers', 'theirs', 'between'] as const) {
        t[key] /= fights;
      }
      return { ...t, won: this.mean(t.wins), weakest: aims.of ? aims.weak / aims.of : 0, acts: this.shares(t.acts),
        did: this.shares(t.did), at: this.shares(t.at) };
    }, deaf);
  }
  static mean(xs: readonly number[]): number { return xs.reduce((n, x) => n + x, 0) / xs.length; }
  // How far a mean may be out, nineteen times in twenty.
  static spread(xs: readonly number[]): number {
    const mean = this.mean(xs), square = this.mean(xs.map(x => (x - mean) ** 2));
    return 1.96 * Math.sqrt(square / xs.length);
  }
  // How much oftener one reading won than another of the same seeds, fight for fight, and how far that may be out.
  static over(a: Pick<Told, 'wins'>, b: Pick<Told, 'wins'>): { more: number; spread: number } {
    const each = a.wins.map((w, i) => w - b.wins[i]!);
    return { more: this.mean(each), spread: this.spread(each) };
  }
  static pct(n: number): string { return (100 * n).toFixed(0); }
  private static list(shares: Counts, most = 9): string {
    return Object.entries(shares).slice(0, most).map(([k, n]) => `${k} ${this.pct(n)}`).join(', ');
  }
  static line(name: string, t: Told, plain?: Told): string {
    const over = plain && plain !== t ? this.over(t, plain) : undefined;
    return `  ${name.padEnd(12)} won ${this.pct(t.won)} ±${this.pct(this.spread(t.wins))}`
      + (over ? ` (${over.more < 0 ? '' : '+'}${this.pct(over.more)} ±${this.pct(over.spread)})` : '')
      + `, ${t.rounds.toFixed(1)} rounds, gave ${t.given.toFixed(1)} (${t.own.toFixed(1)}), took ${t.taken.toFixed(1)}, `
      + `mended ${t.mended.toFixed(1)} (${t.hers.toFixed(1)}), they ${t.theirs.toFixed(1)}, between `
      + `${t.between.toFixed(2)}; ${this.list(t.acts)}; at ${this.list(t.at)}, the weakest ${this.pct(t.weakest)}; `
      + this.list(t.did, 5);
  }
  static readonly borne: readonly (readonly string[])[] = [[], ['sword', 'sword'], ['tree', 'tree'], ['sun', 'sun'],
    ['eye', 'eye'], ['moon', 'moon'], ['tree', 'sun'], ['sword', 'eye'], ['tree', 'moon']];
  // One of a company of three bearing two virtues, against the same three bearing none.
  static bearers(classId: string, level: number, trials: Trials): string {
    let plain: Told | undefined;
    return [`a ${classId} with a cleric and a mage, level ${level}, against the same (${trials.fights} fights)`,
      ...this.borne.map(bears => {
        const told = this.read({ company: [classId, 'cleric', 'mage'], level, bears: [bears] }, trials);
        return this.line(bears.join('+') || 'none', told, plain ??= told);
      })].join('\n');
  }
  // Three ways of fighting, each borne by one of two twins against each other's: who comes off the better.
  static readonly three = { burst: ['sword', 'sword'], reading: ['eye', 'moon'], keeping: ['tree', 'sun'] };
  static ring(classId: string, level: number, trials: Trials): Told[] {
    const { burst, reading, keeping } = this.three;
    return [[burst, reading], [reading, keeping], [keeping, burst]].map(([a, b]) =>
      this.read({ company: [classId], level, bears: [a!], against: [b!] }, trials));
  }
  static ringTold(classId: string, level: number, trials: Trials): string {
    const names = ['burst > reading', 'reading > keeping', 'keeping > burst'];
    return [`two ${classId}s, level ${level} (${trials.fights} fights a pair)`,
      ...this.ring(classId, level, trials).map((t, i) => this.line(names[i]!, t))].join('\n');
  }
  // A warrior, a cleric and a mage each bearing the one virtue of their role, against the same bearing none.
  static own(level: number, trials: Trials): string {
    const company = ['warrior', 'cleric', 'mage'];
    return this.line(`own, ${level}`, this.read({ company, level, bears: 'own' }, trials));
  }
}

if (import.meta.main) {
  const said = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
  const read = said.read ?? 'bearers';
  const trials = { fights: Number(said.fights ?? 200), from: Number(said.from ?? 0), deaf: read === 'deaf' };
  for (const level of (said.levels ?? '1,5,9').split(',').map(Number)) {
    if (read === 'own') { console.log(VirtueCompany.own(level, trials)); continue; }
    for (const id of (said.of ?? 'warrior,cleric').split(',')) {
      console.log(read === 'ring' ? VirtueCompany.ringTold(id, level, trials) : VirtueCompany.bearers(id, level, trials));
    }
  }
}
