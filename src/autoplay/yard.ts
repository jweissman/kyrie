import type { ItemCatalog } from '../item-catalog';
import { Battle } from '../battle';
import { Content } from '../content';
import { CreatureStore } from '../creature-store';
import { Tactics } from '../tactics';
import type { Creature } from '../creature';
import type { CombatEvent } from '../model';

// A rung: who is met, how many, at what level, and the one thing it tests where it tests one above all.
export interface Rung { id: string; kind: string; level: number; count: number; says: string;
  tests?: 'armour' | 'many' }
// A ladder: a named run of seeded fights, climbed in order. The yard's own rises in danger (Yard.rising); another may
// be any trial a build is set (a constrained start's arena, which most builds should not climb: the owner, 1 December),
// and a census over builds can count the share that climb it.
export interface Ladder { id: string; rungs: readonly Rung[] }
export type Weakness = 'armour' | 'many' | 'slow' | 'soft' | 'slight';
export type Strength = 'hard' | 'quick' | 'swift';
// What the ladder showed of one build.
export interface Reading {
  // The highest rung won more often than not (-1 for none), and the first fought above it and lost; and each rung's
  // wins in its best of three (none where it was not fought).
  ladder: Ladder; stands: number; falls?: number;
  // The lead's own turns in a fight won, on the mean (none where none was won).
  rounds?: number;
  // Harm by kind: what the company dealt, and what the lead took, over every fight.
  dealt: Record<string, number>; taken: Record<string, number>;
  // The share of the lead's blows that landed on the armoured rung; of the foes' blows that landed on the lead; and of
  // the foes that acted before the lead in a fight's first round.
  landed: number; struck: number; late: number;
  weaknesses: Weakness[]; strengths: Strength[]; won: number[]; fights: number; ms: number;
}
interface Tally {
  dealt: Record<string, number>; taken: Record<string, number>; swings: number; hits: number; against: number;
  landedOn: number; late: number[]; rounds: number[]; fights: number;
}
interface Bout { catalog: ItemCatalog; ours: Creature[]; lead: string; tally: Tally; ladder: Ladder }

