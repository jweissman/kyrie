import type { Entry, Section } from './model';
import { EmblemCategories } from '../presentation/emblem-categories';
import { DrawnEmblems } from '../presentation/drawn-emblems';

// A part of the book: one of the owner's ontology emblems and the chapters it holds
// (doc/design/encyclopedia-architecture.md). The contents read the book top-down by them.
export interface Part { id: string; title: string; emblem: string; chapters: string[] }

// The encyclopedia organised by the owner's emblems (OR-7171): nine parts, each the ontology's emblem; each section and
// entry named its category, so that every client heads it with that category's emblem; the wonders worn and wielded
// grouped by their kinds. The engine's naming, never the page's.
export class EncyclopediaParts {
  static readonly parts: Part[] = [
    { id: 'wonder', title: 'Wonders and things', emblem: 'ontology:wonder', chapters: ['wonders', 'arms'] },
    { id: 'life', title: 'Folk and their lives', emblem: 'ontology:life', chapters: ['peoples', 'lives', 'tongues'] },
    { id: 'calling', title: 'Callings', emblem: 'ontology:calling', chapters: ['callings'] },
    { id: 'perk', title: 'Perks', emblem: 'ontology:perk', chapters: ['perks'] },
    { id: 'magic', title: 'Magic', emblem: 'ontology:magic', chapters: ['magic', 'conditions'] },
    { id: 'animal', title: 'Creatures', emblem: 'ontology:animal', chapters: ['creatures'] },
    { id: 'plant', title: 'Plants', emblem: 'ontology:plant', chapters: ['plants'] },
    { id: 'god', title: 'Gods and the old makers', emblem: 'ontology:god', chapters: ['gods', 'history'] },
    { id: 'plane', title: 'The world and the planes', emblem: 'ontology:plane', chapters: ['planes', 'lands'] }];
  static part(chapter: string): Part | undefined { return this.parts.find(p => p.chapters.includes(chapter)); }
  // A section's category by its id: the creatures' orders and a calling's levels and slots by what the id names
  // (order, calling), and the families whose every entry is one category by theirs.
  private static readonly sections: [RegExp, string][] = [
    [/^species-(.+)$/, 'order'], [/^(?:progression|slots)-(.+)$/, 'calling'],
    [/^(?:ancestries|backgrounds|skills)$/, 'ontology:life'], [/^callings$/, 'ontology:calling'],
    [/^(?:traits-perk|feats)$/, 'ontology:perk'], [/^(?:magic|spells-.+)$/, 'ontology:magic'],
    [/^(?:gods-all|domains-all)$/, 'ontology:god'], [/^planes-all$/, 'ontology:plane'], [/^plants$/, 'ontology:plant'],
    [/^species$/, 'ontology:animal'], [/^armour$/, 'items:mail'], [/^stones$/, 'items:jewel']];
  static sectionOf(id: string): string | undefined {
    for (const [re, of] of this.sections) {
      const m = re.exec(id);
      if (!m) { continue; }
      if (of === 'order') { return EmblemCategories.order(m[1]!); }
      if (of === 'calling') { return DrawnEmblems.of(`callings:${m[1]}`) ? `callings:${m[1]}` : undefined; }
      return of;
    }
    return undefined;
  }
  // A section with its category and its entries' (and its table rows'), all the way down.
  static named(s: Section): Section {
    const category = s.category ?? this.sectionOf(s.id), t = s.table;
    const stones = s.id === 'stones';
    return { ...s, ...category ? { category } : {},
      ...s.entries ? { entries: s.entries.map(e => this.entry(e, stones)) } : {},
      ...t ? { table: { ...t, categories: t.rows.map((r, i) => EmblemCategories.of({ id: t.ids?.[i] ?? 'item:',
        title: r[0] ?? '' })) } } : {},
      ...s.sections ? { sections: s.sections.map(x => this.named(x)) } : {} };
  }
  private static entry(e: Entry, stone: boolean): Entry {
    const category = stone ? 'items:jewel' : EmblemCategories.of(e);
    return category ? { ...e, category } : e;
  }
  // The wonders worn and wielded, many and of every kind, grouped by their kinds (rings, amulets, staves …), each group
  // headed by its kind's emblem; those of no drawn kind together at the end.
  static grouped(s: Section): Section {
    const entries = s.entries ?? [];
    if (entries.length < 12) { return s; }
    const kinds = new Map<string, Entry[]>();
    for (const e of entries) {
      const k = EmblemCategories.of(e) ?? '';
      kinds.set(k, [...kinds.get(k) ?? [], e]);
    }
    const order = [...kinds.keys()].filter(Boolean).sort((a, b) => DrawnEmblems.ids().indexOf(a)
      - DrawnEmblems.ids().indexOf(b));
    const groups: Section[] = order.map(k => ({ id: `${s.id}-${k.replace(':', '-')}`,
      title: EncyclopediaParts.plural(DrawnEmblems.of(k)!.word), category: k, entries: kinds.get(k)! }));
    const rest = kinds.get('') ?? [];
    return { id: s.id, title: s.title, ...s.intro ? { intro: s.intro } : {},
      sections: [...groups, ...rest.length ? [{ id: `${s.id}-other`, title: 'Other things', entries: rest }] : []] };
  }
  // A kind's word made the name of its group.
  private static readonly irregular: Record<string, string> = { mail: 'Mail and armour', fish: 'Fish',
    'mortar and pestle': 'Mortars and pestles', 'ale tankard': 'Tankards', 'basket of apples': 'Baskets of apples',
    undead: 'Undead', fey: 'Fey' };
  static plural(word: string): string {
    const w = word.toLowerCase();
    if (this.irregular[w]) { return this.irregular[w]; }
    const said = /(s|ss)$/.test(w) ? w : w.endsWith('ff') ? w.replace(/ff$/, 'ves') : /(sh|ch|x)$/.test(w) ? `${w}es`
      : `${w}s`;
    return said.slice(0, 1).toUpperCase() + said.slice(1);
  }
}
