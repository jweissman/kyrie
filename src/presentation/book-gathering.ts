import type { BookChapter, BookEntry, BookSection } from './books';

// What a subject of the books holds, gathered for its entrance (the owner, 24 December: "several pages that are
// largely empty that seem like opportunities for content (eg 'entrance' pages like the bestiary)"; OR-9723): how many
// entries in how many groups, its largest groups by their counts, where its kinds are met most (by the "Found in" its
// entries say) and a few of its plates, one from each of its largest groups, each to its entry. Counted from the
// book's own content, the same for the book apart and the book in the frame; nothing is said that the entries do not.
export interface Gathered { facts: [string, string][]; plates: { id: string; title: string; plate: string }[] }
export class BookGathering {
  static readonly groups = 6;
  static readonly plates = 4;
  static readonly places = 5;
  static of(c: BookChapter): Gathered {
    // A section under the subject's own name stands for the subject: its groups are the subject's.
    const groups = c.sections.flatMap(s => s.title === c.title && s.sections?.length ? s.sections : [s])
      .map(s => ({ s, all: BookGathering.entries(s) })).filter(g => g.all.length)
      .sort((a, b) => b.all.length - a.all.length);
    const n = groups.reduce((sum, g) => sum + g.all.length, 0);
    if (!n) { return { facts: [], plates: [] }; }
    const most = groups.slice(0, this.groups).map(g => `${g.s.title} (${g.all.length})`);
    const met = this.met(groups.flatMap(g => g.all));
    const facts: [string, string][] = [['Holds', `${n} ${n === 1 ? 'entry' : 'entries'}${groups.length > 1
      ? ` in ${groups.length} groups` : ''}`],
    ...groups.length > 1 ? [['The most', `${most.join(', ')}${groups.length > this.groups ? ', and more' : ''}`] as
      [string, string]] : [],
    ...met.length ? [['Met most in', met.join(', ')] as [string, string]] : []];
    const plates = groups.flatMap(g => g.all.find(e => e.plate) ?? []).slice(0, this.plates)
      .map(e => ({ id: e.id, title: e.title, plate: e.plate! }));
    return { facts, plates };
  }
  // Every entry a section holds, all the way down.
  static entries(s: BookSection): BookEntry[] {
    return [...s.entries ?? [], ...(s.sections ?? []).flatMap(x => this.entries(x))];
  }
  // The places its entries are found in, the most often said first (ties by name).
  private static met(entries: BookEntry[]): string[] {
    const counts = new Map<string, number>();
    for (const e of entries) {
      const found = e.facts?.find(([k]) => k === 'Found in' || k === 'Grows in')?.[1];
      for (const p of found?.split(/,\s*/) ?? []) { if (p) { counts.set(p, (counts.get(p) ?? 0) + 1); } }
    }
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, this.places).map(([p]) => p);
  }
}
