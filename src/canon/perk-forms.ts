import { MercyPerks, type PerkDeclaration, type PerkEffect } from 'kyr-lang';
import perksText from '../../data/rules/perks.mercy' with { type: 'text' };
import perksRead from './perks.read.generated.json';
import arms from '../../data/catalog/items/arms.json';
import armour from '../../data/catalog/items/armour.json';
import skills from '../../data/catalog/skills.json';
import type { Perk, Trait } from '../rules/catalog-schema';
import { PerkNames } from './perk-names';

export type Tone = 'gold' | 'blue' | 'red' | 'green' | 'violet';
// The perks of data/rules/perks.mercy (OR-6090), lowered to the traits the rules already hold (a skill taught, a check
// raised, a modifier, a perk that holds only with a kind of weapon or in a type of armour), and read for what each
// touches: its Atlas colour is never written, only inferred here from what its effects touch, and the perk map
// (scripts/perk-map.ts) counts every element of the game a perk's effects read or write.
export class PerkForms {
  // The catalog domains a perk may be written `for each` of: every kind of weapon, every type of armour a person
  // wears (an inherent hide is a body's, not worn), and every skill.
  static readonly domains: Readonly<Record<string, readonly string[]>> = {
    weaponkind: [...new Set(Object.values(arms.items as Record<string, { weapon?: { kind?: string } }>)
      .flatMap(i => i.weapon?.kind ? [i.weapon.kind] : []))].sort(),
    armourtype: [...new Set(Object.values(armour.items as Record<string, { armor?: { type?: string } }>)
      .flatMap(i => i.armor?.type && i.armor.type !== 'inherent' ? [i.armor.type] : []))].sort(),
    // Every skill a check is made on, by the quality it rests on (a means, a light carried, rests on none).
    skill: Object.entries(skills.skills as Record<string, { rests?: string }>).filter(([, s]) => s.rests)
      .map(([id]) => id).sort() };
  // The Atlas family each thing a perk may touch belongs to (the owner, 26 November: gold wisdom and insight, blue
  // perception and lore, red tactics, green trade and talk, violet mathematics). A rule of the game's, not a perk's:
  // a perk's colour is the family its effects touch most, the first touched on a tie; of a trade-off, what it gains
  // (what it lowers is its price, not its colour).
  static readonly families: Readonly<Record<Tone, readonly string[]>> = {
    gold: ['insight', 'rites', 'wisdom', 'will', 'charm', 'fear'],
    blue: ['lore', 'astronomy', 'wayfinding', 'woodcraft', 'reading_the_dead', 'search', 'insanity', 'penetration'],
    red: ['initiative', 'hits', 'guard', 'strength', 'constitution', 'dexterity', 'fortitude', 'reflex', 'brawn',
      'climbing', 'tumbling', 'intimidation', 'stealth', 'digging', 'poison', 'death'],
    green: ['persuasion', 'deception', 'performance', 'charisma', 'carry'],
    violet: ['mathematics', 'lockwork', 'trapwork', 'mending', 'intelligence'] };
  // The verbs that touch a fight whatever they name (a kind of weapon, a type of armour), and what each counts as.
  static readonly fought: Readonly<Partial<Record<PerkEffect['verb'], string>>> = {
    hits: 'hits', harm: 'hits', threat: 'hits', unseen: 'hits', guard: 'guard', armour: 'guard', carry: 'carry' };
  private static expanded?: PerkDeclaration[];
  // The perks as read, expanded over the catalog. What Mercy reads of the text is kept as its reading
  // (perks.read.generated.json, written by `bun scripts/perk-map.ts --write` and held to the text by
  // test/small/perk-map), as the grammars are kept as recipes: reading it with ohm had been some 35 ms of every start.
  static declared(): PerkDeclaration[] {
    return this.expanded ??= MercyPerks.expand(perksRead as unknown as PerkDeclaration[], this.domains);
  }
  // The perks the text declares, read by Mercy now (for the kept reading, and the spec that holds it to the text).
  static read(): PerkDeclaration[] {
    const file = 'data/rules/perks.mercy';
    return PerkNames.checked(MercyPerks.read(perksText, file), file);
  }
  // The perks as the text reads now, the kept reading set aside (for the script that writes it).
  static reread(): PerkDeclaration[] { return this.expanded = MercyPerks.expand(this.read(), this.domains); }
  // Every perk as the trait it is held as.
  static traits(): Record<string, Trait> {
    return Object.fromEntries(this.declared().map(p => [p.id, this.trait(p)]));
  }
  // What an effect touches, by the element it reads or writes: a skill, a save, a quality, a kind of weapon or armour,
  // the initiative, the search.
  static touched(effect: PerkEffect): string { return effect.target ?? effect.verb; }
  static tone(p: Pick<PerkDeclaration, 'effects'>): Tone | undefined {
    const count = new Map<Tone, number>(), order: Tone[] = [];
    for (const e of p.effects.filter(f => (f.by ?? 1) > 0)) {
      const element = PerkForms.fought[e.verb] ?? this.touched(e);
      const tone = (Object.keys(this.families) as Tone[]).find(t => this.families[t].includes(element));
      if (!tone) { continue; }
      if (!count.has(tone)) { order.push(tone); }
      count.set(tone, (count.get(tone) ?? 0) + 1);
    }
    return order.reduce<Tone | undefined>((best, t) => !best || count.get(t)! > count.get(best)! ? t : best, undefined);
  }
  private static trait(p: PerkDeclaration): Trait {
    const t: Trait = { name: p.name, category: 'perk', description: p.says ?? p.name, modifiers: {},
      source: { kyr: true, notes: `A perk declared in Mercy (data/rules/perks.mercy, line ${p.line}; OR-6090).` } };
    const said = { name: p.name, description: t.description! }, tone = this.tone(p);
    const conditional = p.effects.flatMap(e => this.conditional(e, said));
    for (const e of p.effects) {
      const m = t.modifiers, n = e.by ?? 0;
      if (e.verb === 'teach') { t.skills = [...t.skills ?? [], e.target!]; }
      if (e.verb === 'prove') { t.automaticChecks = [...t.automaticChecks ?? [], e.target!]; }
      if (e.verb === 'grant') { t.grants = { abilities: [...t.grants?.abilities ?? [], e.target!] }; }
      if (e.verb === 'carry') { t.carries = [...t.carries ?? [], e.target!]; }
      if (e.verb === 'reroll') { m.rerollNaturalOnes = true; }
      if (e.verb === 'unseen') { m.rerollConcealment = true; }
      if (e.verb === 'penetration') { m.spellPenetration = (m.spellPenetration ?? 0) + n; }
      if (e.verb === 'initiative') { m.initiative = (m.initiative ?? 0) + n; }
      if (e.verb === 'armour') { m.ac = (m.ac ?? 0) - n; }
      if (e.verb === 'checks') { (t.checks ??= {})[e.target!] = (t.checks[e.target!] ?? 0) + n; }
      if (e.verb === 'saves') { (m.saves ??= {})[e.target!] = (m.saves[e.target!] ?? 0) + n; }
      if (e.verb === 'quality') {
        const a = (m.attributes ??= {}) as Record<string, number>;
        a[e.target!] = (a[e.target!] ?? 0) + n;
      }
    }
    if (conditional.length) { t.perks = conditional; }
    t.perk = { tier: p.tier, kind: p.kind, ...p.glyph ? { glyph: p.glyph } : {}, ...tone ? { tone } : {},
      ...p.offered ? { offered: p.offered } : {} };
    return t;
  }
  // What an effect gives only with a weapon in hand or armour worn, or outside the modifiers (a sharper search).
  // Armour class is better when lower (Modifiers.ac): a guard raised takes it down.
  private static conditional(e: PerkEffect, said: Pick<Perk, 'name' | 'description'>): Perk[] {
    const n = e.by ?? 0, weapon = PerkForms.wielded(e.target ?? '');
    if (e.verb === 'search') { return [{ ...said, modifiers: {}, bonuses: { search: n } }]; }
    if (e.verb === 'hits') { return [{ ...said, modifiers: { toHit: n }, weapon }]; }
    if (e.verb === 'harm') { return [{ ...said, modifiers: { bonusDamage: `${n}` }, weapon }]; }
    if (e.verb === 'threat') { return [{ ...said, modifiers: { criticalRangeIncrease: n }, weapon }]; }
    return e.verb === 'guard' ? [{ ...said, modifiers: { ac: -n }, armor: { type: e.target! } }] : [];
  }
  // What a perk's weapon is: a kind of the catalog's, or any that is shot or thrown (`missiles`).
  private static wielded(named: string): NonNullable<Perk['weapon']> {
    return named === 'missiles' ? { type: 'ranged' } : { kind: named };
  }
}