// The yard (the owner, 1 December: "people love configuring their little war machine"): the company as it is set up
// now (what each carries and wears, their perks and traits, who goes with them) played headlessly up a ladder of
// fights of rising danger, and what it shows said back: how far up the ladder it stands, how long a win takes, the
// harm it deals and takes, and what it is weak to. It decides nothing and changes nothing: a master-at-arms' reckoning
// of a build, said by Sparring.words (src/autoplay/sparring.ts); a spec-level function until fights are fast enough
// to run it as an act (OR-6305).
// Every fight is seeded by its ladder, rung and trial alone, never by the build, so the same build is always read the
// same, and two builds meet the same dice: a difference between their readings is a difference between the builds.
export class Yard {
  // Rising danger, ordered by how often a first- to fifth-level warrior, mage and cleric each beat it (the calibration
  // of 1 December, six trials of each of 22 candidate rungs). The armoured and the many sit among foes of a danger like
  // theirs, so a build that falls to them and beats a rung above is weak to them.
  static readonly rising: Ladder = { id: 'rising', rungs: [
    { id: 'rat', kind: 'rat', level: 1, count: 1, says: 'a rat' },
    { id: 'wolf', kind: 'wolf', level: 1, count: 1, says: 'a wolf' },
    { id: 'goblins', kind: 'goblin', level: 1, count: 2, says: 'two goblins' },
    { id: 'ghoul', kind: 'ghoul', level: 2, count: 1, says: 'a ghoul' },
    { id: 'bear', kind: 'bear', level: 1, count: 1, says: 'a bear' },
    { id: 'wolves', kind: 'wolf', level: 1, count: 3, says: 'three wolves' },
    { id: 'soldier', kind: 'clockwork_soldier', level: 1, count: 1, says: 'a soldier in plate', tests: 'armour' },
    { id: 'gnoll', kind: 'gnoll', level: 1, count: 1, says: 'a gnoll' },
    { id: 'band', kind: 'goblin', level: 1, count: 4, says: 'four goblins at once', tests: 'many' },
    { id: 'troll', kind: 'troll', level: 3, count: 1, says: 'a young troll' },
    { id: 'owlbear', kind: 'owlbear', level: 4, count: 1, says: 'an owlbear' },
    { id: 'gnolls', kind: 'gnoll', level: 2, count: 3, says: 'three gnolls' },
    { id: 'old_troll', kind: 'troll', level: 5, count: 1, says: 'a troll in its strength' },
  ] };
  // Fights a rung, at most: few, for speed (a reading is asked again and again as a build changes).
  static readonly trials = 3;
  private static readonly content = new Content('yard');
  private static readonly foes = new Map<string, Creature[]>();
  // The ladder climbed by a company (its first the one the reading is of), each as fresh as from a night's rest. The
  // climb ends at the second rung lost running; a rung that tests something is fought whether or not it is reached.
  static read(catalog: ItemCatalog, company: readonly Creature[], ladder: Ladder = Yard.rising): Reading {
    const began = performance.now(), lead = company[0]!.id;
    const ours = company.map(c => ({ ...c, state: { ...c.state, hp: c.base.maxHp, conditions: [] } }));
    const bout: Bout = { catalog, ours, lead, tally: { dealt: {}, taken: {}, swings: 0, hits: 0, against: 0,
      landedOn: 0, late: [], rounds: [], fights: 0 }, ladder };
    const won: number[] = [];
    let lost = 0;
    for (const [i, rung] of ladder.rungs.entries()) {
      if (lost >= 2 && !rung.tests) { continue; }
      won[i] = this.rung(bout, rung);
      lost = this.beat(won[i]) ? 0 : lost + 1;
    }
    return { ...this.reading(bout.tally, won, ladder), ms: performance.now() - began };
  }
  static beat(wins: number | undefined): boolean { return (wins ?? 0) * 2 > this.trials; }
  // A rung fought as the best of its trials, stopped once the rest could not change it (two of three won or lost).
  private static rung(bout: Bout, rung: Rung): number {
    let wins = 0;
    for (let t = 0; t < this.trials && wins * 2 <= this.trials && (t - wins) * 2 <= this.trials; t++) {
      wins += this.fight(bout, rung, t) ? 1 : 0;
    }
    return wins;
  }
  // What the ladder shows a build strong in, by the same measures: foes' blows that mostly fail on the lead (under a
  // fifth: plate on a warrior), the lead first to act against most foes, or wins in a round or two.
  private static strengths(r: Omit<Reading, 'ms' | 'weaknesses' | 'strengths'>): Strength[] {
    return [...r.struck > 0 && r.struck < 0.2 ? ['hard' as const] : [], ...r.late < 0.3 ? ['quick' as const] : [],
      ...r.rounds !== undefined && Math.round(r.rounds) <= 2 ? ['swift' as const] : []];
  }
  private static reading(t: Tally, won: number[], ladder: Ladder): Omit<Reading, 'ms'> {
    const stands = won.findLastIndex(w => this.beat(w));
    const falls = won.findIndex((w, i) => i > stands && w !== undefined && !this.beat(w));
    const r = { ladder, stands, ...falls >= 0 ? { falls } : {},
      ...t.rounds.length ? { rounds: this.mean(t.rounds) } : {},
      dealt: t.dealt, taken: t.taken, landed: t.swings ? t.hits / t.swings : 0,
      struck: t.against ? t.landedOn / t.against : 0, late: this.mean(t.late), won, fights: t.fights };
    return { ...r, weaknesses: this.weaknesses(r), strengths: this.strengths(r) };
  }
  private static mean(xs: number[]): number { return xs.length ? xs.reduce((n, x) => n + x, 0) / xs.length : 0; }
  // A testing rung lost while one above it is won.
  private static beyond(r: Pick<Reading, 'won' | 'stands' | 'ladder'>, tests: Rung['tests']): boolean {
    const i = r.ladder.rungs.findIndex(x => x.tests === tests);
    return i >= 0 && !this.beat(r.won[i]) && r.stands > i;
  }
  // What the ladder shows a build weak to, each measured against the rest of the build's own climb, not a number alone:
  // a testing rung lost while one above it is won (the armoured, by blows that mostly fail on it); foes mostly first
  // to act; blows that land on the lead more than on a warrior in mail in the calibration; or wins that take long.
  private static weaknesses(r: Omit<Reading, 'ms' | 'weaknesses' | 'strengths'>): Weakness[] {
    return [
      ...this.beyond(r, 'armour') && r.landed < 0.5 ? ['armour' as const] : [],
      ...this.beyond(r, 'many') ? ['many' as const] : [],
      ...r.late > 0.6 ? ['slow' as const] : [],
      ...r.struck > 0.4 ? ['soft' as const] : [],
      ...Math.round(r.rounds ?? 0) > 6 ? ['slight' as const] : []];
  }
  private static fight(bout: Bout, rung: Rung, trial: number): boolean {
    const foes = this.foesOf(bout.catalog, bout.ladder === Yard.rising ? rung.id : `${bout.ladder.id}_${rung.id}`, rung), store = new CreatureStore(bout.catalog, [...bout.ours, ...foes]);
    const battle = Battle.encounter(store, [...bout.ours.map(c => ({ creatureId: c.id, team: 'fighters' as const })),
      ...foes.map(c => ({ creatureId: c.id, team: 'goblins' as const }))],
    { seed: `${this.seeded(bout.ladder)}${rung.id}:${trial}`, maxTurns: 300, rehearsed: true });
    const company = new Set(bout.ours.map(c => c.id));
    for (let legal = battle.legalCommands(); legal.length; legal = battle.legalCommands()) {
      battle.step(company.has(battle.view.actor) ? Tactics.choose(battle.view, battle.plain(legal)) : battle.chosen());
    }
    const win = battle.state.outcome === 'fighters';
    this.count(battle.events, { company, bout, rung, win });
    return win;
  }
  // The yard's own ladder is seeded as it was first calibrated; any other by its name as well.
  private static seeded(ladder: Ladder): string { return ladder === Yard.rising ? 'yard:' : `yard:${ladder.id}:`; }
  // The foes of a rung, made once: the same whoever meets them.
  private static foesOf(catalog: ItemCatalog, key: string, rung: Rung): Creature[] {
    let had = this.foes.get(key);
    if (!had) {
      had = Array.from({ length: rung.count }, (_, i) => this.content.createCreature(catalog, `yard_${key}_${i}`,
        { raceId: rung.kind as 'human', level: rung.level }));
      this.foes.set(key, had);
    }
    return had;
  }
  private static count(events: CombatEvent[], at: { company: Set<string>; bout: Bout; rung: Rung; win: boolean }) {
    const { company, bout: { lead, tally }, rung } = at;
    tally.fights++;
    let turns = 0;
    for (const e of events) {
      if (e.type === 'initiative' && tally.late.length < tally.fights) {
        const foes = e.order.filter(o => !company.has(o.id)), first = e.order.findIndex(o => o.id === lead);
        tally.late.push(foes.length ? e.order.slice(0, Math.max(0, first)).filter(o => !company.has(o.id)).length
          / foes.length : 0);
      } else if (e.type === 'action' && e.command.actor === lead) { turns++; }
      else if (e.type === 'damage' && e.amount > 0) { this.harm(e, company, at.bout); }
      else if (e.type === 'attack') {
        if (e.actor === lead && rung.tests === 'armour') { tally.swings++; tally.hits += e.success ? 1 : 0; }
        if (e.target === lead && !company.has(e.actor)) { tally.against++; tally.landedOn += e.success ? 1 : 0; }
      }
    }
    if (at.win) { tally.rounds.push(turns); }
  }
  private static harm(e: Extract<CombatEvent, { type: 'damage' | 'heal' }>, company: Set<string>, bout: Bout) {
    const kind = e.damageType ?? 'harm', t = bout.tally;
    if (company.has(e.actor) && !company.has(e.target)) { t.dealt[kind] = (t.dealt[kind] ?? 0) + e.amount; }
    if (e.target === bout.lead && !company.has(e.actor)) { t.taken[kind] = (t.taken[kind] ?? 0) + e.amount; }
  }
}
