import descriptors from '../../data/catalog/spell-descriptors.json';
import durations from '../../data/catalog/spell-durations.json';
import ranges from '../../data/catalog/spell-ranges.json';
import versions from '../../data/catalog/spell-versions.json';
import type { Ability } from '../rules/catalog-schema';
import type { RuleConstantsDomain } from '../ports/rule-constants';

interface Version { from: string; list: string; domain?: string; level: number }

// A second list can teach the same spell at a different level. Inherit its actual delivery, including
// the shapes assigned by the rules, and keep the two spellbooks and their slot costs separate.
export class SpellVersions {
  // The spell another list's version is made from; a spell that is no version is its own.
  static from(id: string): string { return (versions as Record<string, Version>)[id]?.from ?? id; }
  static add(all: Record<string, Ability>, rules: RuleConstantsDomain) {
    // Classify the original before giving another list its own copy.
    for (const [descriptor, ids] of Object.entries(descriptors)) {
      for (const id of ids) {
        const spell = this.spell(all, id);
        spell.descriptors = [...spell.descriptors ?? [], descriptor];
      }
    }
    for (const [range, ids] of Object.entries(ranges.reaches)) {
      const feet = Number(range);
      for (const id of ids) { this.spell(all, id).range = feet || range as 'close'; }
    }
    for (const id of durations.instantaneous) { this.spell(all, id).instantaneous = true; }
    for (const [id, v] of Object.entries(versions as Record<string, Version>)) {
      const base = all[v.from];
      if (all[id] || !base?.spell || base.unsupported || !base.source?.srd35 || v.from in versions) {
        throw new Error(`Invalid spell list entry: ${id}`);
      }
      const { domain: prior, ...spell } = base.spell;
      delete spell.domainOnly;
      const area = base.area ?? (['burst', 'cone', 'line'] as const).find(s => rules.combat.areas[s].includes(v.from));
      const version: Ability = { ...base, ...area ? { area } : {},
        spell: { ...spell, level: v.level, tradition: v.domain ? 'divine' : 'arcane',
          ...v.domain ? { domain: v.domain } : {}, ...v.domain && v.list !== 'Clr' ? { domainOnly: true } : {} },
        source: { kyr: true, srd35: base.source.srd35, conversion: base.source.conversion, fidelity: 'adapted',
          notes: `Uses ${v.list} ${v.level}. Shares the effects of ${base.name} (${prior ?? spell.school}).` } };
      if (spell.level !== v.level) { this.adjust(version, spell.level, v.level); }
      all[id] = version;
    }
    return all;
  }
  private static spell(all: Record<string, Ability>, id: string) {
    const a = all[id];
    if (!a?.spell) { throw new Error(`Unknown spell: ${id}`); }
    const spell = { ...a.spell };
    all[id] = { ...a, spell };
    return spell;
  }
  // Only a save DC changes with the slot. A die cap or duration still reads the caster level.
  private static dc(text: string, from: number, to: number) {
    if (!text.startsWith(`${10 + from} + `)) { throw new Error(`Unrecognised save DC: ${text}`); }
    return text.replace(/^\d+/, String(10 + to));
  }
  private static adjust(version: Ability, from: number, to: number) {
    if (version.resist) {
      version.resist = { ...version.resist, difficulty: this.dc(version.resist.difficulty, from, to) };
    }
    if (version.effects) {
      version.effects = version.effects.map(e => {
        if (!e.save) { return e; }
        const d = e.save.difficulty;
        if (d.kind === 'literal') { return e; } // A hazard like falling rock has the same DC on every list.
        return { ...e, save: { ...e.save, difficulty: { ...d, expression: this.dc(d.expression, from, to) } } };
      });
    }
  }
}
