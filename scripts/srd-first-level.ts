import '../src/boot/preload';
import { Canon } from '../src/canon/canon';
import { SpellFidelity } from '../src/cli/srd-spell-fidelity';
import { Creation } from '../src/rules/creation';
import { SrdManifest } from './srd-manifest';

export interface FirstLevelVariant {
  id: string; tradition: string; school?: string; domain?: string;
}
export interface FirstLevelEntry {
  id: string; name: string; school: string; lists: string[]; missing: string[]; variants: FirstLevelVariant[];
}
export interface FirstLevelGroup {
  name: string; localDomain?: string; domainVariants?: string[]; entries: FirstLevelEntry[];
}

export class SrdFirstLevel {
  static readonly classes = new Set(['Sor/Wiz', 'Wiz', 'Clr', 'Brd', 'Drd', 'Pal', 'Rgr']);
  static entries(): FirstLevelEntry[] {
    const manifest = new Map(SrdManifest.entries().map(row => [row.id, row]));
    return Object.entries(SpellFidelity.spells).filter(([, spell]) => Object.values(spell.levels).includes(1))
      .map(([id, spell]) => ({ id, name: spell.name, school: spell.school,
        lists: Object.entries(spell.levels).filter(([, level]) => level === 1).map(([list]) => list).sort(),
        missing: manifest.get(id)?.missing ?? [], variants: this.variants(id) }))
      .sort((left, right) => left.id.localeCompare(right.id));
  }
  static variants(source: string): FirstLevelVariant[] {
    return Object.entries(SpellFidelity.map).filter(([, id]) => id === source).flatMap(([id]) => {
      const spell = Canon.abilities[id]?.spell;
      return spell?.level === 1 && Creation.executable(id) ? [{ id, tradition: spell.tradition,
        ...spell.school ? { school: spell.school } : {}, ...spell.domain ? { domain: spell.domain } : {} }] : [];
    }).sort((left, right) => left.id.localeCompare(right.id));
  }
  static report(): { definition: string[]; schools: FirstLevelGroup[]; domains: FirstLevelGroup[] } {
    const entries = this.entries();
    const schools = [...new Set(entries.map(entry => entry.school))].sort().map(name =>
      ({ name, entries: entries.filter(entry => entry.school === name) }));
    const domainNames = [...new Set(entries.flatMap(entry =>
      entry.lists.filter(list => !this.classes.has(list))))].sort();
    const localDomains = new Set(Object.entries(Canon.domains).map(([id, domain]) => domain.spellDomain ?? id));
    const domains = domainNames.map(name => {
      const localDomain = name.toLowerCase(), exists = localDomains.has(localDomain);
      const members = entries.filter(entry => entry.lists.includes(name));
      const domainVariants = exists ? members.flatMap(entry => entry.variants
        .filter(variant => variant.tradition === 'divine' && variant.domain === localDomain)
        .map(variant => variant.id)) : [];
      return { name, ...exists ? { localDomain } : {}, domainVariants, entries: members };
    });
    return { definition: [
      'School entries include every SRD spell first level on any listed class or domain.',
      'Domain entries are the SRD domain lists; localDomain exists only for an exact local domain ID.',
      'Variants are executable mapped local spells at level one; domain access additionally requires a matching domain.',
      'A mapped variant is not a claim of full SRD resolution or player access for every source class.'
    ], schools, domains };
  }
}

if (import.meta.main) { console.log(JSON.stringify(SrdFirstLevel.report(), null, 2)); }