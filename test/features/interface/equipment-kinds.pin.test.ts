import { describe, expect, it } from 'bun:test';
import { Handbooks } from '../../../src/handbook/handbooks';
import { CanonVocabulary } from '../../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../../src/item-catalog';
import { CanonRuntime } from '../../../src/canon/canon-runtime';
import type { Section } from '../../../src/handbook/model';
import arms from '../../../data/catalog/items/arms.json';

// The equipment's pages hold kinds of things, never one thing (the owner, 29 November: the equipment page had listed
// authored unique items beside the general weapon types; "the query isn't quite aligned with the ontology"). The
// weapons are the arms' kinds (data/catalog/items/arms.json), the armour and the gear likewise: no wonder (a named
// thing of power, the Wonders' chapter's), no old name for a kind with a variation on it (jeweled_dagger), no fine
// make (fine_dagger). The variations are told once, apart, each by its word.
describe('Interface › The equipment, kind by kind', () => {
  const handbooks = new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon);
  const equipment = handbooks.books.find(b => b.id === 'phb')!.sections.flatMap(function find(s): Section[] {
    return s.id === 'equipment' ? [s] : (s.sections ?? []).flatMap(find);
  })[0]!;
  const part = (id: string) => equipment.sections!.find(s => s.id === id)!;
  const ids = ['weapons', 'armour'].flatMap(id => part(id).table!.ids!)
    .concat(part('gear').entries!.map(e => e.id)).map(id => id.replace(/^item:/, ''));
  it('holds no instance: no wonder, no old name of a varied kind, no fine make', () => {
    const aliases = CanonRuntime.itemAliases();
    expect(ids.filter(id => CatalogContext.wonder(id) || Object.hasOwn(aliases, id) || id.startsWith('fine_')))
      .toEqual([]);
  });
  it('holds every weapon kind of the arms, and nothing else among its weapons', () => {
    const kinds = Object.entries(arms.items as Record<string, { weapon?: { natural?: boolean } }>)
      .filter(([, i]) => !i.weapon?.natural).map(([id]) => id).sort();
    expect([...part('weapons').table!.ids!].map(id => id.replace(/^item:/, '')).sort()).toEqual(kinds);
  });
  it('tells each variation once, by its word', () => {
    expect(part('item-variations').entries!.map(e => e.title)).toContain('Fine');
  });
});
