import { Wikilinks } from 'kyr-lang';
import type { Entry, Section, Table } from './model';
import type { Encyclopedia } from './encyclopedia';
import type { BookChapter, BookData, BookEntry, BookSection } from '../presentation/books';
import { HandbookHtml } from './render-html';
import { EncyclopediaWords } from './encyclopedia-words';
import { EncyclopediaPlates } from './encyclopedia-plates';

// The encyclopedia's content for the book in the frame (OR-8504; the owner, 13 December: "you still can't see an
// individual entity's entries"): every chapter, section and entry of the book apart, and every row of its tables as an
// entry of its own (a background, a weapon), each by its anchor, so that whatever a page of play links to is a page of
// its own. Written beside the book apart (HandbookPublisher.encyclopedia: encyclopedia/book.js).
export class EncyclopediaData {
  private readonly where: ReturnType<Encyclopedia['where']>;
  constructor(private readonly book: Encyclopedia) { this.where = book.where(); }
  data(): BookData { return { chapters: this.book.chapters.map(c => this.chapter(c)) }; }
  private chapter(c: Encyclopedia['chapters'][number]): BookChapter {
    return { id: c.id, title: c.title, lede: c.lede, sections: c.sections.map(s => this.section(s)) };
  }
  private section(s: Section): BookSection {
    const entries = [...(s.entries ?? []).map(e => this.entry(e)), ...s.table ? this.rows(s.table) : []];
    return { id: HandbookHtml.anchor(s.id), title: s.title, ...s.category ? { category: s.category } : {},
      ...s.intro?.length ? { intro: s.intro.map(p => this.plain(p).text) } : {},
      ...entries.length ? { entries } : {},
      ...s.sections?.length ? { sections: s.sections.map(x => this.section(x)) } : {} };
  }
  private entry(e: Entry): BookEntry {
    const said = (e.text ?? []).map(p => this.plain(p)), rules = (e.rules ?? []).map(p => this.plain(p));
    const refs = [...new Set([...e.refs ?? [], ...said.flatMap(x => x.links), ...rules.flatMap(x => x.links)])]
      .filter(id => id !== e.id && this.where.has(id)).map(id => HandbookHtml.anchor(id));
    return { id: HandbookHtml.anchor(e.id), title: e.title, ...e.kind ? { kind: e.kind } : {},
      ...e.category ? { category: e.category } : {},
      ...said.length ? { text: said.map(x => x.text) } : {},
      ...e.parts?.length ? { parts: e.parts.map(([h, p]) => [h, this.plain(p).text] as [string, string]) } : {},
      ...e.facts?.length ? { facts: e.facts } : {}, ...rules.length ? { rules: rules.map(x => x.text) } : {},
      ...refs.length ? { refs } : {}, ...e.painting ? { plate: EncyclopediaPlates.ink(e.painting) } : {},
      ...e.figure ? { figure: e.figure } : {} };
  }
  // A table's rows, each an entry: its first cell its name, the rest its facts under the table's heads.
  private rows(t: Table): BookEntry[] {
    return t.rows.flatMap((r, i) => {
      const id = t.ids?.[i];
      if (!id) { return []; }
      const facts = t.head.slice(1).map((h, j) => [h, r[j + 1] ?? ''] as [string, string]).filter(([, v]) => v);
      const category = t.categories?.[i];
      return [{ id: HandbookHtml.anchor(id), title: r[0] ?? id, ...category ? { category } : {},
        ...facts.length ? { facts } : {} }];
    });
  }
  // A paragraph's words plain, each wikilink its label, and the entries it named.
  private plain(text: string): { text: string; links: string[] } {
    if (!Wikilinks.has(text)) { return { text, links: [] }; }
    const spans = Wikilinks.spans(Wikilinks.resolve(text, EncyclopediaWords.index(this.where), 'the encyclopedia'));
    return { text: spans.map(s => s.text).join(''), links: spans.flatMap(s => s.link ? [s.link] : []) };
  }
}
