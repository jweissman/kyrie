import type { ReaderApp } from './reader-app';
import { TitlePage } from './title-page';
import { Identity } from '../../src/presentation/identity';
import { ChoiceRow } from './stage/choice-row';
import { PageFrame } from './page-frame';
import { Build } from './build';
import { OpeningPages, type EnginePage, type PageRow } from '../../src/creation/opening-pages';
import { Surfaces } from '../../src/presentation/surfaces';
import { PageActs } from './page-acts';
import { Spectrum } from './spectrum/spectrum';

// Options, from the title: the size of the page's letters, whether the dice behind what happens are told ("Wenna
// makes the persuasion check (d20 16 …)") or only what came of them, and a game saved elsewhere opened from its file;
// at its foot, whose game it is. Drawn as the title is, in its dark, and every choice on it the one row every menu has
// (ChoiceRow; the owner, 18 November, OR-81: "a complete mess", in the boxed diamond buttons of an older page;
// test/small/no-old-button forbids them).
// Each setting one row, what it is now beside it, taken to go on to the next (OR-143, the owner's playtest of 20
// November: "Too many similar items; no icons on grouping… Why is the handbook here at all? It seems chaotic"); four
// rows at most since 28 December (OR-8546, the owner: "miserable on mono"), each part of it a page.
// Opened from a game (the Book's Options, OR-300: "a pause menu that says options and then back to title screen"), the
// same rows with Save and quit among them (OR-11377), and at its foot the way back to the game. All of them the engine's
// (OpeningPages.options).
// A page of the backstage (OR-1073): the frame lays it on the folio as the engine's theme hint says, the Book's own
// parchment on the dark table, the game's name a quiet line on the table over it; the encyclopedia is its row (the
// title's until OR-1072), and the build it is said in its colophon (the title's corner until then).
export class OptionsPage {
  // The engine's page (OpeningPages.options, OR-382), at the part of it turned to (ReaderApp.state.optionsAt), the same
  // for both of the page's clients.
  static page(app: ReaderApp): EnginePage {
    const frame = app.state.frame, at = app.state.optionsAt;
    return OpeningPages.options(app.state.options, { ...at ? { at } : {}, paused: !!frame,
      // With no aside to hold it, a new life is a row here (DR-630).
      ...frame && Spectrum.dressed(app) ? { alive: !frame.ending } : {},
      over: !!app.state.over, read: !!frame && Surfaces.has(frame.screen, 'the_encyclopedia'), local: !!app.state.authoring });
  }
  // Its rows in one list, four at most; the page draws them and keeps nothing of its own but the hidden field a save
  // file is read through.
  static View({ app }: { app: ReaderApp }) {
    const named = Identity.named(app.props.query), page = OptionsPage.page(app);
    return <PageFrame.View kind="options" className="opening options-page" attrs={{ 'data-mode': 'options' }}
      {...page.hints.theme === 'folio' ? { theme: page.hints.theme } : {}}
      header={<p className="label folio-head">{Identity.spoken(named.game)}</p>}
      narrative={<h1>{page.ask}</h1>}
      menu={<>
        <ul className="rows">{page.rows.map(row => <li key={row.id}>{OptionsPage.row(app, row)}</li>)}</ul>
        <input type="file" id="load" accept="application/json" hidden onChange={TitlePage.load.bind(null, app)} />
        <p className="colophon">{`${Identity.spoken(named.game)}, from ${Identity.spoken(named.studio)}`}
          <span className="build" data-id="build">{` · build ${Build.commit}`}</span></p>
      </>} />;
  }
  // A row as the engine gives it, sending its act (PageActs): a setting's (what it is now beside it, or what it is for), the save file's,
  // the encyclopedia's (a link, opened over the page: EncyclopediaOverlay), or a way back.
  private static row(app: ReaderApp, row: PageRow) {
    const act = row.act, set = OpeningPages.setting(row);
    if (act.kind === 'read') {
      return <ChoiceRow.Link data={{ action: row.id }} href={act.href} label={<span aria-hidden="true">{row.label}</span>}
        plain="knowing" own={{ target: '_blank', rel: 'noopener', 'data-nav': true, ...row.said ? { 'aria-label': row.said } : {} }} />;
    }
    return <ChoiceRow.Button data={{ action: set ? 'option' : row.id, ...set ? { key: set.key, id: set.value } : {} }}
      label={row.label} plain="neutral" {...row.glyph ? { glyph: row.glyph } : {}} {...row.aside ?? row.say ? { aside: row.aside ?? row.say } : {}}
      own={{ 'data-nav': true, ...row.said ? { 'aria-label': row.said } : {} }} onClick={PageActs.take(app, row)} />;
  }
}
