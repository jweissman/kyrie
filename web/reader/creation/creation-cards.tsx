import { Pressable } from '../pressable';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { CreationCard, CreationStep } from '../../../src/creation/creation-flow';
import { Typography } from '../../../src/presentation/typography';
import { Presses, type Press } from '../../../src/presentation/press';
import { PressGuard } from '../press-guard';
import { HeldPress } from '../held-press';
import { PressTwice } from '../press-twice';
import { Glyphs } from './glyphs';
import type { Offer } from './composed-options';
import { Figures } from './figures';
import { Identity } from '../../../src/presentation/identity';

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
  // it opened, the way back to the cards, and the
  // pages before and after it, turned to without closing it (OR-1974).
  static Beside({ step, offer, lit, book, look, choose }: { step: CreationStep; offer: Offer; lit: string; book: Book;
    look: (id: string) => void; choose: (id: string) => void }) {
    if (!book.reading) {
      return <CreationCards.View cards={step.cards} lit={lit} turning={book.turning} consider={look} open={book.open}
        choose={choose} press={step.press} />;
    }
    return <CreationCards.Opened step={step} offer={offer} lit={lit} book={book} />;
  }
  // The page of the one considered, opened: a people's from its card, a calling's from its figure (OR-2513), and the
  // pages either side. It takes nothing: the four beside it take it, by a hold or a second press (OR-8367).
  static Opened({ step, offer, lit, book }: { step: CreationStep; offer: Offer; lit: string; book: Book }) {
    const card = step.cards.find(c => c.id === lit), option = offer.options.find(o => o.id === lit);
    if (!card || !option) { return null; }
    const at = step.cards.indexOf(card), n = step.cards.length;
    const leaf = (by: 1 | -1) => step.cards[(at + by + n) % n]!;
    const section = card.entry?.book ?? step.ask;
    return <CreationCards.Book card={card} section={section} back={book.back}
      before={leaf(-1)} after={leaf(1)} page={book.page}
      out={step.present === 'figures' ? `All the ${section.toLowerCase()}` : 'Back to the cards'} />;
  }
  // The book as a step holds it: shut when the step changes; a card opened turns over first, then its page is up; a
  // page turned to the next (or the last) while open, as a book's is (OR-1974).
  // turns: whether a card turns over before its page is up (a figure has no back to turn: its page opens at once).
  static useBook(at: string | undefined, consider: (id: string) => void, turns = true): Book {
    const [reading, read] = useState(false), [turning, turn] = useState<string>(), timer = useRef(0);
    useEffect(() => { read(false); turn(undefined); return () => window.clearTimeout(timer.current); }, [at]);
    const open = (id: string) => {
      consider(id);
      if (reading) { return; }
      if (!turns || matchMedia('(prefers-reduced-motion: reduce)').matches) { read(true); return; }
      turn(id);
      timer.current = window.setTimeout(() => { turn(undefined); read(true); }, CreationCards.turn);
    };
    // A page turned to is read as one opened is: its row's next press takes it (OR-11208).
    const page = (id: string) => { PressTwice.read(id); consider(id); };
    return { reading, ...turning ? { turning } : {}, open, back: () => read(false), page };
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
    const pressed = HeldPress.use(press, { choice: c.id, read: () => open(c.id),
      take: () => { if (Presses.held(press)) { choose(c.id); } else { open(c.id); } } });
    return <Pressable.Own className={`card${turning ? ' turning' : ''}`} data-control="card" data-card={c.id}
      data-considered={lit || undefined} aria-label={`${c.name}: open its page`}
      onMouseEnter={() => consider(c.id)} onFocus={() => consider(c.id)} {...pressed}>
      {c.emblem && <Glyphs.View id={c.emblem} className="card-glyph" />}
      <b>{Typography.curl(c.name)}</b>
      {c.line && <span>{Typography.curl(c.line)}</span>}
    </Pressable.Own>;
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
  // out: the words of the way back (to the cards, or to the callings' figures).
  static Book({ card, section, back, before, after, page, out = 'Back to the cards' }: { card: CreationCard;
    section: string; back: () => void; before: CreationCard; after: CreationCard;
    page: (id: string) => void; out?: string }) {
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
          <header className="book-running"><span>{Identity.books}</span><span>{section}</span></header>
          <h2 className="book-title">{card.figure && <Figures.View figure={card.figure} size="icon"
            className="book-figure" apart="book" />}{Typography.curl(card.name)}</h2>
          {entry?.statbox ? <CreationCards.Statbox entry={entry} /> : entry && <CreationCards.Gives entry={entry} />}
          <CreationCards.Words entry={entry} text={card.text} />
          <CreationCards.Ways entry={entry} />
        </div>
        <footer className="book-foot">
          {/* The way back to the cards between the two leaves, the pages either side, by their names. */}
          <nav className="book-pages" aria-label="The other pages">
            {/* The pages either side, and between them the way back to the cards as a leaf of the book is drawn,
                never a row of the four (OR-8367): one kind of control, the book's leaf. */}
            {CreationCards.leaves({ before, after, out, turn, back }).map(l => <Pressable.Own key={l.key}
              className={`book-leaf ${l.key}`} data-control="book-page" {...l.leaf ? { 'data-leaf': l.leaf } : { 'data-nav': true }}
              aria-label={l.said} {...PressGuard.once(l.press)}>
              <Glyphs.View id="back" className="leaf-glyph" /><span>{Typography.curl(l.name)}</span></Pressable.Own>)}
          </nav></footer>
      </article>
    </aside>;
  }
  // The book's foot, in its order: the page before, the way back to the cards, the page after.
  static leaves({ before, after, out, turn, back }: { before: CreationCard; after: CreationCard; out: string;
    turn: (by: 1 | -1) => void; back: () => void }): { key: string; leaf?: string; name: string; said: string;
    press: () => void }[] {
    return [{ key: 'before', leaf: before.id, name: before.name, said: `Before: ${before.name}`, press: () => turn(-1) },
      { key: 'book-out', name: out, said: out, press: back },
      { key: 'after', leaf: after.id, name: after.name, said: `Next: ${after.name}`, press: () => turn(1) }];
  }
  // A page's words: its lede and its paragraphs under their heads, and the reference's facts of a people beside them.
  // The same on creation's book and on the encyclopedia's own pages in the frame (BookPage, OR-2514).
  // one: its first paragraph alone, without a head (creation's calling note, OR-8371: read at a glance, never
  // scrolled; the encyclopedia's own page keeps them all, under their heads).
  static Words({ entry, text, one }: { entry?: CreationCard['entry']; text?: string; one?: boolean }) {
    if (one) {
      const said = (entry?.text ?? (text ? [{ text }] : []))[0]?.text;
      return said && <section className="book-people" aria-label="The calling">
        <p className="book-lede">{CreationCards.lede(said)}</p></section>;
    }
    return <section className="book-people" aria-label={entry?.statbox ? 'The calling' : 'The people'}>
      {(entry?.text ?? (text ? [{ text }] : [])).map((p, i) => <p key={i}
        className={i === 0 && !p.heading ? 'book-lede' : 'book-para'}>
        {p.heading && <b className="run-in">{Typography.curl(p.heading)}. </b>}
        {i === 0 && !p.heading ? CreationCards.lede(p.text) : Typography.curl(p.text)}</p>)}
      {entry && !entry.statbox && entry.facts.length > 0 && <dl className="book-facts">{entry.facts.map(([k, v]) =>
        <div key={k}><dt>{k}</dt><dd>{Typography.curl(v)}</dd></div>)}</dl>}
    </section>;
  }
  // A lede's words, its initial floated (creation.css: .book-lede::first-letter): a first word of one letter is held to
  // the next by a space that does not break, since the space after a floated initial begins the line and is dropped
  // from the text as read ("Awarrior fights for a living", careful-reader-v3-4, OR-10162).
  static lede(text: string): string { return Typography.curl(text).replace(/^(\p{L}) /u, '$1\u00a0'); }
  // A calling's ways, the small traits chosen at the making, each by its name and what it does (OR-2513).
  static Ways({ entry }: { entry?: CreationCard['entry'] }) {
    return (entry?.ways?.length ?? 0) > 0 && <section className="book-ways" aria-label="Its ways" data-region="ways">
      <h3>Its ways</h3>
      <ul>{entry!.ways!.map(w => <li key={w.id} data-way={w.id}><b>{Typography.curl(w.name)}.</b> {Typography.curl(w.line)}
      </li>)}</ul></section>;
  }
  // A calling's statbox, first on its page as the SRD sets a class's (the owner, 29 November: "it should resemble an
  // SRD statbox and definition"; OR-2513): its six as a stat block's row, its lines (hit die, the quality it leans on,
  // saves, armour and weapons, gear and coin, what it casts with, skills), then its levels from the first to the
  // twentieth (OR-9720), each by its experience, what it casts with, what it brings in kind and what is taken at it.
  // Read from the engine's catalog (CallingPage).
  // brief: its six alone, without its lines or its levels (creation's calling note, OR-8371: read at a glance, never
  // scrolled); the encyclopedia's own page has them all.
  static Statbox({ entry, brief }: { entry: NonNullable<CreationCard['entry']>; brief?: boolean }) {
    const levels = entry.levels ?? [], casts = levels.some(l => l.casts), takes = levels.some(l => l.takes?.length);
    return <section className="book-gives book-statbox" aria-label="Statbox" data-region="statbox">
      <h3>In play</h3>
      {entry.scores && <table className="book-scores"><tbody>
        <tr>{entry.scores.map(([k]) => <th key={k} scope="col">{k}</th>)}</tr>
        <tr>{entry.scores.map(([k, v]) => <td key={k}>{v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '—'}</td>)}</tr>
      </tbody></table>}
      {!brief && <dl className="book-facts book-lines">{entry.statbox!.map(([k, v]) =>
        <div key={k}><dt>{k}</dt><dd>{Typography.curl(v)}</dd></div>)}</dl>}
      {!brief && <table className="book-levels" data-region="levels"><thead><tr><th scope="col">Level</th>
        <th scope="col">Experience</th>
        {casts && <th scope="col">{levels.some(l => /power/.test(l.casts ?? '')) ? 'Powers' : 'Slots'}</th>}
        <th scope="col">Brings</th>{takes && <th scope="col">Takes</th>}</tr></thead>
      <tbody>{levels.map(l => <tr key={l.level} data-level={l.level}><td>{l.level}</td><td>{l.experience}</td>
        {casts && <td>{l.casts}</td>}<td>{Typography.curl(l.gains.join('; ') || '—')}</td>
        {takes && <td>{Typography.curl(l.takes?.join('; ') || '—')}</td>}</tr>)}</tbody></table>}
    </section>;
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
