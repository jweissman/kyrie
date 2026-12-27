import { Wikilinks } from 'kyr-lang';
import type { Entry, Section, Table } from './model';
import type { Encyclopedia } from './encyclopedia';
import type { BookChapter, BookData, BookEntry, BookSection } from '../presentation/books';
import { BookBattle } from './book-battle';
import { HandbookHtml } from './render-html';
import { EncyclopediaWords } from './encyclopedia-words';
import { EncyclopediaPlates } from './encyclopedia-plates';
import type { EncyclopediaOrigins } from './encyclopedia-origins';

// The encyclopedia's content for the book in the frame (OR-8504; the owner, 13 December: "you still can't see an
// individual entity's entries"): every chapter, section and entry of the book apart, and every row of its tables as an
// entry of its own (a background, a weapon), each by its anchor, so that whatever a page of play links to is a page of
// its own. Written beside the book apart (HandbookPublisher.encyclopedia: encyclopedia/book.js).
export class EncyclopediaData {
  private readonly where: ReturnType<Encyclopedia['where']>;
  // origins: where each entry is read from (OR-9994), carried on the model for an author's page; none, none carried.
  constructor(private readonly book: Encyclopedia, private readonly origins?: EncyclopediaOrigins) {
    this.where = book.where();
  }
  data(bouts = false): BookData {
    const chapters = this.book.chapters.map(c => this.chapter(c));
    if (!bouts) { return { chapters }; }
    const rehearsals: Record<string, string> = {};
    for (const [id, w] of this.where) {
      if (!BookBattle.supports(id)) { continue; }
      const href = 'encyclopedia/' + EncyclopediaWords.leaf(id, w.chapter) + '&rehearse=1';
      rehearsals['entry:' + HandbookHtml.anchor(id)] = href;
      if (id.startsWith('class:')) { rehearsals[id.replace('class:', 'calling:')] = href; }
      if (id.startsWith('ancestry:')) { rehearsals[id.replace('ancestry:', 'peoples:')] = href; }
    }
    return { chapters, rehearsals };
  }
  private chapter(c: Encyclopedia['chapters'][number]): BookChapter {
    const opening = EncyclopediaPlates.opening(c.id);
    return { id: c.id, title: c.title, lede: c.lede.map(p => this.plain(p).text),
      sections: c.sections.map(s => this.section(s)), ...opening ? { opening } : {} };
  }
  private section(s: Section): BookSection {
    const entries = [...(s.entries ?? []).map(e => this.entry(e)), ...s.table ? this.rows(s.table) : []];
    return { id: EncyclopediaWords.section(s), title: s.title, ...s.category ? { category: s.category } : {},
      ...s.intro?.length ? { intro: s.intro.map(p => this.plain(p).text) } : {},
      ...entries.length ? { entries } : {},
      ...s.sections?.length ? { sections: s.sections.map(x => this.section(x)) } : {} };
  }
  private entry(e: Entry): BookEntry {
    const seen = (e.seen ?? []).map(p => this.plain(p));
    const said = (e.text ?? []).map(p => this.plain(p)), rules = (e.rules ?? []).map(p => this.plain(p));
    const parts = (e.parts ?? []).map(([h, p]) => [h, this.plain(p)] as const);
    const facts = (e.facts ?? []).map(([k, v]) => [k, this.plain(v)] as const);
    const told = [...seen, ...said, ...rules, ...parts.map(([, x]) => x), ...facts.map(([, x]) => x)];
    const refs = [...new Set([...e.refs ?? [], ...told.flatMap(x => x.links)])]
      .filter(id => id !== e.id && this.where.has(id)).map(id => HandbookHtml.anchor(id));
    return { id: HandbookHtml.anchor(e.id), title: e.title, ...e.kind ? { kind: e.kind } : {},
      ...e.category ? { category: e.category } : {},
      ...seen.length ? { seen: seen.map(x => x.text) } : {}, ...said.length ? { text: said.map(x => x.text) } : {},
      ...parts.length ? { parts: parts.map(([h, p]) => [h, p.text] as [string, string]) } : {},
      ...facts.length ? { facts: facts.map(([k, v]) => [k, v.text] as [string, string]) } : {},
      ...rules.length ? { rules: rules.map(x => x.text) } : {},
      ...refs.length ? { refs } : {}, ...e.painting ? { plate: EncyclopediaPlates.ink(e.painting) } : {},
      ...e.figure ? { figure: e.figure } : {}, ...this.from(e) };
  }
  // Where an entry is read from, and each of its rules that is an entry of its own (OR-9994).
  private from(e: Entry): Pick<BookEntry, 'origin' | 'rulesFrom'> {
    const origin = this.origins?.of(e.id);
    const rulesFrom = e.rules?.length && e.rulesOf?.length
      ? e.rules.map((_, i) => (e.rulesOf![i] && this.origins?.of(e.rulesOf![i]!)) || null) : [];
    return { ...origin ? { origin } : {}, ...rulesFrom.some(Boolean) ? { rulesFrom } : {} };
  }
  // A table's rows, each an entry: its first cell its name, the rest its facts under the table's heads.
  private rows(t: Table): BookEntry[] {
    return t.rows.flatMap((r, i) => {
      const id = t.ids?.[i];
      if (!id) { return []; }
      const cells = t.head.slice(1).map((h, j) => [h, this.plain(r[j + 1] ?? '')] as const).filter(([, v]) => v.text);
      const facts = cells.map(([h, v]) => [h, v.text] as [string, string]);
      const refs = [...new Set(cells.flatMap(([, v]) => v.links))].filter(x => x !== id && this.where.has(x))
        .map(x => HandbookHtml.anchor(x));
      const category = t.categories?.[i];
      const origin = this.origins?.of(id);
      return [{ id: HandbookHtml.anchor(id), title: r[0] ?? id, ...category ? { category } : {},
        ...facts.length ? { facts } : {}, ...refs.length ? { refs } : {}, ...origin ? { origin } : {} }];
    });
  }
  // A paragraph's words plain, each wikilink its label, and the entries it named.
  private plain(text: string): { text: string; links: string[] } {
    if (!Wikilinks.has(text)) { return { text, links: [] }; }
    const spans = Wikilinks.spans(Wikilinks.resolve(text, EncyclopediaWords.index(this.where), 'the encyclopedia'));
    return { text: spans.map(s => s.text).join(''), links: spans.flatMap(s => s.link ? [s.link] : []) };
  }
}
