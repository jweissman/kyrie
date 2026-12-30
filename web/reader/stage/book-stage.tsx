import { Pressable } from '../pressable';
import { EndingPage } from '../../../src/presentation/ending-page';
import { useRef, useState } from 'react';
import { PlaceMark } from './place-mark';
import type { ReaderApp } from '../reader-app';
import { Sheet } from '../sheet';
import { SheetRows } from '../sheet-rows';
import { MapView } from '../map-view';
import { PlanTold } from '../../../src/frame/plan-told';
import { PlanView } from '../plan-view';
import { Typography } from '../../../src/presentation/typography';
import { Signs } from '../../../src/presentation/signs';
import { Surfaces } from '../../../src/presentation/surfaces';
import { Stage } from './stage';
import { Act } from './act';
import { ChoiceRow } from './choice-row';
import { PageFrame } from '../page-frame';
import { PageActs } from '../page-acts';
import { Scrolled } from './scrolled';

// What is read rather than lived: notes, the story so far, what the company carries, the company itself, the map.
// The book opens over the page: its tabs across its head, the one open marked, and the way back to the page first;
// each page of it scrolls within the frame. And the end, when no one is left standing.
export class BookStage {
  // The map is opened here too, though it is no page of the book (the owner, 11 November): with no tabs of the book's
  // over it. Under the ground, it is the plan of the level the company is on, which says what it is the plan of, and
  // the country's map is a touch from it, the site standing on it where the company is.
  static View({ app }: { app: ReaderApp }) {
    const frame = app.state.frame!, map = app.state.view === 'map', [country, toCountry] = useState(false);
    const plan = map && !country && PlanTold.inside(frame.screen);
    // Every page of the Book but the map is the backstage's folio, as the engine's question hints it (Books.theme,
    // OR-5142), applied as the frame applies it to an engine page (PageFrame.leaf): the paper over the whole window,
    // the head a quiet line on it.
    const folio = map ? undefined : frame.question?.books?.theme;
    // The notes' cards are the menu's own, the whole room under the head theirs (Sheet.Cards).
    const cards = app.state.view === 'journal' && app.menu.page?.id === '';
    // What is read says at its foot where there is more of it (OR-9801).
    const read = useRef<HTMLDivElement>(null);
    const page = app.menu.page, inventory = page?.inventory, pack = inventory && !inventory.item;
    const reading = [app.state.view, app.state.member, page?.rehearsal && 'rehearsal', page?.study, inventory && (inventory.item ?? 'carries')].join(':');
    Scrolled.useCue(read, reading);
    return (
      <div className="book-frame" id="page" {...folio ? { 'data-theme': folio } : {}}
        {...map ? {} : { 'data-sheet': cards ? 'cards' : page?.rehearsal ? 'rehearsal' : pack ? 'pack' : inventory ? 'inventory' : page?.study ?? 'read' }}>
        <header className="book-head" {...PageFrame.slot('header')}>
          {/* Where the company is, said over what is read; the way back to it is the menu's last row (SheetMenu.scene,
              OR-8545). The country's map, which has no menu of rows, keeps its own word back. */}
          {map ? <Pressable.View form="word" className="back-to" data-action="back" onClick={app.back}>
            <span className="back-sign" aria-hidden="true">{Signs.way('Out')}</span>
            <PlaceMark.Dash app={app} />{Typography.curl(frame.screen.place.name)}</Pressable.View>
            : <p className="quiet-word at-place"><PlaceMark.Dash app={app} />{Typography.curl(frame.screen.place.name)}</p>}
          {!map && <Act.Sheets app={app} />}
          {plan && Surfaces.has(frame.screen, 'the_map') && <nav {...PageFrame.slot('rail')} aria-label="The map"><Pressable.Own className="option to-country"
            data-action="country" onClick={() => { if (frame.screen.region?.land) { app.outdoor(true); } else { toCountry(true); } }}>The country</Pressable.Own></nav>}
        </header>
        {!map && <SheetRows.Roster app={app} />}
        {!pack && <div key={reading} ref={read} className={folio ? 'book folio-leaf' : 'book'} {...PageFrame.slot('narrative')}>
          <div className={map ? 'book-page map-page' : 'book-page folio-sheet'}>
            {!map ? <Sheet.View app={app} /> : plan
              ? <PlanView.View app={app} frame={frame} /> : <MapView.View app={app} screen={frame.screen} />}
          </div>
        </div>}
        {!map && <SheetRows.View app={app} {...cards ? { over: <Sheet.Cards app={app} frame={frame} /> } : {}} />}
      </div>
    );
  }
  // No one is left standing (the owner, 17 November: the page "doesn't reflect anything useful or interesting about the
  // character", its text grey on a blurred picture, and it did not use the menu): who they were (the name made at
  // creation, their people and calling, how far they had come), how it ended in plain bright words, what they did
  // there, who fell with them, and the two things that can be done, as the menu's own rows.
  // The engine's page of it (EndingPage, OR-2416), as the Spectrum draws it too, each row sending its act (PageActs).
  // On the frame's slots (PageFrame), its rows the frame's: what is told scrolls in its own room over them, and the rows
  // stand whole in the window whatever the telling's length (OR-8770: at 390 by 844 a death's telling had run Back to
  // the title past the window's foot, the whole page one scroller).
  static Ending({ app }: { app: ReaderApp }) {
    const frame = app.state.frame!, ending = EndingPage.of(frame), did = ending.did;
    return <PageFrame.View kind="ending" className="ending-page" column="ending-col"
      header={<header className="ending-head">
        <p className="eyebrow">{Typography.curl(ending.title)}</p>
        <h1 className="who">{Typography.curl(ending.who)}</h1>
        {ending.what && <p className="what">{Typography.curl(ending.what)}</p>}
        <Stage.When frame={frame} />
      </header>}
      narrative={<div className="ending-read">
        <div className="ending-told">
          {ending.lines.map((l, i) => <p key={i} className={i === 0 ? 'how' : undefined}>{Typography.curl(l)}</p>)}
        </div>
        {did.length > 0 && <section className="ending-did" aria-label="What you did">
          <h2>What you did</h2>
          <ul>{did.map(d => <li key={d}>{Typography.curl(d)}</li>)}</ul>
        </section>}
        {ending.fellows && <p className="ending-fellows">{Typography.curl(ending.fellows)}</p>}
      </div>}
      menu={<ol className="led ending-menu" aria-label="What can be done now">
        {ending.rows.map(r => <li key={r.id}><ChoiceRow.Button className="led-act" data={{ action: r.id }}
          onClick={PageActs.take(app, r)} plain="neutral" label={r.label} /></li>)}
      </ol>} />;
  }
}
