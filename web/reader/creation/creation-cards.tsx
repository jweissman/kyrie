import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import type { CreationCard, CreationStep } from '../../../src/creation/creation-flow';
import { Typography } from '../../../src/presentation/typography';
import { Presses, type Press } from '../../../src/presentation/press';
import { PressGuard } from '../press-guard';
import { HeldPress } from '../held-press';
import { ChoiceRow } from '../stage/choice-row';
import { Glyphs } from './glyphs';
import { ComposedRow } from './composed-row';
import { TakeRow } from './take-row';
import type { Offer } from './composed-options';

// Whether a card's page is open (reading: the page of the card considered), the card turning over to it, and the
// gestures that open it, turn it to another and go back to the cards.
export interface Book { reading: boolean; turning?: string; open: (id: string) => void; back: () => void;
  page: (id: string) => void }

// A step the engine hints as cards (CreationStep.present: the ancestry; the owner, 27 November: "If anything is a card,
// it's this, even if we use the card very sparingly, and the cards would be an instrument that doubled what the menu
// can already do: the menu would still be there"; OR-1801). The cards are the step's own cards, one to each of the
// menu's rows and in their order, drawn beside the menu: coming to a card considers it as coming to its row does, and
// a press turns it over to its page in the book (Book); where the engine says the choice is held (CreationStep.press,
// OR-1975), a hold on the card takes it, as a hold on its row does. Nothing here is a control of the card's own: what
// is chosen is chosen as the engine says, by the row, the card or the row at the page's foot that takes it.
export class CreationCards {
  // Beside the menu: the cards, or the page of the one considered where a card has been opened, with the row that takes
  // it at its foot (TakeRow: the engine's words; else the menu's own row for it), the way back to the cards, and the
  // pages before and after it, turned to without closing it (OR-1974).
  static Beside({ step, offer, lit, book, look, choose }: { step: CreationStep; offer: Offer; lit: string; book: Book;
    look: (id: string) => void; choose: (id: string) => void }) {
    if (!book.reading) {
      return <CreationCards.View cards={step.cards} lit={lit} turning={book.turning} consider={look} open={book.open}
        choose={choose} press={step.press} />;
    }
    const card = step.cards.find(c => c.id === lit), option = offer.options.find(o => o.id === lit);
    if (!card || !option) { return null; }
    const take = Presses.held(step.press)
      ? <TakeRow.View press={step.press} id={card.id} name={card.name} take={choose} />
      : <ComposedRow.View option={option} chosen={step.chosen === lit} onConsider={() => undefined} onChoose={choose} />;
    const at = step.cards.indexOf(card), n = step.cards.length;
    const leaf = (by: 1 | -1) => step.cards[(at + by + n) % n]!;
    return <CreationCards.Book card={card} section={card.entry?.book ?? step.ask} back={book.back} choose={take}
      before={leaf(-1)} after={leaf(1)} page={book.page} />;
  }
  // The book as a step holds it: shut when the step changes; a card opened turns over first, then its page is up; a
  // page turned to the next (or the last) while open, as a book's is (OR-1974).
  static useBook(at: string | undefined, consider: (id: string) => void): Book {
    const [reading, read] = useState(false), [turning, turn] = useState<string>(), timer = useRef(0);
    useEffect(() => { read(false); turn(undefined); return () => window.clearTimeout(timer.current); }, [at]);
    const open = (id: string) => {
      consider(id);
      if (reading) { return; }
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) { read(true); return; }
      turn(id);
      timer.current = window.setTimeout(() => { turn(undefined); read(true); }, CreationCards.turn);
    };
    return { reading, ...turning ? { turning } : {}, open, back: () => read(false), page: consider };
  }
  // lit: the card considered (the menu's lit row); turning: the card being turned over to its page.
  static View({ cards, lit, turning, consider, open, choose, press }: { cards: CreationCard[]; lit: string;
    turning?: string; consider: (id: string) => void; open: (id: string) => void; choose: (id: string) => void;
    press?: Press }) {
    return <ul className="creation-cards" data-region="cards" aria-label="The cards: each opens its page">
      {cards.map(c => <li key={c.id}><CreationCards.Card card={c} lit={lit === c.id} turning={turning === c.id}
        consider={consider} open={open} choose={choose} press={press} /></li>)}
    </ul>;
  }
  static Card({ card: c, lit, turning, consider, open, choose, press }: { card: CreationCard; lit: boolean;
    turning: boolean; consider: (id: string) => void; open: (id: string) => void; choose: (id: string) => void;
    press?: Press }) {
    // A press opens its page; held (where the engine holds the choice), it is taken.
    const pressed = HeldPress.use(press, { read: () => open(c.id),
      take: () => { if (Presses.held(press)) { choose(c.id); } else { open(c.id); } } });
    return <button type="button" className={`card${turning ? ' turning' : ''}`} data-control="card" data-card={c.id}
      data-considered={lit || undefined} aria-label={`${c.name}: open its page`}
      onMouseEnter={() => consider(c.id)} onFocus={() => consider(c.id)} {...pressed}>
      {c.emblem && <Glyphs.View id={c.emblem} className="card-glyph" />}
      <b>{Typography.curl(c.name)}</b>
      {c.line && <span>{Typography.curl(c.line)}</span>}
    </button>;
  }
  // How long a card takes to turn over before its page is up, in milliseconds (none for one who asks for less motion).
  static readonly turn = 200;
  // How far a finger goes across the page, and no further up or down, to turn it.
  static readonly swipe = 56;
  static readonly keys: Record<string, 1 | -1> = { ArrowRight: 1, ArrowLeft: -1, PageDown: 1, PageUp: -1 };
  // The card's page in the book: the encyclopedia's entry for it as the engine gives it (CreationEntry), set as a page
  // of the Encyclopedia of Imbar on the backstage's parchment (the owner, 27 November: "You have cards, but those flip
  // to pages in the 'book' where you can read the information about the species. Which should be styled like a real
  // encyclopedia page"): its running head and its name; then what it gives in play, first (OR-1973: the owner, 28
  // November, "we seem to have lost all the critical actual-information and replaced it with demographics"); then its
  // people, their words under their heads and the reference's facts of them. At its foot the row that takes it, the
  // pages either side (turned to by them, by the arrows and Page keys, or by a finger drawn across), and the way back to
  // the cards.
  static Book({ card, section, choose, back, before, after, page }: { card: CreationCard; section: string;
    choose: ReactNode; back: () => void; before: CreationCard; after: CreationCard; page: (id: string) => void }) {
    const entry = card.entry, from = useRef<[number, number]>(undefined), [went, go] = useState<1 | -1>(1);
    const turn = (by: 1 | -1) => { go(by); page((by > 0 ? after : before).id); };
    useEffect(() => {
      const key = (e: KeyboardEvent) => {
        const by = CreationCards.keys[e.key];
        if (e.key !== 'Escape' && !by) { return; }
        e.preventDefault(); e.stopImmediatePropagation();
        if (by) { turn(by); } else { back(); }
      };
      window.addEventListener('keydown', key, true);
      return () => window.removeEventListener('keydown', key, true);
    });
    const swiped = (e: PointerEvent) => {
      const f = from.current;
      from.current = undefined;
      if (!f) { return; }
      const dx = e.clientX - f[0], dy = e.clientY - f[1];
      if (Math.abs(dx) >= CreationCards.swipe && Math.abs(dy) < Math.abs(dx) / 2) { turn(dx < 0 ? 1 : -1); }
    };
    return <aside className="creation-book" data-region="book" aria-label={`${card.name}, from the encyclopedia`}>
      <article className="book-page folio-sheet">
        {/* Each people's page read from its head: turned to another, the page is not left scrolled where the last was. */}
        <div className="book-body" key={card.id} data-book={card.id} data-went={went > 0 ? 'on' : 'back'}
          onPointerDown={e => { from.current = [e.clientX, e.clientY]; }} onPointerUp={swiped}
          onPointerCancel={() => { from.current = undefined; }}>
          <header className="book-running"><span>The Encyclopedia of Imbar</span><span>{section}</span></header>
          <h2 className="book-title">{Typography.curl(card.name)}</h2>
          {entry && <CreationCards.Gives entry={entry} />}
          <section className="book-people" aria-label="The people">
            {(entry?.text ?? (card.text ? [{ text: card.text }] : [])).map((p, i) => <p key={i}
              className={i === 0 && !p.heading ? 'book-lede' : 'book-para'}>
              {p.heading && <b className="run-in">{Typography.curl(p.heading)}. </b>}{Typography.curl(p.text)}</p>)}
            {entry && entry.facts.length > 0 && <dl className="book-facts">{entry.facts.map(([k, v]) =>
              <div key={k}><dt>{k}</dt><dd>{Typography.curl(v)}</dd></div>)}</dl>}
          </section>
        </div>
        <footer className="book-foot">{choose}
          {/* The way back to the cards between the two leaves, the pages either side, by their names. */}
          <nav className="book-pages" aria-label="The other pages">
            {([[-1, before], [1, after]] as const).map(([by, leaf]) => <button key={by} type="button"
              className={`book-leaf ${by > 0 ? 'after' : 'before'}`} data-control="book-page" data-leaf={leaf.id}
              aria-label={`${by > 0 ? 'Next' : 'Before'}: ${leaf.name}`} {...PressGuard.once(() => turn(by))}>
              <Glyphs.View id="back" className="leaf-glyph" /><span>{Typography.curl(leaf.name)}</span></button>)}
            <ChoiceRow.Button className="book-out" data={{ action: 'cards' }} label="Back to the cards" glyph="back"
              plain="neutral" own={{ 'data-nav': true, ...PressGuard.once(back) }} />
          </nav></footer>
      </article>
    </aside>;
  }
  // What it gives in play, first on its page (OR-1973): its six qualities as a stat block's row, what it is born with,
  // each by its rule, and the callings open to it and the ways shut, each read from the rules (CreationEntries.people).
  static Gives({ entry }: { entry: NonNullable<CreationCard['entry']> }) {
    return <section className="book-gives" aria-label="In play" data-region="gives">
      <h3>In play</h3>
      {entry.scores ? <table className="book-scores"><tbody>
        <tr>{entry.scores.map(([k]) => <th key={k} scope="col">{k}</th>)}</tr>
        <tr>{entry.scores.map(([k, v]) => <td key={k}>{v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '—'}</td>)}</tr>
      </tbody></table> : entry.play && <p className="book-play">{Typography.curl(entry.play)}</p>}
      {entry.groups?.map(g => <section key={g.heading} className="book-group" aria-label={g.heading}>
        <h4>{g.heading}</h4>
        <ul>{g.rows.map(x => <li key={x.id} data-gift={x.id}><b>{Typography.curl(x.name)}.</b> {Typography.curl(x.line)}
        </li>)}</ul>
      </section>)}
      {(entry.gives?.length ?? 0) > 0 && <dl className="book-facts book-given">{entry.gives!.map(([k, v]) =>
        <div key={k}><dt>{k}</dt><dd>{Typography.curl(v)}</dd></div>)}</dl>}
    </section>;
  }
}
