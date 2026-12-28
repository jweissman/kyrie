import { Pressable } from './pressable';
import { useEffect } from 'react';
import { BookContent } from './book-content';
import type { ReaderApp } from './reader-app';
import { Typography } from '../../src/presentation/typography';
import { BookPages, type BookLeaf } from '../../src/creation/book-pages';
import type { EnginePage, PageRow } from '../../src/creation/opening-pages';
import { ChoiceRow } from './stage/choice-row';
import { PageFrame } from './page-frame';
import { PageActs } from './page-acts';
import { PressGuard } from './press-guard';
import { Figures } from './creation/figures';
import { CreationCards } from './creation/creation-cards';
import { DrawnEmblems } from '../../src/presentation/drawn-emblems';
import { BooksSeasoned } from './books-seasoned';
import { Glyphs } from './creation/glyphs';
import { BookFeats } from '../../src/presentation/book-feats';

// How a row of the books is taken: by its act (PageActs) in the books' own pages; over the game (EncyclopediaOverlay),
// a page of the book is opened where the overlay stands, and the way out of the books puts it away.
export type BookGo = (row: PageRow) => () => void;
// The encyclopedia's own pages in the frame (BookPages, OR-2514, OR-8503, OR-8504), opened from the title's quiet book
// link or over the game: the folio's form on the books' parchment (the theme the engine hints for every page of the
// books, OR-8507), every part of it the engine's. Its rows are the frame's (the menu slot's, OR-8545): where the engine
// says its grouped rows are cards (PageHints.present), those rows are drawn as cards, each its emblem, its words, what
// it is for and the callings' their figures; the rest as rows. A page a page deep is its leaf: a calling's statbox and
// levels, a people's or a perk's gifts, and every other entry's kind by its emblem, its plate in ink, its words and what
// it does in play. No row draws a glyph in its label (OR-8547), and the game's name is not said over every page
// (OR-8549): the book's running head says whose book it is. Escape takes the row the engine names its way back.
export class BookPage {
  // known: a page of what the company knows itself (KnownEntry), drawn as the books' own are.
  static View({ app, at: asked, go, within, known }: { app: ReaderApp; at?: string; go?: BookGo; within?: string;
    known?: EnginePage }) {
    useEffect(() => { BookContent.load(app); });
    const at = asked ?? app.state.book ?? BookPages.shelf, take = go ?? PageActs.take.bind(PageActs, app);
    const page = known ?? BookPages.page(at, { ...BookContent.sources(app), ...within ? { within } : {} },
      app.state.options, BooksSeasoned.read()), leaf = page.leaf;
    const cards = page.hints.present === 'cards' ? page.rows.filter(r => r.group && !BookFeats.heads.has(r.group)) : [];
    const rows = page.rows.filter(r => !cards.includes(r));
    const theme = page.hints.theme === 'books' || page.hints.theme === 'folio' ? page.hints.theme : undefined;
    // Over the game, a page of its own beside the game's (its id the game's #page's no longer).
    return <PageFrame.View kind="book" className="opening book-page" attrs={{ 'data-mode': 'book', 'data-book': at,
      ...within ? { id: 'book-over' } : {} }}
      {...theme ? { theme } : {}}
      narrative={<>
        <p className="book-running">{BookPages.heading}</p>
        <h1 className="book-heading">{leaf?.figure && <Figures.View figure={leaf.figure} size="icon"
          className="book-figure" apart="leaf" />}{Typography.curl(page.ask)}</h1>
        {leaf?.kind && BookPage.kind(leaf)}
        {page.line && <p className="book-line">{Typography.curl(page.line)}</p>}
        {page.waits && <p className="book-line" role="status">{page.waits}</p>}
        {leaf && BookPage.leaf(leaf)}
      </>}
      menu={<>
        {cards.length > 0 && <nav className="book-cards" aria-label={cards[0]!.group}>
          {cards.map(row => BookPage.card(row, take))}</nav>}
        <ul className="rows">{rows.map(row => <li key={row.id}>{BookPage.row(page, row, take)}{BookPage.peek(row)}</li>)}
        </ul>
      </>} />;
  }
  // What an entry is, under its name: its category's emblem and what the book calls it.
  private static kind(leaf: BookLeaf) {
    return <p className="book-kind" data-region="kind">{BookPage.emblem(leaf.emblem, 'book-kind-emblem')}
      {Typography.curl(leaf.kind!)}</p>;
  }
  // An emblem from the one language (OR-8505): the owner's drawing where it is one, else its line glyph.
  private static emblem(id: string | undefined, className: string) {
    const drawn = DrawnEmblems.of(id);
    return drawn ? <img className={className} src={drawn.src} alt="" data-emblem={drawn.id} />
      : id && Glyphs.has(id) ? <span className={`${className} book-glyph`} data-emblem={id}><Glyphs.View id={id} /></span>
        : null;
  }
  // A page a page deep: a calling's statbox, else what a people or a perk gives (OR-2901), as creation's book draws
  // them; an entry's plate printed in ink, its words and parts, its facts, and what it does in play.
  private static leaf(leaf: BookLeaf) {
    const e = leaf.entry;
    return <div className="creation-book book-sheet" data-region="leaf">
      {leaf.opening && <img className={`book-opening${leaf.opening.height > leaf.opening.width ? ' standing' : ''}`}
        {...leaf.opening} loading="lazy" />}
      {leaf.plate && <img className="book-plate" src={leaf.plate} alt="" loading="lazy" />}
      {e.statbox ? <CreationCards.Statbox entry={e} />
        : (e.scores || e.groups?.length || e.gives?.length) && <CreationCards.Gives entry={e} />}
      <CreationCards.Words entry={e} />
      {!e.statbox && e.rules.length > 0 && <section className="book-rules" aria-label="In play" data-region="rules">
        <h3>In play</h3>{e.rules.map((r, i) => <p key={i}>{Typography.curl(r)}{BookPage.source(leaf.rulesFrom?.[i])}
        </p>)}</section>}
      <CreationCards.Ways entry={e} />
    </div>;
  }
  // For an author (OR-9994): a rule's quiet way to the line it is read from, where the engine gives one.
  private static source(href: string | null | undefined) {
    return href ? <a className="book-source" href={href} aria-label="Open its source in the editor">source</a> : null;
  }
  // A row drawn as a card, as the engine's hint says: its category's drawn emblem, its words, the figures it holds up,
  // what it is for and how many, sending its act.
  private static card(row: PageRow, take: BookGo) {
    const inside = <>
      {BookPage.emblem(row.emblem, 'book-card-emblem')}
      <h2>{Typography.curl(row.label)}</h2>
      {row.figures?.length ? <span className="book-card-figures" aria-hidden="true">{row.figures.map(f =>
        <Figures.View key={f.at} figure={f} size="icon" apart="card" />)}</span> : null}
      {row.say && <p>{Typography.curl(row.say)}</p>}
      {row.aside && <span className="book-card-n">{row.aside}</span>}
    </>;
    const own = { 'data-nav': true, 'data-action': row.id, ...row.said ? { 'aria-label': row.said } : {} };
    return row.act.kind === 'read'
      ? <a key={row.id} className="book-card" href={row.act.href} target="_blank" rel="noopener" {...own}>{inside}</a>
      : <Pressable.Own key={row.id} className="book-card" data-control="book-card" {...own}
        {...PressGuard.once(take(row))}>{inside}</Pressable.Own>;
  }
  // What a row to an entry says of it, shown while the row is hovered or reached by the keyboard (OR-9990): the
  // entry's head, as the engine gives it (BookPeek), set under the row in the menu's own column, never over the page's
  // words; no control, it takes no pointer.
  private static peek(row: PageRow) {
    return row.say ? <p className="book-peek" role="tooltip" id={BookPage.peekId(row)}>{Typography.curl(row.say)}</p>
      : null;
  }
  private static peekId(row: PageRow): string { return `peek-${row.id.replace(/[^a-zA-Z0-9-]+/g, '-')}`; }
  // A row as the engine gives it: a calling's by its figure, else its words alone; the whole book a link, opened
  // over the page (EncyclopediaOverlay); the way back marked as Escape's.
  private static row(page: EnginePage, row: PageRow, take: BookGo) {
    const own = { 'data-nav': true, ...row.said ? { 'aria-label': row.said } : {},
      ...row.say ? { 'aria-describedby': BookPage.peekId(row) } : {},
      ...page.back === row.id ? { 'data-back': true } : {} };
    if (row.act.kind === 'read') {
      return <ChoiceRow.Link data={{ action: row.id }} href={row.act.href} label={Typography.curl(row.label)} plain="neutral"
        own={{ target: '_blank', rel: 'noopener', ...own }} />;
    }
    return <ChoiceRow.Button data={{ action: row.id }} label={Typography.curl(row.label)} plain="neutral"
      {...row.figure ? { figure: row.figure } : {}}
      {...row.aside ? { aside: row.aside } : {}} own={{ ...own, ...PressGuard.once(take(row)) }} />;
  }
}
