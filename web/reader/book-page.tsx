import type { ReaderApp } from './reader-app';
import { Identity } from '../../src/presentation/identity';
import { Typography } from '../../src/presentation/typography';
import { BookPages } from '../../src/creation/book-pages';
import type { EnginePage, PageRow } from '../../src/creation/opening-pages';
import { ChoiceRow } from './stage/choice-row';
import { PageFrame } from './page-frame';
import { PageActs } from './page-acts';
import { PressGuard } from './press-guard';
import { Figures } from './creation/figures';
import { CreationCards } from './creation/creation-cards';
import { DrawnEmblems } from '../../src/presentation/drawn-emblems';
import { BooksSeasoned } from './books-seasoned';

// The encyclopedia's own pages in the frame (BookPages, OR-2514, OR-8503), opened from the title's quiet book link: the
// folio's form on the books' parchment (the theme the engine hints for every page of the books, OR-8507), every part of
// it the engine's. Its books, then a book's subjects, held up as cards where the engine says its grouped rows are cards
// (PageHints.present), each its emblem, its words, what it is for, and the callings' their figures; the
// callings each a row by its figure; a calling's page its leaf, a page deep (its statbox, its levels, its account and
// its ways: the same parts creation's book draws, CreationCards), its rows the pages either side and the way back.
// Every row sends its act (PageActs); Escape takes the row the engine names its way back.
export class BookPage {
  static View({ app }: { app: ReaderApp }) {
    const at = app.state.book ?? BookPages.shelf;
    const page = BookPages.page(at, app.state.catalog, app.state.options, BooksSeasoned.read());
    const named = Identity.named(app.props.query), leaf = page.leaf;
    const cards = page.hints.present === 'cards' ? page.rows.filter(r => r.group) : [];
    const rows = page.rows.filter(r => !cards.includes(r));
    const theme = page.hints.theme === 'books' || page.hints.theme === 'folio' ? page.hints.theme : undefined;
    return <PageFrame.View kind="book" className="opening book-page" attrs={{ 'data-mode': 'book', 'data-book': at }}
      {...theme ? { theme } : {}}
      header={<p className="label folio-head">{Identity.spoken(named.game)}</p>}
      narrative={<>
        <p className="book-running">{BookPages.heading}</p>
        <h1 className="book-heading">{leaf?.figure && <Figures.View figure={leaf.figure} size="icon"
          className="book-figure" apart="leaf" />}{Typography.curl(page.ask)}</h1>
        {page.line && <p className="book-line">{Typography.curl(page.line)}</p>}
        {page.waits && <p className="book-line" role="status">{page.waits}</p>}
        {leaf && <div className="creation-book book-sheet" data-region="leaf">
          {/* A calling's statbox, else what a people or a perk gives (OR-2901), as creation's book draws them. */}
          {leaf.entry.statbox ? <CreationCards.Statbox entry={leaf.entry} />
            : (leaf.entry.scores || leaf.entry.groups?.length || leaf.entry.gives?.length)
              && <CreationCards.Gives entry={leaf.entry} />}
          <CreationCards.Words entry={leaf.entry} />
          <CreationCards.Ways entry={leaf.entry} />
        </div>}
      </>}
      menu={<>
        {cards.length > 0 && <nav className="book-cards" aria-label={cards[0]!.group}>
          {cards.map(row => BookPage.card(app, row))}</nav>}
        <ul className="rows">{rows.map(row => <li key={row.id}>{BookPage.row(app, page, row)}</li>)}</ul>
      </>} />;
  }
  // A card of the four: its category's drawn emblem, its words, the figures it holds up, what it is for and how many (the callings'), sending its
  // act; a chapter of the encyclopedia apart as a link that says so.
  private static card(app: ReaderApp, row: PageRow) {
    const emblem = DrawnEmblems.of(row.emblem);
    const inside = <>
      {emblem && <img className="book-card-emblem" src={emblem.src} alt="" data-emblem={emblem.id} />}
      <h2>{Typography.curl(row.label)}</h2>
      {row.figures?.length ? <span className="book-card-figures" aria-hidden="true">{row.figures.map(f =>
        <Figures.View key={f.at} figure={f} size="icon" apart="card" />)}</span> : null}
      {row.say && <p>{Typography.curl(row.say)}</p>}
      {row.aside && <span className="book-card-n">{row.aside}</span>}
    </>;
    const own = { 'data-nav': true, 'data-action': row.id, ...row.said ? { 'aria-label': row.said } : {} };
    return row.act.kind === 'read'
      ? <a key={row.id} className="book-card" href={row.act.href} target="_blank" rel="noopener" {...own}>{inside}</a>
      : <button key={row.id} type="button" className="book-card" data-control="book-card" {...own}
        {...PressGuard.once(PageActs.take(app, row))}>{inside}</button>;
  }
  // A row as the engine gives it: a calling's by its figure; one that opens apart a link saying so; the way back
  // marked as Escape's.
  private static row(app: ReaderApp, page: EnginePage, row: PageRow) {
    const own = { 'data-nav': true, ...row.said ? { 'aria-label': row.said } : {},
      ...page.back === row.id ? { 'data-back': true } : {} };
    if (row.act.kind === 'read') {
      return <ChoiceRow.Link data={{ action: row.id }} href={row.act.href} label={row.label} plain="neutral"
        own={{ target: '_blank', rel: 'noopener', ...own }} />;
    }
    return <ChoiceRow.Button data={{ action: row.id }} label={row.label} plain="neutral"
      {...row.figure ? { figure: row.figure } : row.glyph ? { glyph: row.glyph } : {}}
      {...row.aside ? { aside: row.aside } : {}} own={{ ...own, ...PressGuard.once(PageActs.take(app, row)) }} />;
  }
}
