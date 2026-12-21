import { PresentationResources, type DrawnSheet } from '../ports/presentation-resources';

// The owner's drawn emblems (data/paintings/emblems.json, `drawn`;
// doc/design/direction-2026-11-29-emblems.md (archived: docs-prune-2026-12-28)): one
// for each category (the ontology's top level, the callings, the monster orders, the item, weapon and mundane kinds),
// keyed `set:cell` (ontology:animal, orders:undead, items:ring), cut to ink on nothing by scripts/emblem-cut.py. An
// emblem always stands for a category, never one thing: the wonders' sheet is plates, each for its one wonder, and
// never an emblem here.
export interface DrawnEmblem { id: string; set: string; cell: string; word: string; src: string }
export class DrawnEmblems {
  private static readonly made = new WeakMap<object, Map<string, DrawnEmblem>>();
  static sheets(): DrawnSheet[] { return PresentationResources.emblems().drawn?.sheets ?? []; }
  private static all(): Map<string, DrawnEmblem> {
    const table = PresentationResources.emblems(), kept = this.made.get(table);
    if (kept) { return kept; }
    const out = new Map<string, DrawnEmblem>();
    for (const s of (table.drawn?.sheets ?? []).filter(x => (x.kind ?? 'emblem') === 'emblem')) {
      for (const cell of s.cells) {
        const id = `${s.set}:${cell}`;
        out.set(id, { id, set: s.set, cell, word: s.words?.[cell] ?? cell, src: `paintings/${s.path}/${cell}.webp` });
      }
    }
    this.made.set(table, out);
    return out;
  }
  static of(id: string | undefined): DrawnEmblem | undefined { return id ? this.all().get(id) : undefined; }
  static ids(): string[] { return [...this.all().keys()]; }
  // The wonders' plates (kind: plate), each a singular thing's illustration, by its cell.
  static plates(): { id: string; src: string; word: string }[] {
    return this.sheets().filter(s => s.kind === 'plate').flatMap(s => s.cells.map(cell => ({ id: cell,
      src: `paintings/${s.path}/${cell}.webp`, word: s.words?.[cell] ?? cell })));
  }
  // The emblem as markup, for a page drawn as text (the Encyclopedia): an image of ink on nothing, at the text's size,
  // said by its category's word (an emblem is a mark, never a control).
  static html(id: string | undefined, root = '../', className = 'mark'): string {
    const e = this.of(id);
    return e ? `<img class="${className}" src="${root}${e.src}" alt="" title="${e.word}" data-emblem="${e.id}">` : '';
  }
}
