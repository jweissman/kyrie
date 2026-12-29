import { Abilities } from '../ports/abilities';
import { Callings } from '../ports/callings';
import { Traits } from '../ports/traits';
import type { CharacterClass } from '../rules/catalog-schema';
import { Creation } from '../rules/creation';
import { SpellSelection } from '../rules/spell-selection';
import type { Entry, Section } from './model';

// Lead with the spells a calling can actually learn, not with its capacity to cast them.
export class EncyclopediaMagic {
  static open(sections: Section[]): Section[] {
    const magic = sections.find(s => s.id === 'magic');
    if (!magic?.sections) { return sections; }
    const spells = magic.sections.filter(s => s.id.startsWith('spells-'));
    const entries = spells.flatMap(s => s.sections?.flatMap(group => group.entries ?? []) ?? []);
    const slots = magic.sections.filter(s => s.id.startsWith('slots-'));
    const listing = { ...magic, title: 'The spells', intro: undefined, sections: spells };
    return [EncyclopediaMagic.index(entries), listing,
      ...sections.filter(s => s !== magic), { id: 'spellcasting', title: 'Spellcasting', intro: magic.intro, sections: slots }];
  }

  private static index(entries: Entry[]): Section {
    const casters = Object.values(Callings.table()).filter(c => c.playable && c.spellcasting);
    const lists = casters.map(c => EncyclopediaMagic.repertoire(c, entries));
    const levels = [...new Set(lists.flatMap(list => [...list.keys()]))].sort((a, b) => a - b);
    return { id: 'spells-by-calling', title: 'Spells by calling and level', category: 'ontology:magic', table: {
      head: ['Spell level', ...casters.map(c => c.name)], rowHeaders: true,
      rows: levels.map(level => [level === 0 ? 'Cantrips' : String(level), ...lists.map(list =>
        list.get(level)?.join(', ') ?? '—')]),
    } };
  }

  private static repertoire(c: CharacterClass, entries: Entry[]): Map<number, string[]> {
    const ways = (c.specializations ?? []).flatMap(id => {
      const way = Traits.of(id);
      return way?.spellAccess ? [way] : [];
    });
    const cantrips = new Set(ways.flatMap(way => {
      const access = way.spellAccess!;
      return [...SpellSelection.plan(way).cantrips, ...SpellSelection.lessons(access, 0)];
    }));
    const traditions = new Set(ways.map(way => way.spellAccess?.tradition));
    const own = new Set([...c.abilities, ...c.features?.flatMap(f => f.abilities ?? []) ?? []]);
    const slots = c.spellcasting?.slots ?? [];
    const list = new Map<number, string[]>();
    for (const e of [...entries].sort((a, b) => a.title.localeCompare(b.title))) {
      const id = e.id.slice('ability:'.length), spell = Abilities.of(id)?.spell;
      if (!spell) { continue; }
      const { level, tradition } = spell;
      const reaches = level === 0 || slots.some(row => row.slice(level - 1).some(n => n > 0));
      const learns = own.has(id) || (level === 0 ? cantrips.has(id) : traditions.has(tradition));
      if (!reaches || !learns || !Creation.executable(id)) { continue; }
      const link = `[[${e.title}|${e.id}]]`;
      const row = list.get(level);
      if (row) { row.push(link); } else { list.set(level, [link]); }
    }
    return list;
  }
}
