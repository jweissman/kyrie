import { BookContent } from '../book-content';
import { BooksSeasoned } from '../books-seasoned';
import type { ChangeEvent } from 'react';
import type { ReaderApp } from '../reader-app';
import { OpeningPages, type PageRow } from '../../../src/creation/opening-pages';
import { Identity } from '../../../src/presentation/identity';
import { Surfaces } from '../../../src/presentation/surfaces';
import { Typography } from '../../../src/presentation/typography';
import { BeginMenu } from '../begin-menu';
import { Shell } from '../shell';
import { Build } from '../build';
import { EndingPage } from '../../../src/presentation/ending-page';
import { PageActs } from '../page-acts';
import { ZxConsole } from './zx-console';
import type { ZxLine, ZxMark, ZxParts } from './zx-screen';
import { BookPages, type BookLeaf } from '../../../src/creation/book-pages';
import type { ZxRow } from './zx-rows';

// The Spectrum's page template (OR-2222) for the pages before play, each the engine's (OpeningPages, OR-382): the
// title, how a new game begins, the game put away, Options, and the wait while a country is drawn. Its question as the
// heading, its line under it, its rows numbered. What each row does is its act, the engine's (PageRow.act, OR-2410),
// sent as the painted page sends it (PageActs): no row's id is mapped to a call here.
export class ZxPages {
  // Words as the 8×8 face has them: plain, the curled quotes straight (its own are drawn as accents).
  static plain(text: string): string {
    return Typography.plain(text).replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"');
  }
  // The title: the game's name small over its line, its two ways in (OR-4850), and its rail's two marks in the console
  // line by the diamond: Options and the encyclopedia, each the engine's row sending its act.
  static title(app: ReaderApp): ZxParts {
    const page = OpeningPages.title(app.opening.kept()), named = Identity.named(app.props.query);
    const rows: ZxRow[] = page.rows.map(row => ({ id: row.id, label: row.label, ...row.said ? { say: row.said } : {},
      go: PageActs.take(app, row) }));
    return { kind: 'page', id: 'title', title: named.game, lines: [{ text: page.line ?? '', kind: 'line' },
      ...page.told ? [{ text: page.told, kind: 'told' }] : []], rows, lit: 0,
      head: [Identity.spoken(named.studio)], ...page.hints.backdrop ? { backdrop: page.hints.backdrop } : {},
      rail: (page.rail ?? []).map(row => ZxPages.mark(app, row)) };
  }
  // A mark of the title's rail (OpeningPages.rail): the engine's row as the console line draws it, by its emblem.
  static mark(app: ReaderApp, row: PageRow): ZxMark {
    return { id: row.id, label: row.label, ...row.said ? { said: row.said } : {}, ...row.glyph ? { glyph: row.glyph } : {},
      go: PageActs.take(app, row) };
  }
  // A page of the encyclopedia (BookPages, OR-2514, OR-8503): the books, then a book's subjects, as rows, each what it
  // is for when lit; the callings;
  // a calling's page a page deep as lines (its line in play, its six, its statbox, its levels, its account, its ways).
  static book(app: ReaderApp): ZxParts {
    const at = app.state.book ?? BookPages.shelf;
    const page = BookPages.page(at, BookContent.sources(app), app.state.options, BooksSeasoned.read());
    const rows: ZxRow[] = page.rows.map(row => ({ id: row.id, label: ZxPages.plain(row.label),
      ...row.aside ? { aside: ZxPages.plain(row.aside) } : {}, ...row.say ? { say: ZxPages.plain(row.say) } : {},
      ...row.act.kind === 'read' ? { href: row.act.href } : {}, go: PageActs.take(app, row) }));
    const back = page.rows.find(r => r.id === page.back);
    return { kind: 'page', id: `book:${at}`, head: [ZxPages.plain(BookPages.heading)], title: ZxPages.plain(page.ask),
      lines: [...page.line ? [{ text: ZxPages.plain(page.line), kind: 'line' }] : [],
        ...page.waits ? [{ text: ZxPages.plain(page.waits), kind: 'how' }] : [],
        ...page.leaf ? ZxPages.leaf(page.leaf) : []], rows, lit: 0, ...back ? { back: PageActs.take(app, back) } : {} };
  }
  private static leaf(leaf: BookLeaf): ZxLine[] {
    const e = leaf.entry, said = (t: string, kind?: string): ZxLine => ({ text: ZxPages.plain(t), ...kind ? { kind } : {} });
    return [...leaf.play ? [said(leaf.play, 'line')] : [],
      ...e.scores ? [said(e.scores.map(([k, v]) => `${k.toUpperCase()} ${v > 0 ? `+${v}` : v < 0 ? `-${-v}` : '0'}`).join('  '))] : [],
      ...(e.statbox ?? []).map(([k, v]) => said(`${k}: ${v}`)),
      ...(e.levels ?? []).map(l => said(`Level ${l.level}: ${[l.casts, ...l.gains].filter(Boolean).join('; ') || '-'}`, 'how')),
      // A people's gifts by birth and what it gives (OR-2901: the ancestries' and the perks' pages in the frame too).
      ...(e.groups ?? []).flatMap(g => [said(g.heading, 'line'), ...g.rows.map(r => said(`${r.name}. ${r.line}`))]),
      ...[...e.gives ?? [], ...e.facts].map(([k, v]) => said(`${k}: ${v}`)),
      ...(e.text ?? []).map(p => said(p.heading ? `${p.heading}. ${p.text}` : p.text, 'told')),
      ...e.ways?.length ? [said('Its ways', 'line'), ...e.ways.map(w => said(`${w.name}. ${w.line}`))] : []];
  }
  // How a new game begins, or the game put away: BeginMenu's rows, with their presses (a hold where a kept game would
  // be let go).
  static begin(app: ReaderApp): ZxParts {
    const page = BeginMenu.page(app);
    const rows: ZxRow[] = BeginMenu.rows(app).map(r => ({ id: r.id, label: r.label, go: r.go,
      ...r.press ? { press: r.press } : {}, ...r.say ? { say: ZxPages.plain(r.say) } : {} }));
    // Back from the game's page is to the game as it stood (OR-4480); from the others, to the title.
    const back = page.id === 'game' && app.state.frame ? () => app.setState({ phase: 'play' })
      : page.id === 'ball' ? () => PageActs.send(app, OpeningPages.backTo(app.state.ball?.from ?? 'game')) : app.opening.title;
    // The game's own page and the crystal ball's drawn whole, never paged (five rows since the ball joined the way
    // out: Save and quit had gone behind a More…).
    return { kind: 'page', id: page.id, title: ZxPages.plain(page.ask), rows, lit: 0, back,
      ...page.id === 'game' || page.id === 'ball' ? { paged: true } : {},
      ...page.hints.backdrop ? { backdrop: page.hints.backdrop } : {},
      lines: [...(page.report ?? []).map(t => ({ text: ZxPages.plain(t), kind: 'told' })),
        ...page.line ? [{ text: page.line }] : []] };
  }
  // Options: each setting a row saying what it is now, taken to go on to the next; a save file opened; the
  // encyclopedia where it is earned; the ways back.
  static options(app: ReaderApp): ZxParts {
    const frame = app.state.frame, read = !!frame && Surfaces.has(frame.screen, 'the_encyclopedia');
    const page = OpeningPages.options(app.state.options, !!frame, read, !!app.state.authoring);
    const rows = page.rows.map(row => ZxPages.option(app, row));
    const back = frame ? app.pause : () => app.setState({ phase: 'title' });
    return { kind: 'page', id: 'options', title: page.ask, rows, lit: 0, back,
      lines: [{ text: `${Identity.spoken(Identity.named(app.props.query).game)}, build ${Build.commit}`, kind: 'line' },
        { text: ZxConsole.rom, kind: 'line' }],
      under: <input type="file" id="load" accept="application/json" hidden onChange={e => ZxPages.load(app, e)} /> };
  }
  private static option(app: ReaderApp, row: PageRow): ZxRow {
    const label = row.aside ? `${row.label}: ${row.aside.split(':')[0]}` : row.label;
    return { id: row.id, label, ...row.act.kind === 'read' ? { href: row.act.href } : {}, go: PageActs.take(app, row) };
  }
  private static load(app: ReaderApp, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) { void file.text().then(text => app.opening.resume(text)); }
  }
  // The end of a life (OR-2416): the engine's page of it (EndingPage), how it ended, who they were, what they did and
  // who fell with them, and its two rows, each sending its act as the painted page sends it (PageActs).
  static ending(app: ReaderApp): ZxParts {
    const e = EndingPage.of(app.state.frame!);
    const rows: ZxRow[] = e.rows.map(r => ({ id: r.id, label: r.label, go: PageActs.take(app, r) }));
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
