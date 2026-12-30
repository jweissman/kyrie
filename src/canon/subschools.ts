import studies from '../../data/catalog/spell-studies.json';
import subschools from '../../data/catalog/subschools.json';
import type { Trait, Ability } from '../rules/catalog-schema';

export class Subschools {
  static study(way: string, level: number) { return (studies as Record<string, string[][]>)[way]?.[level] ?? []; }
  static lessons(access: Trait['spellAccess']) {
    const way = access?.school ?? access?.domain;
    return access?.lessons ?? (way ? (studies as Record<string, string[][]>)[way]?.map(rank => rank[0]!) : undefined);
  }
  // Annotate a copy of the merged entry. Neither the generator nor a campaign can change another list.
  static classified(all: Record<string, Ability>) {
    for (const [subschool, ids] of Object.entries(subschools)) {
      for (const id of ids) {
        const a = all[id];
        if (!a?.spell || a.spell.subschool) { throw new Error(`Unknown or repeated subschool member: ${id}`); }
        all[id] = { ...a, spell: { ...a.spell, subschool } };
      }
    }
    return all;
  }
  static problem(s: Trait['spellAccess'], abilities: Record<string, Ability>, schools: string[], domains: Set<string>) {
    if (!s) { return 'a specialization must grant spell access'; }
    if (s.subschool) { return this.valid(s, abilities) ? undefined : 'opens an unknown subschool or invalid course'; }
    if (s.tradition === 'divine') { return domains.has(s.domain ?? '') ? undefined : 'opens an unknown domain'; }
    return s.school === 'all' || schools.includes(s.school ?? '') ? undefined : 'opens an unknown school';
  }
  private static valid(s: NonNullable<Trait['spellAccess']>, abilities: Record<string, Ability>): boolean {
    return s.tradition === 'arcane' && !s.school && !s.domain && !!s.focus && s.lessons?.length === 10
      && (s.electives ?? []).every(id => {
        const a = abilities[id];
        return a?.spell?.tradition === s.tradition && !a.unsupported && !a.spell.secret;
      })
      && s.lessons.some(id => abilities[id]?.spell?.subschool === s.subschool)
      && s.lessons.every((id, level) => {
        const a = abilities[id];
        return a?.spell && !a.unsupported && !a.spell.secret
          && a.spell.tradition === s.tradition && a.spell.level === level;
      });
  }
}
