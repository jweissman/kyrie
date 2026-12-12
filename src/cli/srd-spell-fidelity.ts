import srd from '../../data/sources/srd35/spells.json';
import concordance from '../../data/sources/srd35/concordance.json';
import { Amounts } from '../rules/amounts';
import { Lasting } from '../rules/lasting';
import { Canon } from '../canon/canon';
import { CanonRuntime } from '../canon/canon-runtime';
import type { Ability } from '../rules/catalog-schema';
import type { Effect } from 'kyr-lang';
import { SpellResolution } from './srd-spell-resolution';

// A catalog spell against its Revised 3.5 SRD entry (data/sources/srd35, the concordance names which), field by
// field: its level on its tradition's list, its school, its harm's dice (their mean at caster levels 1, 5, 10 and 20)
// and kind, its save (the score it is made with, and what a success saves) and that save's difficulty, how it is
// aimed (an attack, a touch, a ray, or none), whether spell resistance answers it, what it falls on (itself, one,
// several, a cone, a burst, a line), and how long what it lays lasts. Each field is exact, converted (by a rule it
// names), differs (both values said), or n/a.
// The fields are graded three ways (the reviewer's atlas): structural (level and school), resolution (what is rolled
// and what it does), and play identity (the behaviours that make it recognisable, proved by a focused test the
// concordance names; unassessed until one does).
export type Verdict = 'exact' | 'converted' | 'differs' | 'n/a';
export interface SrdSpell {
  name: string; school: string; descriptors: string[]; levels: Record<string, number>; range: string; targets: string;
  duration: string; save: string; sr: string; attack?: string;
  damage?: { dice: string; per?: string; max?: string; type: string; plus?: string };
  heal?: { dice?: string; amount?: number; plus?: string; max?: string };
}
export interface Field { verdict: Verdict; ours: string; theirs: string }
export const spellFields = ['level', 'school', 'dice', 'type', 'save', 'dc', 'attack', 'resist', 'target', 'duration'] as const;
export type Grade = 'pass' | 'fail' | 'unsupported' | 'unassessed' | 'proved';
export interface Grades { structural: Grade; resolution: Grade; identity: Grade }
export type SpellRow = { id: string; srd: string; grades: Grades } & Record<typeof spellFields[number], Field>;
export class SpellFidelity {
  static readonly spells = srd.spells as unknown as Record<string, SrdSpell>;
  static readonly map = concordance.spells as unknown as Record<string, string>;
  static readonly identities = (concordance as { identities?: Record<string, string> }).identities ?? {};
  // A field's departure from the SRD by a rule the concordance names: read as converted, the rule said, not differs.
  static readonly conversions = (concordance as { conversions?: Record<string, Record<string, string>> })
    .conversions ?? {};
  static readonly structural = ['level', 'school'] as const;
  static readonly resolution = ['dice', 'type', 'save', 'dc', 'attack', 'resist', 'target', 'duration'] as const;
  static readonly levels = [1, 5, 10, 20];
  static rows(): SpellRow[] {
    return Object.entries(this.map).filter(([id]) => Canon.abilities[id]?.spell).map(([id, key]) => this.row(id, key));
  }
  static row(id: string, key: string, ability: Ability = Canon.abilities[id]!): SpellRow {
    // Catalog abilities may still be written in Kyr's effect language (`effect`) rather than as lowered `effects`.
    // Grade the executable ability the fight receives, not only one of its two authoring representations. Cure
    // Wounds already ran with the SRD's dice, scaling and target, but the ledger had called every one divergent.
    const executed = ability.effects ? ability : { ...ability, effects: CanonRuntime.ability(id, ability).effects };
    const s = this.spells[key]!, level = this.listed(s, ability.spell!.tradition), r = SpellResolution;
    const difficulty = r.dc(executed, s, level ?? ability.spell!.level);
    const fields = { level: this.level(ability, s), school: this.same(ability.spell!.school ?? '', s.school),
      dice: this.dice(executed, s), type: this.type(executed, s), save: this.save(executed, s),
      dc: level === undefined && (difficulty.ours || difficulty.theirs)
        ? { verdict: 'differs' as const, ours: difficulty.ours, theirs: this.missingList(ability.spell!.tradition) }
        : this.measured(difficulty), attack: this.measured(r.attack(executed, s)),
      resist: this.resist(executed, s),
      target: this.measured(r.target(id, executed, s)), duration: this.same(this.lasts(executed, s), this.theirs(s)) };
    for (const [field, rule] of Object.entries(this.conversions[id] ?? {})) {
      const f = fields[field as keyof typeof fields];
      if (f?.verdict === 'differs') { fields[field as keyof typeof fields] = { verdict: 'converted', ours: rule, theirs: f.theirs }; }
    }
    return { id, srd: key, ...fields, grades: this.graded(id, ability, fields) };
  }
  private static measured(m: { ours: string; theirs: string }): Field { return this.same(m.ours, m.theirs); }
  private static passes(f: Record<string, Field>, keys: readonly string[]): boolean {
    return keys.every(k => f[k]!.verdict !== 'differs');
  }
  // Its three grades: a grade passes when none of its fields differs; resolution is unsupported where the catalog
  // says Westernesse cannot execute it; play identity is proved only by a focused test the concordance names.
  private static graded(id: string, a: Ability, f: Record<typeof spellFields[number], Field>): Grades {
    return { structural: this.passes(f, this.structural) ? 'pass' : 'fail',
      resolution: a.unsupported ? 'unsupported' : this.passes(f, this.resolution) ? 'pass' : 'fail',
      identity: this.identities[id] ? 'proved' : 'unassessed' };
  }
  // Faithful in structure and resolution both (play identity is reported beside, proved one entry at a time).
  static faithful(row: SpellRow): boolean { return row.grades.structural === 'pass' && row.grades.resolution === 'pass'; }
  private static same(ours: string, theirs: string): Field {
    return { verdict: !ours && !theirs ? 'n/a' : ours === theirs ? 'exact' : 'differs', ours, theirs };
  }
  // The comparison list for the current spell-selection callings: the sorcerer's and wizard's, or the cleric's.
  // No other class or domain supplies a level to a list on which the spell does not appear.
  static listed(s: SrdSpell, tradition: 'arcane' | 'divine'): number | undefined {
    return tradition === 'arcane' ? s.levels['Sor/Wiz'] : s.levels.Clr;
  }
  private static missingList(tradition: 'arcane' | 'divine'): string {
    return tradition === 'arcane' ? 'not on Sor/Wiz list' : 'not on Clr list';
  }
  private static level(a: Ability, s: SrdSpell): Field {
    const listed = this.listed(s, a.spell!.tradition);
    const theirs = listed === undefined ? this.missingList(a.spell!.tradition) : String(listed);
    return this.same(String(a.spell!.level), theirs);
  }
  private static harm(a: Ability): Effect | undefined {
    return a.effects?.find(e => ['damage', 'drain'].includes(e.kind)) ?? a.effects?.find(e => e.kind === 'heal');
  }
  // The mean of its harm (or healing) at each caster level, as the catalog's expression and as the SRD writes it.
  private static dice(a: Ability, s: SrdSpell): Field {
    const e = this.harm(a), theirs = s.damage ?? s.heal;
    const ours = e && 'amount' in e ? this.levels.map(l => this.mean(e, l)).join('/') : '';
    return this.same(ours, theirs ? this.levels.map(l => this.srdMean(theirs, l)).join('/') : '');
  }
  private static mean(e: Effect, level: number): string {
    const amount = (e as { amount: { kind: string; expression?: string; value?: number } }).amount;
    const text = amount.kind === 'literal' ? String(amount.value) : amount.expression!;
    try {
      return String(Amounts.mean(text, { level, castingLevel: level, castingScore: 10, bonusSpellDC: 0, hitDice: level,
        strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 10, charisma: 10 }));
    } catch { return text; }
  }
  static srdMean(d: { dice?: string; amount?: number; per?: string; max?: string; plus?: string },
    level: number): string {
    if (d.amount !== undefined) { return String(d.amount); }
    const dice = d.dice!;
    const [count, sides] = dice.split(/[d+]/).map(Number) as [number, number];
    const flat = Number(dice.split('+')[1] ?? 0), die = (sides + 1) / 2;
    const most = d.max ? Number(d.max.split('d')[0]) : Infinity;
    const times = d.per === 'level' ? Math.min(level, most) : d.per === 'two levels' ? Math.min(Math.floor(level / 2), most) : 1;
    const cap = Number(d.plus?.match(/(\d+)$/)?.[1] ?? Infinity), plus = d.plus ? Math.min(level, cap) : 0;
    return String(count * die * times + flat + plus);
  }
  static readonly energies: Record<string, string[]> = { fire: ['fire'], cold: ['cold'], acid: ['acid'],
    electricity: ['lightning', 'electric'], sonic: ['sonic', 'thunder'], force: ['force'], negative: ['necrotic'],
    positive: ['radiant'] };
  private static type(a: Ability, s: SrdSpell): Field {
    const e = this.harm(a), ours = e && 'damageType' in e ? String(e.damageType) : '';
    const theirs = s.damage && s.damage.type !== 'untyped' ? s.damage.type : '';
    if (!theirs) { return { verdict: 'n/a', ours, theirs: s.damage ? 'untyped' : '' }; }
    return { verdict: this.energies[theirs]?.includes(ours) ? 'exact' : 'differs', ours, theirs };
  }
  // What it is saved with (the score, and whether a success halves or negates), the SRD's Fortitude, Reflex and Will
  // read as the scores the catalog's saves of those names use. A save named for what it guards against (paralysis,
  // sleep, charm, fear: what an immunity reads) keeps its name: converted, if a success does what the SRD's does.
  private static save(a: Ability, s: SrdSpell): Field {
    const m = s.save.match(/^(Fortitude|Reflex|Will) (half|negates|partial)/i);
    const outcome = m && (m[2] === 'half' ? 'half' : 'negates');
    const theirs = m ? `${Canon.rules.saveKinds[m[1]!.toLowerCase()]} ${outcome}` : '';
    const effect = a.effects?.find(e => 'save' in e && e.save) as { save?: { kind: string; success?: string } } | undefined;
    const kind = a.resist?.kind ?? effect?.save?.kind, half = a.effects?.some(e => 'onResist' in e && e.onResist === 'half')
      || effect?.save?.success === 'half';
    const field = this.same(kind ? `${Canon.rules.saveKinds[kind]} ${half ? 'half' : 'negates'}` : '', theirs);
    const named = kind && !a.resist && !SpellFidelity.plain.includes(kind);
    return named && field.verdict === 'differs' && outcome === (half ? 'half' : 'negates')
      ? { verdict: 'converted', ours: `${kind} ${outcome}`, theirs } : field;
  }
  static readonly plain = ['fortitude', 'reflex', 'will', 'magic'];
  // Whether it allows spell resistance (see SpellResistance): the SRD's "Yes" where the first thing it says is not
  // harmless nor of objects only (Kyr's fight holds no objects), against the spell's own `resistance`.
  private static resist(a: Ability, s: SrdSpell): Field {
    const theirs = /^yes\s*(;|$)/i.test(s.sr.trim()) ? 'yes' : '';
    return this.same(a.spell?.resistance ? 'yes' : '', theirs);
  }
  // How long what it lays lasts, at the same four casting levels as harm. The former census called every duration
  // of twenty rounds or more `long`, falsely making a minute, ten minutes and an hour the same spell duration.
  private static lasts(a: Ability, s: SrdSpell): string {
    const laid = a.effects?.find(e => e.kind === 'apply');
    if (laid?.kind !== 'apply') { return 'instant'; }
    // Acid Arrow deals its first round of harm immediately, then its applied acid accounts for the additional
    // rounds. Compare the whole spell duration, not only the lingering condition.
    const first = /^1 round \+/.test(s.duration.toLowerCase()) && a.effects?.some(e => e.kind === 'damage') ? 1 : 0;
    return this.duration(this.levels.map(level => first + Lasting.at(laid.duration, level)));
  }
  private static theirs(s: SrdSpell): string {
    const d = s.duration.toLowerCase();
    if (d.startsWith('instantaneous')) { return 'instant'; }
    if (d === '1 round + 1 round per three levels') {
      return this.duration(this.levels.map(level => 1 + Math.floor(level / 3)));
    }
    const scaled = d.match(/^(\d+)\s+(rounds?|min(?:ute)?s?[.]?|hours?)\/level/);
    if (scaled) {
      const unit = scaled[2]!, multiplier = unit.startsWith('round') ? 1 : unit.startsWith('hour') ? 600 : 10;
      return this.duration(this.levels.map(level => Number(scaled[1]) * multiplier * level));
    }
    const day = d.match(/^one day\/level/);
    if (day) { return this.duration(this.levels.map(level => 14_400 * level)); }
    const fixed = d.match(/^(\d+)\s+(rounds?|min(?:ute)?s?[.]?|hours?)(?:\s|$)/);
    if (fixed) {
      const unit = fixed[2]!, multiplier = unit.startsWith('round') ? 1 : unit.startsWith('hour') ? 600 : 10;
      return this.duration(this.levels.map(() => Number(fixed[1]) * multiplier));
    }
    return d.replace(/\s*\(d\).*$/, '');
  }
  private static duration(rounds: number[]): string { return `${rounds.join('/')} rounds`; }
}
