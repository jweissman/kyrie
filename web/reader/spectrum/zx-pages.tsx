import type { ChangeEvent } from 'react';
import type { ReaderApp } from '../reader-app';
import { OpeningPages, type PageRow } from '../../../src/creation/opening-pages';
import type { Paused } from '../../../src/creation/first-choice';
import { Identity } from '../../../src/presentation/identity';
import { Surfaces } from '../../../src/presentation/surfaces';
import { Typography } from '../../../src/presentation/typography';
import { BeginMenu } from '../begin-menu';
import { ReaderOptions } from '../reader-options';
import { Shell } from '../shell';
import { Build } from '../build';
import { EndingPage } from '../../../src/presentation/ending-page';
import { BookStage } from '../stage/book-stage';
import { ZxConsole } from './zx-console';
import type { ZxParts } from './zx-screen';
import type { ZxRow } from './zx-rows';

// The Spectrum's page template (OR-2222) for the pages before play, each the engine's (OpeningPages, OR-382): the
// title, how a new game begins, the game put away, Options, and the wait while a country is drawn. Its question as the
// heading, its line under it, its rows numbered. What each row does is the page's to know by its id, as the painted
// page knows it (TitlePage.row, BeginMenu.rows, OptionsPage.row): the engine's PageRow carries no act of its own, and
// both clients map the same ids to the same calls (OR-2411, a separation finding).
export class ZxPages {
  // Words as the 8×8 face has them: plain, the curled quotes straight (its own are drawn as accents).
  static plain(text: string): string {
    return Typography.plain(text).replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"');
  }
  // The title: the game's name small over its line, the core four (OR-1072).
  static title(app: ReaderApp): ZxParts {
    const page = OpeningPages.title(app.opening.kept()), named = Identity.named(app.props.query);
    const rows: ZxRow[] = page.rows.map(row => ({ id: row.id, label: row.label, ...row.said ? { say: row.said } : {},
      go: row.id === 'options' ? () => app.setState({ phase: 'options' }) : row.id === 'quit' ? app.opening.quit
        : () => app.opening.way(row.id as Parameters<ReaderApp['opening']['way']>[0]) }));
    return { kind: 'page', id: 'title', title: named.game, lines: [{ text: page.line ?? '', kind: 'line' },
      ...page.told ? [{ text: page.told, kind: 'told' }] : []], rows, lit: 0,
      head: [Identity.spoken(named.studio)] };
  }
  // How a new game begins, or the game put away: BeginMenu's rows, with their presses (a hold where a kept game would
  // be let go).
  static begin(app: ReaderApp): ZxParts {
    const page = BeginMenu.page(app);
    const rows: ZxRow[] = BeginMenu.rows(app).map(r => ({ id: r.id, label: r.label, go: r.go,
      ...r.press ? { press: r.press } : {}, ...r.say ? { say: ZxPages.plain(r.say) } : {} }));
    return { kind: 'page', id: page.id, title: ZxPages.plain(page.ask), rows, lit: 0, back: app.opening.title,
      lines: page.line ? [{ text: page.line }] : [] };
  }
  // Options: each setting a row saying what it is now, taken to go on to the next; a save file opened; the
  // encyclopedia where it is earned; the ways back.
  static options(app: ReaderApp): ZxParts {
    const frame = app.state.frame, read = !!frame && Surfaces.has(frame.screen, 'the_encyclopedia');
    const page = OpeningPages.options(app.state.options, !!frame, read);
    const rows = page.rows.map(row => ZxPages.option(app, row));
    const back = frame ? () => app.setState({ phase: 'play' }) : () => app.setState({ phase: 'title' });
    return { kind: 'page', id: 'options', title: page.ask, rows, lit: 0, back,
      lines: [{ text: `${Identity.spoken(Identity.named(app.props.query).game)}, build ${Build.commit}`, kind: 'line' },
        { text: ZxConsole.rom, kind: 'line' }],
      under: <input type="file" id="load" accept="application/json" hidden onChange={e => ZxPages.load(app, e)} /> };
  }
  private static option(app: ReaderApp, row: PageRow): ZxRow {
    const label = row.aside ? `${row.label}: ${row.aside.split(':')[0]}` : row.label;
    if (row.href) { return { id: row.id, label, href: row.href, go: () => undefined }; }
    if (row.setting) {
      return { id: row.id, label, go: () => {
        const options = OpeningPages.set(app.state.options, row);
        if (options) { ReaderOptions.write(options); app.setState({ options }); }
      } };
    }
    if (row.id === 'load-file') { return { id: row.id, label, go: () => document.getElementById('load')?.click() }; }
    if (row.id === 'back' && !app.state.frame) { return { id: row.id, label, go: () => app.setState({ phase: 'title' }) }; }
    const way = row.id as Paused;
    return { id: row.id, label, go: () => { if (way === 'title') { app.opening.title(); } else { app.setState({ phase: 'play' }); } } };
  }
  private static load(app: ReaderApp, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) { void file.text().then(text => app.opening.resume(text)); }
  }
  // The end of a life (OR-2416): the engine's page of it (EndingPage), how it ended, who they were, what they did and
  // who fell with them, and its two rows, done by their ids as the painted page does them (BookStage.ended).
  static ending(app: ReaderApp): ZxParts {
    const e = EndingPage.of(app.state.frame!);
    const rows: ZxRow[] = e.rows.map(r => ({ id: r.id, label: r.label, go: BookStage.ended(app, r.id) }));
    return { kind: 'page', id: 'ending', head: [ZxPages.plain(e.title.toUpperCase())], title: ZxPages.plain(e.who),
      lines: [...e.what ? [{ text: ZxPages.plain(e.what), kind: 'line' }] : [],
        ...e.lines.map(t => ({ text: ZxPages.plain(t), kind: 'told' })),
        ...e.did.length ? [{ text: ZxPages.plain(`What you did: ${e.did.join(' ')}`) }] : [],
        ...e.fellows ? [{ text: ZxPages.plain(e.fellows) }] : []], rows, lit: 0 };
  }
  // The wait while a country is drawn and its people placed: what is being done, and how far, in blocks; the way in's
  // painting once it is up.
  static loading(app: ReaderApp): ZxParts {
    const s = app.state, [at, of] = s.step ?? [0, 0], plate = Shell.plate(app);
    const bar = of ? `${'█'.repeat(Math.round(at * 16 / of))}${'░'.repeat(16 - Math.round(at * 16 / of))}` : '';
    return { kind: 'page', id: 'loading', title: s.stage ? `${s.stage}…` : 'Telling where you are…',
      lines: [...bar ? [{ text: bar, kind: 'bar' }] : [], ...s.error ? [{ text: s.error, kind: 'error' }] : []], rows: [],
      ...plate ? { picture: { src: Shell.url(plate) } } : {} };
  }
}
