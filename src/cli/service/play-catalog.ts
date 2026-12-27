import { Creation } from '../../../web/engine/creation';
import { PlayHandbook } from './play-handbook';

export class PlayCatalog {
  private static text(value: unknown): string | undefined {
    return typeof value === 'string' && value.trim() ? value.trim() : undefined;
  }
  static read(input: Record<string, unknown> = {}) {
    const c = Creation.catalog();
    const catalog = { campaigns: c.campaigns, ancestries: c.ancestries, callings: c.callings,
      backgrounds: c.backgrounds, perks: c.perks, standings: c.standings ?? [], signs: c.signs };
    const category = this.text(input.category);
    if (input.calling !== undefined && category !== 'specializations') {
      throw new Error('Calling filter requires the specializations category');
    }
    if (category === 'specializations') {
      const calling = this.text(input.calling);
      if (calling && !c.callings.some(x => x.id === calling)) { throw new Error(`Unknown calling ${calling}`); }
      return { category, entries: c.callings.filter(x => !calling || x.id === calling)
        .flatMap(x => x.specializations.map(s => ({ id: s.id, calling: x.id, name: s.name, title: s.title, of: s.of,
          line: s.line, rules: s.rules, difficult: s.difficult,
          ...s.spells ? { spells: s.spells.map(({ id, name, level }) => ({ id, name, level })) } : {} }))) };
    }
    if (!category) { return { ...catalog, note: 'Origins depend on the world. Request abilities separately.' }; }
    if (category === 'abilities') { return { category, entries: PlayHandbook.abilities() }; }
    if (!Object.hasOwn(catalog, category)) { throw new Error(`No catalog category ${category}`); }
    return { category, entries: catalog[category as keyof typeof catalog] };
  }
}
