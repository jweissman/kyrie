import { Abilities } from '../ports/abilities';
import type { Perk, Trait, Triggers } from '../rules/catalog-schema';
import { TraitPerks } from '../rules/trait-perks';
import { MechanicsText } from './mechanics-text';

// What a perk does, said from what it is (its modifiers, bonuses, triggers and where it holds), so the words are the
// rule: "Herbal Remedies: +1d4 healing." Orsino's own descriptions name checks Kyr does not make.
export class PerkText {
  static readonly places: Record<string, string> = { urban: 'in a town', forest: 'in forest', cave: 'in the dark',
    mountain: 'in the mountains', hills: 'in the hills', marsh: 'in fen country', desert: 'in desert', frost: 'in the frozen north' };
  // One that is the condition a fight begins with, by the same name, is said once, in a sentence ("The dance begins as
  // a fight does, and lasts until it ends.").
  static of(perk: Perk): string {
    const parts = [...MechanicsText.modifiers(perk.modifiers), ...this.bonuses(perk), ...this.triggers(perk)];
    const where = [perk.environment ? this.places[perk.environment] ?? `in ${perk.environment}` : '',
      perk.weapon ? this.weapon(perk.weapon) : '']
      .filter(Boolean).join(', ');
    const [first] = perk.triggers?.onCombatStart ?? [];
    if (parts.length === 1 && first?.kind === 'apply' && MechanicsText.conditionName(first.status) === perk.name.toLowerCase()) {
      return `${perk.name} begins as a fight does, and lasts ${this.lasting(first)}.`;
    }
    return `${perk.name}: ${parts.join(', ') || 'no effect Kyr plays'}${where ? `, ${where}` : ''}.`;
  }
  // What taking a trait up changes, in one plain clause, read from all it holds: "Charisma +1", "+1 to hit with a
  // spear", "Constitution −1, Intelligence +1, +2 to lore checks" (OR-10881: four levels' choices had been put to a
  // player by their names alone, and "Bearing taken up" was all that was said of the one taken).
  static changes(t: Trait): string {
    // A skill whose checks never fail is said by that alone.
    const skills = (t.skills ?? []).filter(id => !t.automaticChecks?.includes(id)).map(id => this.said(id));
    // A technique a perk of Mercy's grants, and a one thrown again, are said by its own sentence, whole (says).
    const brings = t.perk ? [] : (t.grants?.abilities ?? []).flatMap(a => Abilities.of(a)?.name ?? []);
    const modifiers = t.perk ? { ...t.modifiers, rerollNaturalOnes: undefined } : t.modifiers;
    // A feat's parts say all it does (its modifiers are theirs again); a perk of Mercy's holds its own beside them.
    return [...t.perks && !t.perk ? [] : MechanicsText.modifiers(modifiers),
      ...skills.length ? [`skilled in ${skills.join(' and ')}`] : [],
      ...Object.entries(t.checks ?? {}).map(([id, n]) => `${n < 0 ? '−' : '+'}${Math.abs(n)} to ${this.said(id)} checks`),
      ...(t.automaticChecks ?? []).map(id => `${this.said(id)} checks never fail`),
      ...(t.perks ?? []).map(p => this.held(p)),
      ...brings.length ? [`brings ${brings.join(', ')}`] : []].filter(Boolean).join(', ');
  }
  // What a perk of Mercy's lets its holder do, by its own sentence, which begins "You can": the player's own as it
  // stands. A companion's (who: their name) is said of the company they go with, as a skill of anyone's is the
  // company's; but one that is theirs alone (TraitPerks.own: a second wind) is said of them.
  static lets(t: Trait, who?: string): string {
    const says = t.description ?? '', rest = `${says.charAt(0).toLowerCase()}${says.slice(1)}`;
    return !who || !says ? says : TraitPerks.own(t) ? says.replace(/^You\b/, () => who) : `With ${who} along, ${rest}`;
  }
  // Said as one is taken up: a trait's perk by what it lets its holder do, and what it changes on the sheet after it
  // (OR-11688: of Back Way "Back Way (skilled in stealth)" had been all, and nothing of the watcher it leads past); any
  // other by its name and what it changes; one that changes nothing there, a rule's, by its sentence alone (OR-11094).
  static taken(t: Trait, who?: string): string | undefined {
    const changed = this.changes(t), lets = t.category === 'perk' ? this.lets(t, who) : '';
    if (!changed) { return lets || undefined; }
    return lets && TraitPerks.of(t) ? `${lets.replace(/\.$/, '')} (${changed}).`
      : `${who ? `${who}: ` : ''}${t.name} (${changed}).`;
  }
  // What the row that takes a perk says of it: what it changes on the sheet, or, of one that changes nothing there, its
  // sentence (OR-11688: "Take Cleave" stood beside "Take Iron Will · +2 to will saves"). A trait's
  // is told above the rows, whole (PerkAsked.told).
  static row(t: Trait): string {
    const says = (t.description ?? '').replace(/\.$/, '');
    return this.changes(t) || (TraitPerks.of(t) ? '' : `${says.charAt(0).toLowerCase()}${says.slice(1)}`);
  }
  // The same on a character's page, which is theirs whoever reads it: one of their own had said "You can" of a
  // companion.
  static sheet(t: Trait): string {
    return TraitPerks.own(t) ? (t.description ?? '').replace(/^You can\b/, 'Can') : t.description ?? '';
  }
  private static said(id: string): string { return id.replaceAll('_', ' '); }
  // What one of its perks does and where it holds, without its name.
  private static held(p: Perk): string {
    const does = [...MechanicsText.modifiers(p.modifiers), ...this.bonuses(p), ...this.triggers(p)].join(', ');
    const where = [p.environment ? this.places[p.environment] ?? `in ${p.environment}` : '',
      p.weapon ? this.weapon(p.weapon) : '', p.armor?.type ? `in ${p.armor.type} armour` : ''].filter(Boolean).join(', ');
    return does && where ? `${does} ${where}` : does;
  }
  // "with a light slashing weapon", or by its kind, "with an axe" (a focus: the kind alone had said "with a  weapon").
  private static weapon(w: NonNullable<Perk['weapon']>): string {
    const said = [w.weight, w.kind ?? w.type].filter(Boolean).join(' '), named = w.kind && !w.type;
    return `with ${MechanicsText.an(said)}${named ? '' : ' weapon'}`;
  }
  private static bonuses(perk: Perk): string[] {
    const b = perk.bonuses ?? {}, out: string[] = [];
    if (b.hitPoints) { out.push(`+${b.hitPoints} hit points`); }
    if (b.search) { out.push(`+${b.search} to searching`); }
    if (b.goldMultiplier) { out.push(b.goldMultiplier === 1.5 ? 'half again as much coin from everything'
      : b.goldMultiplier === 1.1 ? 'a tenth more coin from everything' : `${b.goldMultiplier}× coin from everything`); }
    if (b.light) { out.push(`their torches, candles and lanterns burn ${b.light === 1 ? 'an hour' : `${b.light} hours`} longer`); }
    if (b.loot) { out.push(`${b.loot} more common supplies from a good search`); }
    if (b.spellDuration) { out.push(`what they cast lasts ${b.spellDuration} turn${b.spellDuration === 1 ? '' : 's'} longer`); }
    for (const [ability, m] of Object.entries(b.abilityDamage ?? {})) {
      const name = (Abilities.of(ability)?.name ?? ability).toLowerCase();
      out.push(m === 1.5 ? `${name} does half again as much damage` : `${name} does ${m}× damage`);
    }
    return out;
  }
  private static triggers(perk: Perk): string[] {
    const t = perk.triggers ?? {}, out: string[] = [];
    for (const k of t.onKill ?? []) {
      if (k.gold) { out.push(`${k.gold} gold pieces for each kill (a coin for every ten)`); }
      if (k.experience) { out.push(`${k.experience} experience for each kill`); }
      if (k.status) { out.push(`${MechanicsText.conditionName(k.status)} after each kill`); }
    }
    for (const l of t.onLevelUp ?? []) { out.push(`+${l.maxHp} hit point${l.maxHp === 1 ? '' : 's'} each level`); }
    for (const c of t.onOffensiveCasting ?? []) {
      out.push(`each spell cast against enemies also does ${c.amount} ${c.damageType} damage to all of them`);
    }
    return [...out, ...(t.onCombatStart ?? []).flatMap(e => this.begins(e))];
  }
  // What a fight begins with: a condition on its holder by its name ("hidden as a fight begins, for 2 turns"; "as a
  // fight begins, them is hidden" had stood on First blood's page), and anything else as any hook says it.
  private static begins(e: NonNullable<Triggers['onCombatStart']>[number]): string[] {
    if (e.kind !== 'apply' || e.target !== 'self') { return MechanicsText.hooks({ onCombatStart: [e] }, 'them'); }
    return [`${MechanicsText.conditionName(e.status)} as a fight begins, ${this.lasting(e)}`];
  }
  private static lasting({ duration: n }: { duration?: unknown }): string {
    return typeof n === 'number' && n >= 99 ? 'until it ends' : typeof n !== 'number' || n === 1 ? 'for 1 turn' : `for ${n} turns`;
  }
}
