import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode, type RefObject } from 'react';
import type { CallingPart, CreationCard, CreationStep } from '../../../src/creation/creation-flow';
import { Typography } from '../../../src/presentation/typography';
import { Presses, type Press } from '../../../src/presentation/press';
import { PressGuard } from '../press-guard';
import { HeldPress } from '../held-press';
import { ChoiceRow } from '../stage/choice-row';
import { Glyphs } from './glyphs';
import { ComposedRow } from './composed-row';
import { TakeRow } from './take-row';
import type { Offer } from './composed-options';
import { Figures } from './figures';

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
    return <CreationCards.Opened step={step} offer={offer} lit={lit} book={book} choose={choose} />;
  }
  // The page of the one considered, opened: a people's from its card, a calling's from its figure (OR-2513), with the
  // row that takes it at its foot and the pages either side.
  static Opened({ step, offer, lit, book, choose }: { step: CreationStep; offer: Offer; lit: string; book: Book;
    choose: (id: string) => void }) {
    const card = step.cards.find(c => c.id === lit), option = offer.options.find(o => o.id === lit);
    if (!card || !option) { return null; }
    const take = Presses.held(step.press)
      ? <TakeRow.View press={step.press} id={card.id} name={card.name} take={choose} />
      : <ComposedRow.View option={option} chosen={step.chosen === lit} onConsider={() => undefined} onChoose={choose} />;
    const at = step.cards.indexOf(card), n = step.cards.length;
    const leaf = (by: 1 | -1) => step.cards[(at + by + n) % n]!;
    const section = card.entry?.book ?? step.ask;
    return <CreationCards.Book card={card} section={section} back={book.back} choose={take}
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
  // out: the words of the way back (to the cards, or to the callings' figures).
  static Book({ card, section, choose, back, before, after, page, out = 'Back to the cards' }: { card: CreationCard;
    section: string; choose: ReactNode; back: () => void; before: CreationCard; after: CreationCard;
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
          <header className="book-running"><span>The Encyclopedia of Imbar</span><span>{section}</span></header>
          <h2 className="book-title">{card.figure && <Figures.View figure={card.figure} size="icon"
            className="book-figure" apart="book" />}{Typography.curl(card.name)}</h2>
          <CreationCards.Plate entry={entry} />
          {entry?.statbox ? <CreationCards.Statbox entry={entry} /> : entry && <CreationCards.Gives entry={entry} />}
          <CreationCards.Acts entry={entry} />
          <CreationCards.Words entry={entry} text={card.text} />
          <CreationCards.Ways entry={entry} />
        </div>
        <footer className="book-foot">{choose}
          {/* The way back to the cards between the two leaves, the pages either side, by their names. */}
          <nav className="book-pages" aria-label="The other pages">
            {([[-1, before], [1, after]] as const).map(([by, leaf]) => <button key={by} type="button"
              className={`book-leaf ${by > 0 ? 'after' : 'before'}`} data-control="book-page" data-leaf={leaf.id}
              aria-label={`${by > 0 ? 'Next' : 'Before'}: ${leaf.name}`} {...PressGuard.once(() => turn(by))}>
              <Glyphs.View id="back" className="leaf-glyph" /><span>{Typography.curl(leaf.name)}</span></button>)}
            <ChoiceRow.Button className="book-out" data={{ action: 'cards' }} label={out} glyph="back"
              plain="neutral" own={{ 'data-nav': true, ...PressGuard.once(back) }} />
          </nav></footer>
      </article>
    </aside>;
  }
  // A page's words: its lede and its paragraphs under their heads, and the reference's facts of a people beside them.
  // The same on creation's book and on the encyclopedia's own pages in the frame (BookPage, OR-2514).
  static Words({ entry, text }: { entry?: CreationCard['entry']; text?: string }) {
    return <section className="book-people" aria-label={entry?.statbox ? 'The calling' : 'The people'}>
      {(entry?.text ?? (text ? [{ text }] : [])).map((p, i) => <p key={i}
        className={i === 0 && !p.heading ? 'book-lede' : 'book-para'}>
        {p.heading && <b className="run-in">{Typography.curl(p.heading)}. </b>}{Typography.curl(p.text)}</p>)}
      {entry && !entry.statbox && entry.facts.length > 0 && <dl className="book-facts">{entry.facts.map(([k, v]) =>
        <div key={k}><dt>{k}</dt><dd>{Typography.curl(v)}</dd></div>)}</dl>}
    </section>;
  }
  // The six qualities and what it adds to each, as one line (the owner, 29 November: "30% of the screen goes to show
  // six stats"): each by its short name and what it adds, those it adds nothing to said so.
  static Six({ scores }: { scores: [string, number][] }) {
    return <p className="book-six" data-region="six">{scores.map(([k, v]) => <span key={k} className="six-one">
      <span className="six-name">{k}</span> {v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '—'}</span>)}</p>;
  }
  // A calling's page on its step (the owner, 29 November: "Class selection should be simple — no eyebrow text changing,
  // the subtitle is fine though … much more detail from the encyclopedia about the class. Let's make this page wonderful
  // if we can"), the encyclopedia's own (CallingPage, through the engine's entry: one source), as an open book across
  // the page on the folio's paper: its running head, the one word over it the same for every calling, and its name; then
  // each leaf's parts as the engine sets them (CreationEntry.leaves), its nine figures standing beside what follows them
  // on their leaf; and at the right leaf's foot the row that takes it. Its type is let down a little where a leaf would
  // run past its foot (useFit), so that the whole stands above the fold; on a phone one leaf that scrolls, its figures
  // first.
  static Calling({ card, take }: { card: CreationCard; take?: ReactNode }) {
    const e = card.entry!, [left = [], right = []] = e.leaves ?? [], spread = useRef<HTMLElement>(null);
    const at = left.indexOf('plate'), before = at < 0 ? left : left.slice(0, at), beside = at < 0 ? [] : left.slice(at + 1);
    CreationCards.useFit(spread, card.id);
    const part = (p: CallingPart) => <CreationCards.Part key={p} part={p} entry={e} />;
    return <aside className="calling-spread" data-region="entry" data-entry={card.id} aria-live="polite" ref={spread}>
      <article className="spread-paper folio-sheet">
        <section className="spread-leaf leaf-left" data-leaf="left" aria-label={card.name}>
          <header className="book-running"><span>The Encyclopedia of Imbar</span>
            <span data-region="kicker">{e.kicker}</span></header>
          <h2 className="calling-name">{Typography.curl(card.name)}</h2>
          {before.map(part)}
          {at >= 0 && <div className="leaf-body"><CreationCards.Plate entry={e} />
            <div className="leaf-beside">{beside.map(part)}</div></div>}
        </section>
        <section className="spread-leaf leaf-right" data-leaf="right" aria-label={`${card.name}, in play`}>
          {right.map(part)}
          {take && <div className="entry-take">{take}</div>}
        </section>
      </article>
    </aside>;
  }
  // Each leaf's type let down by steps, to no less than four fifths of it, while it runs past its foot (a warrior's
  // eleven arts at a laptop's 650); whole again as each page comes or the window changes. Only where the spread stands
  // in its room: on a phone its one leaf scrolls.
  static useFit(spread: RefObject<HTMLElement | null>, at: string) {
    useLayoutEffect(() => {
      const el = spread.current;
      if (!el) { return; }
      const fit = () => {
        for (const leaf of el.querySelectorAll<HTMLElement>('.spread-leaf')) {
          leaf.style.fontSize = '';
          if (getComputedStyle(el).position !== 'absolute') { continue; }
          for (let k = 1; leaf.scrollHeight > leaf.clientHeight + 1 && k > CreationCards.least; ) {
            k -= 0.02; leaf.style.fontSize = `${k.toFixed(3)}em`;
          }
        }
      };
      fit();
      void document.fonts?.ready.then(fit);
      window.addEventListener('resize', fit);
      return () => window.removeEventListener('resize', fit);
    }, [spread, at]);
  }
  static readonly least = 0.8;
  // One part of a calling's page, by what it is (CallingPart).
  static Part({ part, entry: e }: { part: CallingPart; entry: NonNullable<CreationCard['entry']> }) {
    switch (part) {
      case 'plate': return <CreationCards.Plate entry={e} />;
      case 'six': return e.scores ? <CreationCards.Six scores={e.scores} /> : null;
      case 'brief': return (e.brief?.length ?? 0) > 0 && <dl className="calling-brief" data-region="brief">{e.brief!.map(([k, v]) =>
        <div key={k}><dt>{k}</dt><dd>{Typography.curl(v)}</dd></div>)}</dl>;
      case 'plays': return e.plays && <p className="calling-plays" data-region="plays">{Typography.curl(e.plays)}</p>;
      case 'acts': return <CreationCards.Acts entry={e} />;
      case 'glance': return <CreationCards.Glance entry={e} />;
      case 'becomes': return e.becomes && <section className="calling-becomes" data-region="becomes" aria-label="Who becomes one">
        <h3>Who becomes one</h3><p>{Typography.curl(e.becomes)}</p></section>;
    }
  }
  // A calling's plate: its nine figures from the owner's sheets, three by three, the page's picture.
  static Plate({ entry }: { entry?: CreationCard['entry'] }) {
    return (entry?.plate?.length ?? 0) > 0 && <div className="calling-plate" data-region="plate" aria-hidden="true">
      {entry!.plate!.map(src => <img key={src} src={src} alt="" loading="lazy" decoding="async" />)}</div>;
  }
  // A calling's own acts, each by its name in italic (the manual's dress: an act's name is always italic), what it does
  // and the level it comes at.
  static Acts({ entry }: { entry?: CreationCard['entry'] }) {
    return (entry?.acts?.length ?? 0) > 0 && <section className="calling-acts" data-region="acts" aria-label="Its arts">
      <h3>Its arts</h3>
      <ul>{entry!.acts!.map(a => <li key={a.id} data-act={a.id}><i className="act-name">{Typography.curl(a.name)}</i>
        {a.level > 1 && <span className="act-level"> at {a.level}</span>}{a.line && <span>: {Typography.curl(a.line)}</span>}
      </li>)}</ul></section>;
  }
  // Its levels to the tenth at a glance (CallingGlance): what it casts with, a line for each spell level (or its power
  // points) and a number under each level; then the levels that bring something in kind, by their numbers.
  static Glance({ entry }: { entry?: CreationCard['entry'] }) {
    const g = entry?.glance;
    if (!g || (!g.gains.length && !g.table.length)) { return null; }
    const levels = Array.from({ length: g.top }, (_, i) => i + 1);
    return <section className="calling-glance" data-region="glance" aria-label="As it goes on">
      <h3>As it goes on</h3>
      {g.table.length > 0 && <table className="glance-table"><thead><tr><th scope="col">Level</th>
        {levels.map(n => <th key={n} scope="col">{n}</th>)}</tr></thead>
        <tbody>{g.table.map(r => <tr key={r.head}><th scope="row">{r.head}</th>
          {r.cells.map((c, i) => <td key={i}>{c ?? '·'}</td>)}</tr>)}</tbody></table>}
      {g.gains.length > 0 && <ol>{g.gains.map(([n, said]) => <li key={n} data-level={n}><b>{n}</b> {Typography.curl(said)}</li>)}</ol>}
    </section>;
  }
  // A calling's ways, the small traits chosen at the making, each by its name and what it does (OR-2513).
  static Ways({ entry }: { entry?: CreationCard['entry'] }) {
    return (entry?.ways?.length ?? 0) > 0 && <section className="book-ways" aria-label="Its ways" data-region="ways">
      <h3>Its ways</h3>
      <ul>{entry!.ways!.map(w => <li key={w.id} data-way={w.id}><b>{Typography.curl(w.name)}.</b> {Typography.curl(w.line)}
      </li>)}</ul></section>;
  }
  // A calling's statbox, first on its page as the SRD sets a class's (the owner, 29 November: "it should resemble an
  // SRD statbox and definition"; OR-2513): its six as a stat block's row, its lines (hit die, the quality it leans on,
  // saves, armour and weapons, gear and coin, what it casts with, skills), then its levels from the first, each by its
  // experience, what it casts with and what it brings in kind. Read from the engine's catalog (CallingPage).
  static Statbox({ entry }: { entry: NonNullable<CreationCard['entry']> }) {
    const levels = entry.levels ?? [], casts = levels.some(l => l.casts);
    return <section className="book-gives book-statbox" aria-label="Statbox" data-region="statbox">
      <h3>In play</h3>
      {entry.scores && <CreationCards.Six scores={entry.scores} />}
      <dl className="book-facts book-lines">{entry.statbox!.map(([k, v]) =>
        <div key={k}><dt>{k}</dt><dd>{Typography.curl(v)}</dd></div>)}</dl>
      <table className="book-levels" data-region="levels"><thead><tr><th scope="col">Level</th>
        {casts && <th scope="col">{levels.some(l => /power/.test(l.casts ?? '')) ? 'Powers' : 'Slots'}</th>}
        <th scope="col">Brings</th></tr></thead>
      <tbody>{levels.map(l => <tr key={l.level} data-level={l.level}><td>{l.level}</td>
        {casts && <td>{l.casts}</td>}<td>{Typography.curl(l.gains.join('; ') || '—')}</td></tr>)}</tbody></table>
    </section>;
  }
  // What it gives in play, first on its page (OR-1973): its six qualities as a stat block's row, what it is born with,
  // each by its rule, and the callings open to it and the ways shut, each read from the rules (CreationEntries.people).
  static Gives({ entry }: { entry: NonNullable<CreationCard['entry']> }) {
    return <section className="book-gives" aria-label="In play" data-region="gives">
      <h3>In play</h3>
      {entry.scores ? <CreationCards.Six scores={entry.scores} /> : entry.play && <p className="book-play">{Typography.curl(entry.play)}</p>}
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
