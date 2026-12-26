import { Wikilinks, type WikiIndex } from 'kyr-lang';
import type { Section } from './model';
import type { Where } from './encyclopedia';
import { HandbookHtml } from './render-html';

// The encyclopedia's own words as a page sets them: escaped, and each wikilink (`[[label|Entry]]`) a link into the
// entry it names, resolved against the book's own entries as the page is built; one naming no entry fails the build
// there.
export class EncyclopediaWords {
  static section(s: Section): string {
    return s.anchor ?? HandbookHtml.anchor(s.id);
  }
  static address(sections: Section[], entries: Set<string>): void {
    for (const s of sections) {
      const id = HandbookHtml.anchor(s.id);
      if (entries.has(id)) { s.anchor = 'order-' + id; }
      if (s.sections) { this.address(s.sections, entries); }
    }
  }
  static leaf(id: string, chapter = ''): string {
    return `${chapter ? `${chapter}.html` : ''}?entry=${encodeURIComponent(HandbookHtml.anchor(id))}`;
  }
  private static readonly indices = new WeakMap<Map<string, Where>, WikiIndex>();
  // The book's entries by name and by id, the first of each name kept.
  static index(where: Map<string, Where>): WikiIndex {
    const kept = this.indices.get(where);
    if (kept) { return kept; }
    const names = new Map<string, string>();
    for (const [id, w] of where) {
      for (const n of [w.title.toLowerCase(), id.toLowerCase()]) { if (!names.has(n)) { names.set(n, id); } }
    }
    this.indices.set(where, names);
    return names;
  }
  static inline(text: string, where: Map<string, Where>, at = 'the encyclopedia'): string {
    if (!Wikilinks.has(text)) { return HandbookHtml.esc(text); }
    const resolved = Wikilinks.resolve(text, this.index(where), at);
    return Wikilinks.spans(resolved).map(s => {
      const w = s.link ? where.get(s.link) : undefined;
      // A spell's name in italics where it is spoken of, as the manuals set one (EncyclopediaHtml.css).
      const spell = w && s.link!.startsWith('ability:') && /\bspell\b/.test(w.kind ?? '');
      return w ? `<a class="wikilink${spell ? ' spell' : ''}" href="${this.leaf(s.link!, w.chapter)}">${HandbookHtml.esc(s.text)}</a>`
        : HandbookHtml.esc(s.text);
    }).join('');
  }
  static html(paragraphs: readonly string[], where: Map<string, Where>, className: string): string {
    return paragraphs.map(p => `<p class="${className}">${this.inline(p, where)}</p>`).join('');
  }
}
