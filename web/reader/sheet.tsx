import type { Entry, Frame } from '../../src/creation/protocol';
import type { Screen } from '../../src/presentation/screen-types';
import type { ReaderApp } from './reader-app';
import { useEffect, useState } from 'react';
import { ChoiceRow } from './stage/choice-row';
import { Words } from '../../src/presentation/words';
import { StorySearch } from './story-search';
import { Told } from './stage/told';
import { Typography } from '../../src/presentation/typography';
import { CharacterPage } from './character-page';
import { BoardField } from './board-field';
import { PackGrid } from './pack-grid';
import { PageFrame } from './page-frame';
import { Notebook, type Note, type NoteRow } from '../../src/frame/notebook';

// What takes the right-hand side's place when asked for: your notes (what is unfinished, what you know, and how sure
// you can be of it), the story so far, what you carry, the company. The book's head goes back to what is here (a back
// of its own under the head made two: play 7); the world stays.
export class Sheet {
  static View({ app }: { app: ReaderApp }) {
    const s = app.state, frame = s.frame!, screen = frame.screen;
    const body = s.view === 'journal' ? <Sheet.Journal app={app} frame={frame} /> : s.view === 'story' ? Sheet.story(Sheet.whole(s.story, frame.entries))
      : s.view === 'company' ? <CharacterPage.View app={app} /> : Sheet.pack(app, screen);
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
  // through); a card opened is that note's page, a page deep (what is known of it and how, its parts), its rows the
  // engine's, each naming what it acts on, and its way back. Which card is open is the page's gesture (a presentation
  // choice, as a cell chosen on the map is); Escape goes back to the cards.
  static Journal({ app, frame }: { app: ReaderApp; frame: Frame }) {
    const notes = frame.question?.books?.notes, [open, opened] = useState<string>();
    const note = Notebook.all(notes).find(n => n.id === open);
    useEffect(() => {
      if (!note) { return undefined; }
      const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); opened(undefined); } };
      window.addEventListener('keydown', key, true);
      return () => window.removeEventListener('keydown', key, true);
    });
    if (note) { return <Sheet.Note app={app} note={note} back={() => opened(undefined)} />; }
    const fresh = new Set((app.state.reading ?? []).map(i => i.text));
    return (
      <article className="journal notes-book" data-region="knowledge">
        <p className="book-running">Your encyclopedia</p>
        <h1 className="book-heading">{notes?.ask ?? Notebook.ask}</h1>
        {notes && <p className="book-line">{notes.line}</p>}
        {/* The cards are the page's menu, as the encyclopedia's four are (BookPage), the book's own rows under them. */}
        <div {...PageFrame.slot('menu')} className="notes-menu">
          {notes?.groups.map(g => <section key={g.kind} className="notes-group" data-kind={g.kind}
            aria-label={g.title}>
            <h2 className="book-running">{g.title}</h2>
            <nav className="book-cards">{g.notes.map(n => <Sheet.Card key={n.id} note={n} open={opened}
              fresh={n.facts.some(f => fresh.has(f.text))} />)}</nav>
          </section>)}
          <ol className="led keep" aria-label="What can be done">
            <Sheet.Kept app={app} />
          </ol>
        </div>
      </article>
    );
  }
  // A note's card: the word it stands under, its heading, its line, and whether it is new since the notes were last
  // read (a word, never a count or a colour); pressed, its page.
  static Card({ note: n, open, fresh }: { note: Note; open: (id: string) => void; fresh: boolean }) {
    return <button type="button" className={`book-card note-card${n.followed ? ' followed' : ''}`} data-nav
      data-action="note" data-note={n.id} onClick={() => open(n.id)}>
      <span className="book-card-n">{Typography.curl(n.kicker)}{fresh ? ' · new' : ''}</span>
      <h2>{Typography.curl(n.title)}</h2>
      {n.say && <p>{Typography.curl(n.say)}</p>}
    </button>;
  }
  // A note's page: its heading, the word it stands under, what is known of it (each with how), its parts, and its
  // rows, the engine's: follow it by name, see its place on the map, and back to the notes.
  static Note({ app, note: n, back }: { app: ReaderApp; note: Note; back: () => void }) {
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
        <ol {...PageFrame.slot('menu')} className="led keep" aria-label={`What can be done: ${n.title}`}>
          {n.rows.map(r => <li key={r.id}><Sheet.NoteRow app={app} row={r} back={back} /></li>)}
        </ol>
      </article>
    );
  }
  // A row of a note's page as the engine gives it: an act taken as any is, the map opened on a place, or back.
  // Following is a choice made, not an opportunity: the chosen mark, no Atlas gold (the trust contracts).
  static NoteRow({ app, row, back }: { app: ReaderApp; row: NoteRow; back: () => void }) {
    const act = row.act, screen = app.state.frame?.screen;
    const go = act.kind === 'back' ? back : act.kind === 'follow'
      ? () => { void Sheet.take(app, act.command); }
      : () => { if (screen) { app.chart(Sheet.charted(screen, act.place)); } };
    return <ChoiceRow.Button className={act.kind === 'follow' ? 'follow' : act.kind === 'chart' ? 'on-map' : 'note-back'}
      data={{ action: act.kind === 'back' ? 'note-back' : act.kind, ...act.kind === 'chart' ? { id: act.place } : {} }}
      {...act.kind === 'follow' && act.command ? { act: act.command } : {}} shut={!!row.shut}
      plain={row.chosen ? 'chosen' : 'neutral'} label={Typography.curl(row.label)}
      {...row.aside ? { aside: row.aside } : {}} onClick={go} />;
  }
  // The book's own rows, on its notes or, with no journal, on the company's one page (CompanyGoals): a save file, and
  // the game paused (OR-300): Options, its settings and Return to title, where this game stays kept for Continue and a
  // new game begins over it.
  static Kept({ app }: { app: ReaderApp }) {
    return <>
      <li><ChoiceRow.Button data={{ action: 'export' }} onClick={app.download} plain="neutral"
        label="Download a save file" /></li>
      <li><ChoiceRow.Button data={{ action: 'options' }} onClick={Sheet.options.bind(null, app)} plain="neutral"
        label="Options" /></li>
    </>;
  }
  // Options over the game, paused: the sheet put away beneath it, and back to it as it stood.
  static options(app: ReaderApp) { app.setState({ phase: 'options', view: 'here' }); }
  // An aim chosen to follow: the action the observation offers for it (Screen.aims[].follow), done as any act is.
  static take(app: ReaderApp, command?: string): Promise<void> {
    return command ? app.take(command) : Promise.resolve();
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
  private static story(entries: Entry[]) { return <Sheet.Story entries={entries} />; }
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
  // What each of you carries, and what can be done with each thing (see PackGrid).
  private static pack(app: ReaderApp, screen: Screen) {
    return (
      <article className="pack">
        <h2>What you carry</h2>
        <PackGrid.View app={app} screen={screen} />
        <p className="how">{screen.purse.uncounted ? 'Purse not counted' : `${screen.purse.coin} ${screen.purse.currency ?? 'coin'}`} · {screen.purse.rations} {screen.purse.rations === 1 ? 'ration' : 'rations'}
          {screen.purse.other.length > 0 && ` · ${screen.purse.other.join(', ')}`}</p>
        {Sheet.fed(screen) && <p className="how" data-id="fed">{Sheet.fed(screen)}</p>}
      </article>
    );
  }
}
