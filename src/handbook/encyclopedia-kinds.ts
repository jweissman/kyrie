import kinds from '../../data/rules/encyclopedia-kinds.json';
import met from '../../data/generation/scenes/wonders.json';
import world from '../../data/generation/scenes/orsino-world.json';
import individual from '../../data/catalog/items/wonders.json';
import worked from '../../data/catalog/items/implements.generated.json';
import type { CanonItemReader } from './catalog';
import type { Entry, Section } from './model';
import { CompanyChapters } from './phb-company';

interface Met { where: string; name: string; verb: string; seen: string; taken: string; after: string; sign?: string }
type WonderKind = keyof typeof kinds.wonders;

// What the encyclopedia files by kind, not by record (the owner's browse, 5 December: "wonders misses the point"; the
// weapons' variants and singular blades mixed in; the Locatah among the beasts). Read from
// data/rules/encyclopedia-kinds.json, held by test/small/encyclopedia-kinds.test.ts.
export class EncyclopediaKinds {
  static readonly relics: ReadonlySet<string> = new Set(kinds.relics);
  static readonly peoples: Readonly<Record<string, string>> = kinds.peoples;
  // Every thing of power in the catalog's wonders file: treasure, unless marked a relic.
  static readonly powers: ReadonlySet<string> = new Set(
    [...Object.keys(individual.items), ...Object.keys(worked.items)]);
  static shelved(id: string | undefined, equipment: boolean): boolean {
    return !equipment || !id?.startsWith('item:') || !this.powers.has(id.slice(5));
  }
  private static readonly titles: Record<WonderKind, [string, string]> = {
    instrument: ['Instruments', 'an instrument'], engine: ['Engines', 'an engine'],
    phenomenon: ['Phenomena', 'a phenomenon'] };
  // The wonders: the countries' instruments, engines and phenomena, as one who meets them sees them; and the relics.
  static wonders(items: CanonItemReader): Section[] {
    const all = met.wonders as Record<string, Met>;
    const sections = (Object.keys(kinds.wonders) as WonderKind[]).map(k => ({ id: `wonders-${k}`,
      title: this.titles[k][0], entries: kinds.wonders[k].flatMap(id => all[id] ? [this.wonder(id, all[id], k)] : [])
        .sort((a, b) => a.title.localeCompare(b.title)) }));
    const relics = kinds.relics.flatMap(id => {
      const i = items.definition(id);
      return i ? [{ ...CompanyChapters.item(id, i, items), kind: 'a relic' }] : [];
    }).sort((a, b) => a.title.localeCompare(b.title));
    return [...sections, { id: 'wonders-relics', title: 'Relics', entries: relics }];
  }
  private static wonder(id: string, w: Met, k: WonderKind): Entry {
    const title = w.name.replace(/^the /, '');
    return { id: `wonder:${id}`, title: title.charAt(0).toUpperCase() + title.slice(1), status: 'kyr',
      kind: `${this.titles[k][1]}, ${w.where === 'wild' ? 'in the wild country' : 'within the old makers\' works'}`,
      seen: [w.seen], text: [w.taken], facts: [...w.sign ? [['Noticed', w.sign] as [string, string]] : [],
        ['Approached', w.verb], ['Afterwards', w.after]], refs: this.taught(id) };
  }
  // The spells a wonder teaches, by their own ids: two lists' versions of one share its name (Time Stop).
  private static taught(id: string): string[] {
    const { effect = '' } = (world.wonders as Record<string, { effect?: string }>)[id] ?? {};
    return [...effect.matchAll(/\bTeach (\w+) to\b/g)].map(m => `ability:${m[1]}`);
  }
  // The things of power: treasure, worn and wielded or used up, the relics among them (the owner, 28 December: "I
  // couldn't find staff of power under magic items").
  static treasure(items: CanonItemReader): Section[] {
    const all = [...this.powers].flatMap(id => {
      const i = items.definition(id);
      return i ? [CompanyChapters.item(id, i, items)] : [];
    }).sort((a, b) => a.title.localeCompare(b.title));
    return [{ id: 'wonders-kept', title: 'Things of power, worn and wielded',
      entries: all.filter(e => e.kind !== 'consumable') },
    { id: 'wonders-spent', title: 'Things of power, used up', entries: all.filter(e => e.kind === 'consumable') }];
  }
  // The weapons as a list of base weapons: no thing of power, and a variant (a fine longsword, a jeweled dagger) under
  // its base, by the base's name ending its own.
  static weapons(s: Section): Section {
    const t = s.table;
    if (!t?.ids) { return s; }
    const rows = t.rows.map((r, i) => ({ r, id: t.ids![i]!, status: t.statuses?.[i] }))
      .filter(x => !this.powers.has(x.id.replace(/^item:/, '')));
    const names = new Set(rows.map(x => x.r[0]!.toLowerCase()));
    const variants = new Map<string, string[]>();
    for (const x of rows) {
      const b = this.base(names, x.r[0]!.toLowerCase());
      if (b) { variants.set(b, [...variants.get(b) ?? [], x.r[0]!]); }
    }
    const kept = rows.filter(x => !this.base(names, x.r[0]!.toLowerCase()));
    return { ...s, table: { head: [...t.head, 'Also made'],
      rows: kept.map(x => [...x.r, (variants.get(x.r[0]!.toLowerCase()) ?? []).join(', ')]),
      ids: kept.map(x => x.id), ...t.statuses ? { statuses: kept.map(x => x.status!) } : {} } };
  }
  private static base(names: Set<string>, name: string): string | undefined {
    return [...names].find(n => n !== name && name.endsWith(` ${n}`));
  }
  // Is a creature entry a people's, by its species id?
  static people(e: Entry): string | undefined { return this.peoples[e.id.replace(/^species:/, '')]; }
}
