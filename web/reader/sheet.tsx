import type { Entry, Frame } from '../../src/creation/protocol';
import type { Screen } from '../../src/presentation/screen-types';
import type { ReaderApp } from './reader-app';
import { useRef, useState } from 'react';
import { Words } from '../../src/presentation/words';
import { StorySearch } from './story-search';
import { Scrolled } from './stage/scrolled';
import { Told } from './stage/told';
import { Typography } from '../../src/presentation/typography';
import { CharacterPage } from './character-page';
import { BoardField } from './board-field';
import { Notebook, type Note } from '../../src/frame/notebook';

// What takes the right-hand side's place when asked for: your notes (what is unfinished, what you know, and how sure
// you can be of it), the story so far, the company. It is read; what can be done from it, the way back to what is here
// among them, is the frame's menu beside it (SheetRows, OR-8545); the world stays.
export class Sheet {
  static View({ app }: { app: ReaderApp }) {
    const s = app.state, frame = s.frame!;
    const body = s.view === 'journal' ? <Sheet.Journal app={app} frame={frame} />
      : s.view === 'story' ? <Sheet.Story entries={Sheet.whole(s.story, frame.entries)} /> : <CharacterPage.View app={app} />;
    return (
      <section className={`sheet view-${s.view}`} data-region="details" aria-label={s.view}>
        {body}
      </section>
    );
  }
  // Your notes as your own encyclopedia (Notebook, OR-5141: the owner's play, 1 December, "Notes is incomprehensible.
  // The first action is 'Follow this' but — follow what?"): the engine's pages of what the company has learned, held
  // up as the encyclopedia holds up its four (the folio's book cards: its running head, its heading and line, a card
  // each), a group to a kind (what it means to do, people, places, what it has heard and seen, what it has seen
  // through); a card opened is that note's page, a page deep (what is known of it and how, its parts). The cards are
  // the frame's menu's, as the rows are (Sheet.Cards, SheetRows: OR-8545); which page is open is the client's alone.
  static Journal({ app, frame }: { app: ReaderApp; frame: Frame }) {
    const notes = frame.question?.books?.notes, note = Sheet.noted(app, frame);
    if (note) { return <Sheet.Note note={note} />; }
    return (
      <article className="journal notes-book" data-region="knowledge">
        <p className="book-running">Your encyclopedia</p>
        <h1 className="book-heading">{notes?.ask ?? Notebook.ask}</h1>
        {notes && <p className="book-line">{notes.line}</p>}
      </article>
    );
  }
  // The note whose page is open, if one is.
  static noted(app: ReaderApp, frame: Frame): Note | undefined {
    const open = app.menu.page?.of;
    return open ? Notebook.all(frame.question?.books?.notes).find(n => n.id === open) : undefined;
  }
  // The notes' cards, a group to a kind, as the encyclopedia's four are the menu of its first page (BookPage).
  static Cards({ app, frame }: { app: ReaderApp; frame: Frame }) {
    const fresh = new Set((app.state.reading ?? []).map(i => i.text)), at = useRef<HTMLDivElement>(null);
    Scrolled.useCue(at, app.menu.choices.length);
    return <div ref={at} className="note-cards notes-book" data-list>{frame.question?.books?.notes.groups.map(g =>
      <section key={g.kind} className="notes-group" data-kind={g.kind} aria-label={g.title}>
        <h2 className="book-running">{g.title}</h2>
        <nav className="book-cards">{g.notes.map(n => <Sheet.Card key={n.id} note={n} app={app}
          fresh={n.facts.some(f => fresh.has(f.text))} />)}</nav>
      </section>)}</div>;
  }
  // A note's card: the word it stands under, its heading, its line, and whether it is new since the notes were last
  // read (a word, never a count or a colour); pressed, its page: the row of the notes' list it is (SheetMenu.notes),
  // drawn as a card, and lit as a row is by the keys.
  static Card({ note: n, app, fresh }: { note: Note; app: ReaderApp; fresh: boolean }) {
    const at = app.menu.choices.findIndex(c => c.id === `note:${n.id}`), row = app.menu.choices[at];
    const lit = !!app.state.keyed && at === app.state.cursor;
    return <button type="button" className={`book-card note-card${n.followed ? ' followed' : ''}${lit ? ' sel' : ''}`}
      data-nav data-action="note" data-note={n.id} data-choice={row?.id} data-act={row?.id} aria-current={lit || undefined}
      onClick={() => { if (row) { app.choose(row); } }}>
      <span className="book-card-n">{Typography.curl(n.kicker)}{fresh ? ' · new' : ''}</span>
      <h2>{Typography.curl(n.title)}</h2>
      {n.say && <p>{Typography.curl(n.say)}</p>}
    </button>;
  }
  // A note's page: its heading, the word it stands under, what is known of it (each with how) and its parts. What can
  // be done of it (followed by name, seen on the map) and its way back are the frame's menu's (SheetMenu.notes).
  static Note({ note: n }: { note: Note }) {
    return (
      <article className="journal notes-book note-page" data-region="note" data-note={n.id}>
        <p className="book-running">{Typography.curl(`Your encyclopedia · ${Notebook.titles[n.kind]}`)}</p>
        <h1 className="book-heading">{Typography.curl(n.title)}</h1>
        <p className="book-line">{Typography.curl(n.kicker)}</p>
        <div className="book-sheet note-facts">
          {n.facts.map(f => <p key={f.text}>{Typography.curl(f.text)}
            {f.how && <span className="how">{Typography.curl(f.how)}</span>}</p>)}
          {n.parts && <ul className="note-parts">{n.parts.map(p => <li key={p.text} data-done={p.done || undefined}>
            {Typography.curl(Sheet.part(p))}</li>)}</ul>}
        </div>
      </article>
    );
  }
  // A part of the aim, said done in words, never by colour alone (OR-468).
  static part(p: { text: string; done: boolean }): string {
    const said = p.text.charAt(0).toUpperCase() + p.text.slice(1);
    return p.done ? `${said}: done.` : `${said}.`;
  }
  // A place as the map knows it (its mark, its town, or the hex it lies in: see BoardField.whither).
  static charted(screen: Screen, id: string): string {
    return screen.region?.land ? BoardField.whither(screen.region, id) ?? id : id;
  }
  // The story as asked for, and whatever has happened since it came.
  static whole(story: Entry[] | undefined, recent: Entry[]): Entry[] {
    const last = story?.at(-1)?.id ?? -1;
    return story ? [...story, ...recent.filter(e => e.id > last)] : recent;
  }
  // Everything so far, place by place; what was said before is not set down again (the owner, 3 November: the same
  // answer to the same question twice was two entries), only that it was. The engine's log (the owner, 29 November:
  // "a separate 'engine log' where you can see game history for full details", reviewable from the Notes): what was
  // told, and under it what was got and spent, the experience and the levels, which the flow no longer tells.
  static Story({ entries: all }: { entries: Entry[] }) {
    const [query, ask] = useState(''), entries = StorySearch.filter(all, query);
    let place = '';
    const told = new Set<string>();
    return (
      <article className="story" aria-label="The log" data-region="log">
        <h2>The log</h2>
        {/* Searched by the words, as the page's own find; a presentation operation, nothing in the game changes. */}
        <p className="story-search"><input type="search" value={query} placeholder="Search the story" aria-label="Search the story"
          data-action="story-search" onChange={e => ask(e.target.value)} />
          {query && <span className="how">{entries.length === 1 ? '1 entry' : `${entries.length} entries`}</span>}</p>
        {entries.length ? entries.map(e => {
          const chapter = e.place !== place ? <h3 key={`h${e.id}`}>{Words.upper(e.placeName)}</h3> : null;
          place = e.place;
          // A line of a few words (time passes, a door opens) is said again as often as it happens.
          const fresh = e.lines.filter(l => l.length < 60 || !told.has(l)), again = e.lines.length > 0 && !fresh.length;
          e.lines.forEach(l => told.add(l));
          return <div key={e.id}>{chapter}
            {e.said && !Words.restates(Words.echo(Words.lastSaid(e.said)), e.lines[0])
              && <p className="you">{Words.echo(Words.lastSaid(e.said))}</p>}
            {again ? <p className="again">The same as before.</p> : fresh.map((l, i) => <p key={i}><Told.Said text={l} /></p>)}
            {e.notes.map((n, i) => <p key={`n${i}`} className="logged">{Typography.curl(n)}</p>)}</div>;
        }) : <p className="none">{query ? 'Nothing in the story says that.' : 'Nothing has happened yet.'}</p>}
      </article>
    );
  }
  // When the company next eats, or that it is hungry: the ration clock had to be found out by resting and waiting
  // (the cold review's "rest and food are interesting but opaque", REV-14).
  static fed(screen: Screen): string | undefined {
    const e = screen.expedition;
    if (e.hungry) { return 'Hungry: a ration is eaten as soon as there is one.'; }
    return e.nextMeal ? `Fed until ${e.nextMeal}, when a ration is eaten, or at a rest that comes before.` : undefined;
  }
}
