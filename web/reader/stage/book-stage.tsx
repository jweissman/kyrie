import { EndingPage } from '../../../src/presentation/ending-page';
import { useState } from 'react';
import { PlaceMark } from './place-mark';
import type { ReaderApp } from '../reader-app';
import { Sheet } from '../sheet';
import { MapView } from '../map-view';
import { PlanView } from '../plan-view';
import { Typography } from '../../../src/presentation/typography';
import { Signs } from '../../../src/presentation/signs';
import { Stage } from './stage';
import { Act } from './act';
import { ChoiceRow } from './choice-row';
import { PageFrame } from '../page-frame';
import { Folio } from '../../../src/handbook/folio';

// What is read rather than lived: notes, the story so far, what the company carries, the company itself, the map.
// The book opens over the page: its tabs across its head, the one open marked, and the way back to the page first;
// each page of it scrolls within the frame. And the end, when no one is left standing.
export class BookStage {
  // The map is opened here too, though it is no page of the book (the owner, 11 November): with no tabs of the book's
  // over it. Under the ground, it is the plan of the level the company is on, which says what it is the plan of, and
  // the country's map is a touch from it, the site standing on it where the company is.
  static View({ app }: { app: ReaderApp }) {
    const frame = app.state.frame!, map = app.state.view === 'map', [country, toCountry] = useState(false);
    const plan = map && !country && PlanView.inside(frame.screen);
    // Every page of the Book but the map is the backstage's folio (Folio.theme, OR-1073), applied as the frame applies
    // it to an engine page (PageFrame.leaf): the dark table under it, the head a quiet line on it, one parchment leaf.
    const folio = map ? undefined : Folio.theme;
    return (
      <div className="book-frame" id="page" {...folio ? { 'data-theme': folio } : {}}>
        <header className="book-head" {...PageFrame.slot('header')}>
          {/* The way back to the place, a quiet word with its sign (the shared signs' out), not a boxed button over the
              book (Mission 21's scenes: the Pack's head had read as a web page's bar). */}
          <button type="button" className="quiet-word back-to" data-action="back" onClick={app.back}>
            <span className="back-sign" aria-hidden="true">{Signs.way('Out')}</span>
            <PlaceMark.Dash app={app} />{Typography.curl(frame.screen.place.name)}</button>
          {!map && <Act.Sheets app={app} />}
          {plan && <button type="button" className="option to-country" data-action="country"
            onClick={() => toCountry(true)}>The country</button>}
        </header>
        <div className={folio ? 'book folio-leaf' : 'book'} {...PageFrame.slot('narrative')}>
          <div className={map ? 'book-page map-page' : 'book-page folio-sheet'}>
            {!map ? <Sheet.View app={app} /> : plan
              ? <PlanView.View screen={frame.screen} /> : <MapView.View app={app} screen={frame.screen} />}
          </div>
        </div>
      </div>
    );
  }
  // No one is left standing (the owner, 17 November: the page "doesn't reflect anything useful or interesting about the
  // character", its text grey on a blurred picture, and it did not use the menu): who they were (the name made at
  // creation, their people and calling, how far they had come), how it ended in plain bright words, what they did
  // there, who fell with them, and the two things that can be done, as the menu's own rows.
  // The engine's page of it (EndingPage, OR-2416), as the Spectrum draws it too.
  // What a row of the end does, by its id (OR-2410: a page's row before play carries no act of its own yet).
  static ended(app: ReaderApp, id: string): () => void {
    return id === EndingPage.again ? app.opening.again : app.opening.title;
  }
  static Ending({ app }: { app: ReaderApp }) {
    const frame = app.state.frame!, ending = EndingPage.of(frame), did = ending.did;
    return (
      <div className="ending-page" id="page">
        <header className="ending-head">
          <p className="eyebrow">{Typography.curl(ending.title)}</p>
          <h1 className="who">{Typography.curl(ending.who)}</h1>
          {ending.what && <p className="what">{Typography.curl(ending.what)}</p>}
          <Stage.When frame={frame} />
        </header>
        <div className="ending-col">
          <div className="ending-told">
            {ending.lines.map((l, i) => <p key={i} className={i === 0 ? 'how' : undefined}>{Typography.curl(l)}</p>)}
          </div>
          {did.length > 0 && <section className="ending-did" aria-label="What you did">
            <h2>What you did</h2>
            <ul>{did.map(d => <li key={d}>{Typography.curl(d)}</li>)}</ul>
          </section>}
          {ending.fellows && <p className="ending-fellows">{Typography.curl(ending.fellows)}</p>}
          <ol {...PageFrame.slot('menu')} className="led ending-menu" aria-label="What can be done now">
            {ending.rows.map(r => <li key={r.id}><ChoiceRow.Button className="led-act" data={{ action: r.id }}
              onClick={BookStage.ended(app, r.id)} plain="neutral" label={r.label} /></li>)}
          </ol>
        </div>
      </div>
    );
  }
}
