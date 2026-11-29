import { CompanyChapters } from '../../src/handbook/phb-company';
import { CatalogContext } from '../../src/item-catalog';
import type { CreationEntry } from '../../src/creation/creation-flow';
import type { Entry } from '../../src/handbook/model';

// The web composition root asks the reference books for creation's catalog details. The player receives those details
// as data; it does not depend on the handbook publisher.
export class ReferenceCatalog {
  private static entries?: Map<string, CreationEntry>;
  private static all(): Map<string, CreationEntry> {
    if (this.entries) { return this.entries; }
    const callings = CompanyChapters.callings(CatalogContext.canon);
    const peoples = CompanyChapters.ancestries();
    // A people's carries its words too, under their heads, and the encyclopedia's section it is a page of: creation
    // sets it as that page (OR-1801).
    // A calling's, its page (OR-2513): its words, its statbox's lines, its levels and its ways.
    const pages = new Map([...(peoples.entries ?? []).map(e => ReferenceCatalog.page(peoples.title, e)),
      ...(callings.entries ?? []).map(e => ReferenceCatalog.page(callings.title, e))]);
    const entries = [...peoples.entries ?? [], ...callings.entries ?? [],
      ...(callings.sections ?? []).flatMap(x => x.entries ?? []), ...CompanyChapters.signs().entries ?? []];
    this.entries = new Map(entries.map(e => [e.id,
      { facts: e.facts ?? [], rules: e.rules ?? [], ...pages.get(e.id) }]));
    return this.entries;
  }
  private static page(book: string, e: Entry): [string, Partial<CreationEntry>] {
    return [e.id, { book, text: [...(e.text ?? []).map(text => ({ text })),
      ...(e.parts ?? []).map(([heading, text]) => ({ heading, text }))],
    ...e.levels ? { statbox: e.facts ?? [], levels: e.levels, ways: e.ways ?? [], acts: e.acts ?? [],
      plate: e.plate ?? [] } : {} }];
  }
  static entry(id: string): CreationEntry | undefined { return this.all().get(id); }
  static kind(id: string): CreationEntry { return CompanyChapters.kind(id, CatalogContext.canon); }
  static gift(id: string): string { return CompanyChapters.gift(id); }
}
