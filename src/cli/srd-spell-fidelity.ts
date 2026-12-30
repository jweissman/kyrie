import { SavingThrows } from '../rules/saving-throws';
import { FieldSpells } from '../rules/field-spells';
import srd from '../../data/sources/srd35/spells.json';
import concordance from '../../data/sources/srd35/concordance.json';
import { Conditions } from '../ports/conditions';
import { Targeting } from '../rules/targeting';
import { Volley } from '../rules/volley';
import { Amounts } from '../rules/amounts';
import { Lasting } from '../rules/lasting';
import { CanonRuntime } from '../canon/canon-runtime';
import { Canon } from '../canon/canon';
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
  name: string; school: string; subschool?: string;
  descriptors: string[]; levels: Record<string, number>; range: string; targets: string;
  duration: string; save: string; sr: string; attack?: string;
  damage?: { dice: string; per?: string; max?: string; type: string; plus?: string };
  heal?: { dice: string; per?: string; plus?: string; max?: string };
}
export interface Field { verdict: Verdict; ours: string; theirs: string }
export const spellFields = ['level', 'school', 'dice', 'type', 'save', 'dc', 'attack', 'resist', 'target', 'duration'] as const;
export type { Grade, Grades } from '../handbook/srd-creature-fidelity';
import type { Grades } from '../handbook/srd-creature-fidelity';
export type SpellRow = { id: string; srd: string; grades: Grades } & Record<typeof spellFields[number], Field>;
export class SpellFidelity {
  static readonly lists: Record<string, string> = concordance.lists;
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
    // The authored effect language and the typed spelling have the same resolution in a fight.
    if (ability.effect && !ability.effects) {
      ability = { ...ability, effects: CanonRuntime.ability(id, ability).effects };
    }
    const s = this.spells[key]!, level = this.listed(s, ability.spell!.tradition), r = SpellResolution;
    // The flash is in front of one creature. The immediate globe bursts in a ten-foot radius.
    // Both subjects are explicit in the body of the spell, beyond the Effect header.
    const aim = s.name === 'Flare' ? { ...s, targets: 'One creature' }
      : s.name === 'Freezing Sphere' ? { ...s, targets: '10-foot-radius burst' } : s;
    // Grease's surface and Animate Rope's entanglement require Reflex in the body of the spell.
    const resolution = ['Grease', 'Animate Rope'].includes(s.name) ? { ...s, save: 'Reflex negates' } : s;
    const difficulty = r.dc(ability, resolution, level ?? ability.spell!.level);
    const fields = { level: this.level(ability, s), school: this.same(ability.spell!.school ?? '', s.school),
      dice: this.dice(ability, s), type: this.type(ability, s), save: this.save(ability, resolution),
      dc: level === undefined && (difficulty.ours || difficulty.theirs)
        ? { verdict: 'differs' as const, ours: difficulty.ours, theirs: this.missingList(ability.spell!.tradition) }
        : this.measured(difficulty), attack: this.measured(r.attack(ability, s)),
      resist: this.resist(ability, s),
      target: this.measured(r.target(id, ability, aim)), duration: this.same(this.lasts(ability), this.theirs(s)) };
    // These source headers defer to tables or combine an impact with a second damage roll.
    if (s.name === 'True Strike') { fields.duration = this.nextAttack(ability); }
    if (s.name === 'Meteor Swarm') { this.meteors(ability, fields); }
    if (s.name === 'Power Word Stun' || s.name === 'Power Word Blind') {
      fields.duration = this.words(ability, s.name);
    }
    for (const [field, rule] of Object.entries(this.conversions[id] ?? {})) {
      const f = fields[field as keyof typeof fields];
      if (f?.verdict === 'differs') { fields[field as keyof typeof fields] = { verdict: 'converted', ours: rule, theirs: f.theirs }; }
    }
    return { id, srd: key, ...fields, grades: this.graded(id, ability, fields) };
  }
  // True Strike runs through the end of the next round or the first attack roll, whichever comes first.
  private static nextAttack(a: Ability) {
    const e = a.effects?.[0], clock = this.lasts(a);
    const consumed = e?.kind === 'apply' && Conditions.of(e.status)?.hooks?.onAttackResolved?.some(h =>
      h.kind === 'remove' && h.target === 'self' && h.status === e.status);
    return this.same(consumed ? 'next attack or ' + clock : clock, 'next attack or 2/2/2/2 rounds');
  }
  // SRD 3.5, Power Word Blind and Power Word Stun. Compare all ranges including the last eligible HP.
  private static words(a: Ability, name: string) {
    const ours = (a.effects ?? []).map(e => {
      if (e.kind !== 'apply') { return e.kind; }
      const time = e.clock === 'until-removed' ? 'permanent' : e.clock ? e.clock : typeof e.duration === 'number'
        ? String(e.duration) : Amounts.text(e.duration).replace(/\s/g, '');
      return `${e.targetHp?.min}-${e.targetHp?.max} ${time}`;
    }).join(', ');
    return this.same(ours, name === 'Power Word Stun'
      ? '1-50 4d4, 51-100 2d4, 101-150 1d4' : '1-50 permanent, 51-100 10*(1d4+1), 101-200 1d4+1');
  }
  // SRD 3.5, Meteor Swarm. The extracted damage combines the impact dice with the fire descriptor.
  private static meteors(a: Ability, fields: Pick<SpellRow, 'dice' | 'type' | 'save' | 'target'>) {
    const damage = (a.effects ?? []).filter(e => e.kind === 'damage');
    const n = damage[0]?.count;
    const count = n ? Amounts.text(n) : '1';
    fields.dice = this.same(count + ' × ' + damage.map(e => Amounts.text(e.amount)).join(' + '), '4 × 2d6 + 6d6');
    fields.type = this.same(damage.map(e => e.damageType).join(' + '), 'bludgeoning + fire');
    const burst = Volley.burst(a.effects ?? [], a.area);
    const save = burst && !burst.shot.save && !a.resist ? burst.blast.save?.kind : undefined;
    fields.save = this.same(save ? `direct none, ${save} half otherwise` : '', 'direct none, reflex half otherwise');
    fields.target = { verdict: burst ? 'converted' : 'differs', ours: burst ? 'one shared aim' : fields.target.ours,
      theirs: 'four independently aimed spreads' };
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
    return tradition === 'arcane' ? s.levels['Sor/Wiz'] ?? s.levels.Wiz : s.levels.Clr;
  }
  private static missingList(tradition: 'arcane' | 'divine'): string {
    return tradition === 'arcane' ? 'not on wizard list' : 'not on Clr list';
  }
  private static level(a: Ability, s: SrdSpell): Field {
    const listed = this.listed(s, a.spell!.tradition);
    const theirs = listed === undefined ? this.missingList(a.spell!.tradition) : String(listed);
    return this.same(String(a.spell!.level), theirs);
  }
  private static harm(a: Ability): Effect | undefined {
    const direct = a.effects?.find(e => ['damage', 'drain'].includes(e.kind)) ?? a.effects?.find(e => e.kind === 'heal');
    if (direct) { return direct; }
    if (a.spell?.ignition && a.spell.onEntry && a.spell.zoneDuration) {
      return { kind: 'damage', target: 'enemies', damageType: 'fire', amount: a.spell.ignition };
    }
    // A reactive strike is measured per successful hit, like a ray. Its trigger needs separate play evidence.
    for (const e of a.effects ?? []) {
      if (e.kind !== 'apply') { continue; }
      const { strike, pursuit } = Conditions.of(e.status) ?? {};
      if (pursuit?.damage) { return { kind: 'damage', target: 'enemy', damageType: 'force', amount: pursuit.damage }; }
      if (strike) {
        return { kind: 'damage', target: 'enemy', damageType: strike.damageType, amount: strike.amount };
      }
    }
    return undefined;
  }
  // The mean of its harm (or healing) at each caster level, as the catalog's expression and as the SRD writes it.
  private static dice(a: Ability, s: SrdSpell): Field {
    const partial = a.effects?.find(e => e.kind === 'kill' && e.survive);
    const e = this.harm(a) ?? (partial?.kind === 'kill' && partial.survive
      ? { kind: 'damage' as const, damageType: 'untyped', amount: partial.survive, target: partial.target } : undefined);
    // Slay Living adds one per caster level to the damage left by a save (SRD, spells S).
    const theirs = s.name === 'Slay Living' && s.damage ? { ...s.damage, plus: 'level' } : s.damage ?? s.heal;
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
  static srdMean(d: { dice: string; per?: string; max?: string; plus?: string }, level: number): string {
    if (/^\d+$/.test(d.dice)) {
      return d.per === 'level' ? String(Math.min(level * Number(d.dice), Number(d.max ?? Infinity))) : d.dice;
    }
    const [count, sides] = d.dice.split(/[d+]/).map(Number) as [number, number];
    const flat = Number(d.dice.split('+')[1] ?? 0), die = (sides + 1) / 2;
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
    if (/^Will disbelief .*then Fortitude partial/.test(s.save)) {
      const death = a.effects?.find(e => e.kind === 'kill');
      const sequence = death?.survive && death.onResist === 'negate' && a.resist?.kind === 'will'
        && death.save?.kind === 'fortitude';
      return this.same(sequence ? 'Will then Fortitude partial' : '', 'Will then Fortitude partial');
    }
    const delayed = SavingThrows.delayed(a);
    if (/^Will disbelief/i.test(s.save)) {
      const disbelief = delayed === 'disbelief' || a.spell?.shadow && a.resist?.kind === 'will';
      return this.same(disbelief ? 'will disbelief' : a.effects?.find(e => e.save)?.save?.kind ?? '', 'will disbelief');
    }
    const m = s.save.match(/^(Fortitude|Reflex|Will) (half|negates|partial)/i);
    const outcome = m && m[2]!.toLowerCase();
    const theirs = m ? `${Canon.rules.saveKinds[m[1]!.toLowerCase()]} ${outcome}` : '';
    const effect = a.effects?.find(e => 'save' in e && e.save) as { save?: { kind: string; success?: string } } | undefined;
    const kind = delayed === 'negates' ? 'will' : a.resist?.kind ?? effect?.save?.kind;
    const half = a.effects?.some(e => 'onResist' in e && e.onResist === 'half')
      || effect?.save?.success === 'half';
    const saved = this.partial(a) ? 'partial' : half ? 'half' : 'negates';
    const field = this.same(kind ? `${Canon.rules.saveKinds[kind]} ${saved}` : '', theirs);
    const named = kind && !a.resist && !SpellFidelity.plain.includes(kind);
    return named && field.verdict === 'differs' && outcome === saved
      ? { verdict: 'converted', ours: `${kind} ${outcome}`, theirs } : field;
  }
  // A partial save leaves a consequence. Half damage alone is distinct from half damage with
  // a condition prevented, harm even on a save, or a lesser condition in place of a stronger one.
  private static partial(a: Ability) {
    const effects = a.effects ?? [];
    if (effects.some(e => e.save && ('survive' in e && e.survive || e.save.lesser
      || e.save.lesserStatus || e.save.harm))) { return true; }
    return effects.some(e => e.kind === 'damage' && effects.some(other =>
      other.kind === 'apply' && other.target === e.target && (a.resist
        ? e.onResist === 'half' && other.onResist === 'negate'
        : !e.save && !!other.save)));
  }
  static readonly plain = ['fortitude', 'reflex', 'will', 'magic'];
  // A harmless spell can encounter spell resistance when aimed at an unwilling creature.
  private static resist(a: Ability, s: SrdSpell): Field {
    if (/^yes or no; see text/i.test(s.sr)) {
      const conditional = a.spell?.willingAllies && a.spell.resistance && a.effects?.some(e => e.target === 'creature');
      return this.same(conditional ? 'unwilling' : '', 'unwilling');
    }
    const optional = /^yes\s*\(harmless(?:, object)?\)/i.test(s.sr.trim()) && (a.effects?.some(e => e.target === 'creature')
      || Targeting.positive(a.effects ?? []));
    const theirs = optional || /^yes\s*(;|$)/i.test(s.sr.trim()) ? 'yes' : '';
    return this.same(a.spell?.resistance ? 'yes' : '', theirs);
  }
  // How long what it lays lasts, at the same four casting levels as harm. The former census called every duration
  // of twenty rounds or more `long`, falsely making a minute, ten minutes and an hour the same spell duration.
  private static lasts(a: Ability): string {
    const field = a.world && a.spell?.field;
    if (field) {
      if (typeof field.duration === 'string') { return field.duration; }
      if (FieldSpells.uses(field, 1) !== undefined) {
        return this.levels.map(level => FieldSpells.uses(field, level)).join('/') + ' uses';
      }
      return this.duration(this.levels.map(level => 10 * FieldSpells.minutes(field, level)));
    }
    const zone = a.spell?.zoneDuration;
    if (zone) {
      const rounds = this.duration(this.levels.map(level => Lasting.at(zone, level)));
      return a.spell?.concentrate ? 'concentration + ' + rounds : rounds;
    }
    const sustain = a.spell?.sustain;
    if (typeof sustain === 'object') { return this.duration(this.levels.map(level => Lasting.at(sustain, level))); }
    if (sustain) { return `concentration (up to ${sustain} rounds)`; }
    // An instantaneous cast can leave a condition with its own clock. Dispel and Extend
    // already distinguish the two. Keep an explicitly dispellable effect under review.
    if (a.spell?.instantaneous && !a.effects?.some(e => e.kind === 'apply' && e.dispellable)) { return 'instant'; }
    // The ray drains immediately. Its alternate gift to an undead ally has its own clock.
    if (a.effects?.[0]?.kind === 'enervate') { return 'instant'; }
    const laid = a.effects?.find(e => e.kind === 'apply' || e.kind === 'summon' && e.duration !== undefined);
    if (!laid || !('duration' in laid) || !laid.duration) { return 'instant'; }
    if (laid.kind === 'apply' && laid.clock === 'until-removed') { return 'permanent'; }
    if (laid.kind === 'apply' && laid.escape && typeof laid.duration === 'number' && !laid.clock) {
      return `up to ${laid.duration} rounds, ${laid.escape.stat} DC ${laid.escape.difficulty} each turn`;
    }
    const duration = laid.duration;
    if (typeof duration !== 'number' && duration.kind === 'deem' && /^\d+d\d+/.test(duration.expression)) {
      return duration.expression.replace(/\s/g, '') + ' rounds';
    }
    // On the world's clock a turn is a watch, ten minutes: a hundred rounds.
    const each = laid.kind === 'apply' && laid.clock === 'world-time' ? 100 : 1;
    // Acid Arrow deals its first round on impact. Only the following rounds live on the target.
    const impact = laid.kind === 'apply' && laid.status === 'acid_clinging'
      && a.effects?.some(e => e.kind === 'damage' && e.damageType === 'acid') ? 1 : 0;
    const rounds = this.duration(this.levels.map(level => impact + each * Lasting.at(duration, level)));
    return a.spell?.concentrate ? 'concentration + ' + rounds : rounds;
  }
  private static theirs(s: SrdSpell): string {
    const d = s.duration.toLowerCase().replace(/^until expended or /, '');
    const tail = /^concentration\s*\+\s*(\d+) (rounds?|hours?)(\/\s*level)?(?: \(d\))?$/.exec(d);
    if (tail) {
      const rounds = Number(tail[1]) * (tail[2]!.startsWith('hour') ? 600 : 1);
      return 'concentration + ' + this.duration(this.levels.map(level => rounds * (tail[3] ? level : 1)));
    }
    // The duration table defers to the body of Maze (SRD 3.5, spells-m-o, Maze).
    if (s.name === 'Maze' && d === 'see text') { return 'up to 100 rounds, intelligence DC 20 each turn'; }
    if (d === 'one usage per two levels') {
      return this.levels.map(level => Math.floor(level / 2)).join('/') + ' uses';
    }
    const rolled = /^(\d+d\d+(?:\+\d+)?) rounds/.exec(d);
    if (rolled) { return rolled[1] + ' rounds'; }
    if (d.startsWith('instantaneous')) { return 'instant'; }
    const scaled = d.match(/^(\d+)\s+(rounds?|min(?:ute)?s?[.]?|hours?)\/level/);
    if (scaled) {
      const unit = scaled[2]!, multiplier = unit.startsWith('round') ? 1 : unit.startsWith('hour') ? 600 : 10;
      return this.duration(this.levels.map(level => Number(scaled[1]) * multiplier * level));
    }
    const day = d.match(/^one day\/level/);
    if (day) { return this.duration(this.levels.map(level => 14_400 * level)); }
    if (d === '1 round + 1 round per three levels') {
      return this.duration(this.levels.map(level => 1 + Math.min(6, Math.floor(level / 3))));
    }
    const fixed = d.match(/^(\d+)\s+(rounds?|min(?:ute)?s?[.]?|hours?)(?:[;\s]|$)/);
    if (fixed) {
      const unit = fixed[2]!, multiplier = unit.startsWith('round') ? 1 : unit.startsWith('hour') ? 600 : 10;
      return this.duration(this.levels.map(() => Number(fixed[1]) * multiplier));
    }
    return d.replace(/\s*\(d\).*$/, '');
  }
  private static duration(rounds: number[]): string { return `${rounds.join('/')} rounds`; }
}
