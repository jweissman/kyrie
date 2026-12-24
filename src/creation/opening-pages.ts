import { FirstChoice, type Beginning, type FirstStep, type Kept, type Where } from './first-choice';
import { Identity } from '../presentation/identity';
import { Presses, type Press } from '../presentation/press';
import { Prologue } from '../presentation/prologue';
import type { Figure } from './protocol';
import type { BookLeaf } from './book-pages';

// The pages before play as the engine's (the owner's ruling on OR-382, 24 November: "every screen in the app is just
// the engine telling the presentation layer what to do within a fixed, simple layout with different hints"): the
// title, how a life begins and Options, each a question, its rows and its hints, for every client alike. The page
// draws them in the one frame (the rows in its menu column), the terminal as numbered lines, and nothing on these
// screens is a client's own: the title's Options and encyclopedia are its rail's marks, as the ways in are its rows.

// What a client may draw a page with, and may leave: what stands behind it (the embers going up in the dark; the black
// curtain with the embers before it, creation's; the dark alone; a country's painting), an instrument it is read
// through (the stars; the callings' emblems), and a heading (the game's own name).
// There is no placement hint: every page's rows stand in the frame's one column (the call on OR-382).
export type Backdrop = 'embers' | 'curtain' | 'dark' | 'country';
export type Instrument = 'stars' | 'emblems';
// theme: the backstage's one folio (Folio.theme, OR-1073), which the frame applies to a page read rather than lived:
// the dark table, its head a quiet line on it, and one parchment leaf of one size; a page without it is the title's. Or
// the Spectrum (OR-2222), the whole application's dress where Options sets it (OpeningPages.theme): the frame then
// draws every page, the title among them, in the Spectrum's dress, and no page's own theme stands over it. sky: where
// the stars' instrument stands its signs, each round the ring in degrees from overhead, and the one overhead as the
// page comes (CreationReview.sky, OR-1976): the page turns the ring from there and reads the sign overhead. present:
// the page's grouped rows held up as cards (the encyclopedia's four, OR-2514), each its words, what it is for and its
// figures; every other row as a row. Or the books (OR-8507; the owner, 13 December, the lead's call): the encyclopedia
// is its own light application, the folio's form on the books' parchment (Folio.ink), its rubrics red; set once for
// every page of the books, never page by page, while the title, play and Options keep the dark glass.
export type Theme = 'folio' | 'spectrum' | 'books';
export interface PageHints { backdrop?: Backdrop; instrument?: Instrument; heading?: 'name' | 'hero'; theme?: Theme;
  present?: 'cards';
  sky?: { signs: { id: string; at: number }[]; zenith?: string } }
// What a row before play does (OR-2410), the engine's to say and every client's to send as it is, never a row's id
// mapped to a call (the title's, New Game's, the game put away's, Options' and the end of a life's had been mapped so
// in each client: TitlePage.row, BeginMenu.rows, OptionsPage.row, ZxPages, BookStage.ended, TerminalPlay): the game
// kept here taken up; New Game, which asks how a new life begins; a new life begun, built or at once; this country
// again after a death in it; Options; the game put away (Quit); back to the title; back into the game paused; a
// setting set, to what; a save file opened; an address opened apart (the encyclopedia); a page of the encyclopedia
// in the frame (BookPages: the four, the callings, a calling's own; OR-2514); a row that waits; and the party's aside
// unfolded or put away (PartyAside, DR-382), which leaves the page where it is. A new life let go of (letGo) was asked
// for by a hold already: it is not asked again on the page of how it begins.
export type PageAct = { kind: 'continue' } | { kind: 'new'; letGo?: true } | { kind: 'begin'; how: Beginning } | { kind: 'again' }
  | { kind: 'world'; campaign: string }
  | { kind: 'options' } | { kind: 'quit' } | { kind: 'title' } | { kind: 'play' }
  | { kind: 'set'; key: keyof Settings; value: string } | { kind: 'file' } | { kind: 'read'; href: string }
  | { kind: 'book'; at: string } | { kind: 'wait' } | { kind: 'aside' }
  // The crystal ball (OpeningPages.ball): its page, its report copied, the game's record saved.
  | { kind: 'ball' } | { kind: 'copy' } | { kind: 'record' };
// A row: its id, its words, what it does (act), and as needed what it does said to a reader (said), what the row the
// keys are on means (say), what it is now (aside), the group it stands under, its emblem, and whether its mark holds
// every tone (the way into a new life, as the title has always drawn it); a calling's figure before its words, and
// the figures a card holds up (the callings' card: FigureMark, OR-2512).
export interface PageRow {
  id: string; label: string; act: PageAct; said?: string; say?: string; aside?: string; group?: string;
  glyph?: string; every?: true; figure?: Figure; figures?: Figure[];
  // The category it stands for, by the owner's drawn emblem (DrawnEmblems: ontology:wonder), drawn on its card in the
  // page's ink (OR-7171).
  emblem?: string;
  // How it is taken (Press, OR-1975): held where it cannot be undone (a new life at once, over a game kept here).
  press?: Press;
}
// Where the crystal ball is opened from (OpeningPages.ball's Back): Options, or the aside's foot over play or a making.
export type BallFrom = 'aside' | 'options';
export type PageId = 'title' | 'begin' | 'options' | 'closed' | 'waiting' | 'book' | 'ball';
export interface EnginePage {
  id: PageId; ask: string; chosen: string; rows: PageRow[]; hints: PageHints;
  // A line said under the rows, plainly, never a row (a kept game this build could not open).
  told?: string;
  // A line set under the page's heading, small: the title's, what the game is (Identity.line, OR-529).
  line?: string;
  // What a page that cannot yet go on says of it, plainly: that it waits, its row standing under it until it can be
  // taken (OR-2104).
  waits?: string;
  // The page's rail (the title's: OpeningPages.rail): rows of the engine's, each with its own act and emblem, drawn as
  // marks apart from the page's rows and never one of them.
  rail?: readonly PageRow[];
  // A page of the encyclopedia, a page deep (a calling's: BookLeaf); and the row its way back is (Escape's).
  leaf?: BookLeaf; back?: string;
  // The crystal ball's report (CrystalBall.report), a line each, said as it is under the page's question.
  report?: string[];
}
// How the page is read (the settings Options sets): the size of its letters, whether the dice are told, and how the
// whole is rendered: painted, as the page is, or in the Spectrum's dress (OR-2222; unset, painted).
export interface Settings {
  size: 'smaller' | 'usual' | 'larger'; rolls: 'shown' | 'hidden'; render?: 'painted' | 'spectrum';
  // The Spectrum's music (OR-2553): its chip's pieces, off until asked for (the owner, 30 November, night: "I
  // immediately turned it off"); and its sound apart from the music (the owner, 1 December): the place's bed, the
  // moments' effects and a fight's blows, on unless turned off. Both in its dress alone.
  music?: 'off' | 'on'; sound?: 'off' | 'on';
  // The Spectrum's colour (OR-3051): what its paintings' ink is read from, in its dress alone (ZxColour).
  colour?: 'world' | 'plain' | 'light' | 'land';
  // An author's (OR-9994): whether the books offer the way to each entry's line in the editor. Offered only where the
  // page is served by the author's own server (scripts/author-serve.ts), which tells where the checkout is.
  sources?: 'hidden' | 'shown';
}
type Value = { id: string; label: string; note: string };
// only: shown under that rendering alone. local: shown only where the page is served by the author's own server.
type Setting = { key: keyof Settings; label: string; glyph?: string; values: Value[]; only?: Settings['render'];
  local?: true };

// What the page knows as it is first painted, before its script: whether the engine is starting with it (a page
// loaded, not the title come back to with the engine running), whether the stab was played already this session,
// whether the address asks for it (?ident), whether less motion is asked for, and whether automation drives it.
export interface Starting { starting: boolean; seen: boolean; asked: boolean; still: boolean; automation: boolean }
export class OpeningPages {
  // Whether the studio's stab, and the game's after it, are played as the page comes (the owner, 28 November, evening:
  // "we should really only show the studio stab if there's some useful precomputation we can do; if everything is
  // already built we should just go … part of the point of the stabs is that they don't load the whole system"). Only
  // while the engine is starting: then it has its whole start to make behind the stab (the worker begun at the page's
  // first paint, SiteBuild.early; the parsed texts opened and the rules read; the country a new game begins in drawn
  // ahead, ten seconds and more after the first paint, OR-2252), and the stab, drawn by the page itself before its
  // script, loads none of it. Come back to the title with the engine running, everything is built: straight on. Once a
  // session, unless the address asks; never to one who asks for less motion, nor to automation unless asked.
  // An arrow of its own words alone, so that the page's first few words of script are this very rule
  // (SiteBuild.early writes it in), not a copy of it.
  static readonly stabbed = (at: Starting): boolean => at.starting && !at.still
    && (at.asked || (!at.seen && !at.automation));
  // The title: the ways in and nothing else (the owner's play, 30 November, night: "Title still has too many
  // options … New and Continue should be the stars of the show"; OR-4850): New Game, and Continue where a game is kept
  // to continue (OR-1683: New Game at the top). The core four of OR-1072 are two: Quit is gone, a browser's page
  // having nothing to put away ("safe to remove it"; the terminal keeps its own way out, TerminalPlay.quit); and the
  // encyclopedia and Options are no rows at all but the page's rail (OpeningPages.rail), where a player's book sits
  // in play. What else the title might want goes inside New Game, or is the address's (?campaign=). The game's name
  // its heading and its line under it, the embers behind it.
  static title(kept?: Kept): EnginePage {
    const step = FirstChoice.title(kept);
    return { id: 'title', ask: step.ask, chosen: step.chosen, hints: { backdrop: 'embers', heading: 'hero' },
      line: Identity.line,
      rows: step.cards.map(c => ({ id: c.id, label: c.name, said: c.said,
        act: c.id === 'begin' ? { kind: 'new' } as const : { kind: 'continue' } as const,
        ...c.id === 'begin' ? { every: true as const } : {} })),
      rail: OpeningPages.rail, ...step.told ? { told: step.told } : {} };
  }
  // The title's rail (the owner, 30 November, night: "'Encyclopedia' shouldn't be a fake menu action item but just a
  // book icon by itself, down near the Rail where the book normally is for a player … options could become a
  // tool/hammer and live in the rail next to the book"): two quiet marks, each the engine's row with its own act and
  // its emblem, drawn where play's rail stands (the book at the corner, the tools beside it) and never among the rows.
  // In play the encyclopedia stays unearned until a library is stood in (OR-2514); Options there is the aside's.
  static readonly book: PageRow = { id: 'encyclopedia', label: 'The encyclopedia', glyph: 'the_book',
    said: 'The encyclopedia: which book', act: { kind: 'read', href: 'encyclopedia/index.html' } };
  static readonly tools: PageRow = { id: 'options', label: 'Options', glyph: 'the_tools',
    said: 'Options: the letters, the dice, the client, a save file', act: { kind: 'options' } };
  static readonly rail: readonly PageRow[] = [OpeningPages.tools, OpeningPages.book];
  // New Game (FirstChoice.step): its question over its rows, over the embers; where a country is kept, which world.
  static begin(where: Where = {}): EnginePage {
    const step = FirstChoice.step(where);
    return { id: 'begin', ask: step.ask, chosen: step.chosen, hints: { backdrop: 'embers' },
      rows: step.cards.map(c => ({ id: c.id, label: c.name,
        act: OpeningPages.beginning(c.id),
        say: `${c.say ?? c.line ?? ''}${c.id === 'set-out-now' && where.kept ? ' Hold it to set out.' : ''}`,
        ...c.aside ? { aside: c.aside, said: `${c.name}: ${c.aside}` } : {},
        ...c.id === 'build' ? { every: true as const } : {},
        // Setting out at once over a game kept here replaces it there and then: held, a press reading what it does.
        ...c.id === 'set-out-now' && where.kept ? { press: Presses.hold('Set out, and let the kept game go') } : {} })) };
  }
  // What a row of New Game does: back to the title, into another world (its campaign), or a beginning here.
  private static beginning(id: FirstStep['cards'][number]['id']): PageAct {
    if (id === 'back') { return { kind: 'title' }; }
    return id.startsWith('world:') ? { kind: 'world', campaign: id.slice('world:'.length) } : { kind: 'begin', how: id as Beginning };
  }
  // The way out of play (the owner, 29 November, night, OR-4480: "I got pretty frustrated not being able to find the
  // options page or 'start a new life' for a character; resorted to hard-refresh which we really don't want to train
  // people to do"): the game's own few rows, at the foot of the party's aside (PartyAside; DR-382: "it just unfolds an
  // aside with _some_ of those options"), one press from anywhere in play (OpeningPages.mark) and Escape where nothing
  // nearer is open. Options; A new life, held where a life in play would be let go (a life ended loses nothing); the
  // crystal ball; Save and quit, the game kept as it stands (it is kept as each act is done) and put away.
  // Before play (a life being made: the owner, 30 November, night, Options reachable from every page), without a game:
  // Options, the crystal ball, and back to the title.
  static foot(alive: boolean, playing = true): PageRow[] {
    const options: PageRow = { id: 'options', label: 'Options', act: { kind: 'options' },
      say: 'The size of the letters, the dice, the client, a save file.' };
    if (!playing) {
      return [options, OpeningPages.crystal, { id: 'title', label: 'Back to the title', act: { kind: 'title' } }];
    }
    return [options, { id: 'anew', label: 'A new life', act: alive ? { kind: 'new', letGo: true } : { kind: 'new' },
      say: alive ? 'Let this life go, and begin another in a country never seen. Hold it to let go.'
        : 'Begin another life, in a country never seen.',
      ...alive ? { press: Presses.hold('Let this life go, and begin another') } : {} }, OpeningPages.crystal,
    { id: 'quit', label: 'Save and quit', said: 'Save and quit: the game kept as it stands, and put away',
      say: 'The game is kept as it stands; Continue on the title takes it up again.', act: { kind: 'quit' } }];
  }
  // The crystal ball's row (the owner, 30 November, night: "enable a crystal ball on every platform"): at the aside's
  // foot and on Options, never a row among the four.
  static readonly crystal: PageRow = { id: 'ball', label: 'The crystal ball', act: { kind: 'ball' }, glyph: 'diviner',
    say: 'What a bug report needs: the build, the world and its seed, the life, the last acts.' };
  // Its page: the report (CrystalBall.report) under its question, copied as one block of text, the game's record saved
  // for the replay tools where a game is in play, and back to where it was opened from. Nothing leaves the client.
  // Back is the engine's record of the page the ball was opened from (from: Options, or the aside's foot), never a page
  // assumed (the owner's play, 5 December, OR-7620: Options' hammer, then the ball, then Back had opened a page never
  // seen from the title).
  static ball(report: string[], playing: boolean, done?: 'copy' | 'record', from: BallFrom = 'aside'): EnginePage {
    return { id: 'ball', ask: 'The crystal ball', chosen: 'copy', hints: { backdrop: 'dark' }, report,
      ...done ? { line: done === 'copy' ? 'The report is copied.' : 'The game\'s record is saved.' } : {}, rows: [
      { id: 'copy', label: 'Copy the report', act: { kind: 'copy' }, say: 'The report, as one block of text.' },
      ...playing ? [{ id: 'record', label: 'Save the game\'s record', act: { kind: 'record' } as const,
        say: 'The transcript the replay tools read, to play this turn again.' }] : [],
      { id: 'back', label: 'Back', glyph: 'back', act: OpeningPages.backTo(from) }] };
  }
  // The act that goes back to where the ball was opened from: Options, or play (or the making) as it stood.
  static backTo(from: BallFrom): PageAct { return from === 'options' ? { kind: 'options' } : { kind: 'play' }; }
  // The way to the party's aside, always in view in play (OR-4480, DR-382: no word "Game", "just … a hamburger"): the
  // engine's row, drawn as three short lines in a corner of the frame, its words said to a reader alone, and never one
  // of the four. Pressed, the aside unfolds beside play, or is put away; play is neither paused nor left.
  static readonly mark: PageRow = { id: 'aside', label: 'The party', said: 'The party, your book and the game\'s options',
    act: { kind: 'aside' } };
  // Quit (OR-1072): a page cannot close the browser's tab it is in, so Quit puts the game away and says so, honestly,
  // in the dark: what is kept stays kept, the page may be closed, and one row back to the title.
  static closed(kept: boolean): EnginePage {
    return { id: 'closed', ask: 'The game is put away', chosen: 'title', hints: { backdrop: 'dark' },
      line: kept ? 'It is kept in this browser as you left it. This page may be closed.' : 'This page may be closed.',
      rows: [{ id: 'title', label: 'Back to the title', act: { kind: 'title' } }] };
  }
  // While the world is made for a life set out (the owner's play of 28 November, OR-2104: "We can't have a page that
  // doesn't tell you what to do. If it's a forced wait, say that"): the opening's first page had stood with no row and
  // nothing said while the world was drawn under it. Its way on stands, waiting, and the page says it waits.
  static waiting(stage?: string): EnginePage {
    return { id: 'waiting', ask: stage ?? 'Setting out', chosen: Prologue.onward.id, hints: { backdrop: 'embers' },
      rows: [{ id: Prologue.onward.id, label: Prologue.onward.label, act: { kind: 'wait' } }], waits: OpeningPages.waits };
  }
  static readonly waits = 'Wait a moment: the world is being made.';
  // Whether a page says how to go on: a row to take, or that it waits (OR-2104).
  static says(page: EnginePage): boolean { return page.rows.some(r => !!r.label.trim()) || !!page.waits; }
  static readonly settings: readonly Setting[] = [
    { key: 'size', label: 'Letters', glyph: 'look_about', values: [
      { id: 'smaller', label: 'Smaller', note: '' }, { id: 'usual', label: 'Usual', note: '' },
      { id: 'larger', label: 'Larger', note: '' }] },
    { key: 'rolls', label: 'Dice', glyph: 'search', values: [
      { id: 'shown', label: 'Told', note: 'what was rolled, and against what' },
      { id: 'hidden', label: 'Not told', note: 'only what came of it' }] },
    // The Spectrum (the owner, 29 November: "even a rough version of the zx spectrum client up and playable? Ideally
    // just a rendering option in the main kyrie player";
    // doc/design/direction-2026-11-28-spectrum.md (archived: docs-prune-2026-12-28)).
    // The Spectrum the default (the owner, 29 November, late: "I think maybe the spectrum is the default look"),
    // painted the choice: once the first hour's census found no page of it blank or broken at 1280 and 390.
    // The two clients by their names (the owner, 29 November, night: mono, the painted page, and spec, the
    // Spectrum): the setting's values stay painted and spectrum inside, as every address and kept setting has them.
    { key: 'render', label: 'Client', glyph: 'sight', values: [
      { id: 'spectrum', label: 'Spec', note: 'the paintings in its colours, the words in its type' },
      { id: 'painted', label: 'Mono', note: 'the painted page' }] },
    // Its music, in its dress alone (the owner, 29 November: "a tiny tracker and synthbox"), off the first time; and
    // its sound apart from the music (the owner, 1 December: "a sound bed, sound effects and attack sounds even with
    // 'music' off, so the toggles are separate"), on the first time.
    { key: 'music', label: 'Music', values: [{ id: 'off', label: 'Off', note: '' },
      { id: 'on', label: 'On', note: 'the AY chip\'s music' }], only: 'spectrum' },
    { key: 'sound', label: 'Sound', values: [{ id: 'on', label: 'On', note: 'the place, its doors and coin, the blows' },
      { id: 'off', label: 'Off', note: '' }], only: 'spectrum' },
    // Its colour (the owner, 29 November: "I wonder if we could experiment with some color effects"; OR-3051; and 1
    // December: the paintings in black and white, "all coloring coming from environment or effects"): what the
    // paintings' one ink is read from (ZxColour), the first the default.
    { key: 'colour', label: 'Colour', values: [
      { id: 'world', label: 'By the world', note: 'a lamp\'s yellow, the rain\'s cyan, the woods\' green' },
      { id: 'light', label: 'By the sky', note: 'a lamp\'s yellow, the rain\'s cyan' },
      { id: 'land', label: 'By the land', note: 'the woods green, the marsh cyan' },
      { id: 'plain', label: 'Plain', note: 'white on black' }],
    only: 'spectrum' },
    // The owner's rope-works (24 December, OR-9994): the encyclopedia taking its author to the line it reads.
    { key: 'sources', label: 'Sources', values: [{ id: 'hidden', label: 'Hidden', note: '' },
      { id: 'shown', label: 'Shown', note: 'each entry of the books opens its line in the editor' }], local: true }];
  // The application's theme, as its settings make it: the Spectrum's dress where Options sets it, which the frame
  // applies to every page (OR-2222); else none, and each page's own hints stand.
  static theme(now: Partial<Settings>): Theme | undefined {
    return now.render === 'painted' ? undefined : 'spectrum';
  }
  // Options: each setting a row, what it is now beside it, taken to go on to its next value (option:<key>:<value>);
  // a save file opened; the encyclopedia, over the page (the title's row until OR-1072); and from a game paused its
  // two ways (FirstChoice.paused), else Back to the title. A page of the backstage's folio (OR-1073). The encyclopedia
  // only once the game in play has earned it, by a library stood in (compactification, OR-1243): never before a game.
  // local: the page is served by the author's own server, where an author's settings are offered too.
  static options(now: Settings, paused: boolean, read = false, local = false): EnginePage {
    const set = OpeningPages.settings.filter(s => (!s.only || s.only === (now.render ?? 'spectrum'))
      && (!s.local || local)).map(s => {
      const at = s.values.findIndex(v => v.id === (now[s.key] ?? s.values[0]!.id)), value = s.values[Math.max(0, at)]!;
      const next = s.values[(Math.max(0, at) + 1) % s.values.length]!;
      return { id: `option:${s.key}:${next.id}`, label: s.label, ...s.glyph ? { glyph: s.glyph } : {}, group: 'Reading',
        act: { kind: 'set', key: s.key, value: next.id } as const,
        aside: [value.label, value.note].filter(Boolean).join(': '), said: `${s.label}: ${value.label}` };
    });
    const ways: PageRow[] = paused ? FirstChoice.paused().cards.map(c => ({ id: c.id, label: c.name,
      act: c.id === 'back' ? { kind: 'play' } as const : { kind: 'title' } as const,
      ...c.id === 'back' ? { glyph: 'back' } : {} })) : [{ id: 'back', label: 'Back', glyph: 'back', act: { kind: 'title' } }];
    return { id: 'options', ask: 'Options', chosen: set[0]!.id, hints: { backdrop: 'dark',
      theme: OpeningPages.theme(now) ?? 'folio' },
      // The crystal ball first (the owner, 30 November, night): two presses from the title in every client, the
      // Spectrum's Options paged four rows at a time.
      rows: [{ ...OpeningPages.crystal, group: 'Reading' }, ...set, { id: 'load-file', label: 'Open a save file', glyph: 'courier', group: 'Books', act: { kind: 'file' },
        aside: 'Downloaded from this browser or another' },
      // The encyclopedia's mark is the knowledge blue, and it has no emblem (the owner, 18 November, OR-86).
      ...read ? [{ id: 'encyclopedia', label: 'The encyclopedia', group: 'Books', said: 'The encyclopedia',
        act: { kind: 'read', href: 'encyclopedia/index.html' } as const }] : [],
      ...ways] };
  }
  // The setting a row sets, and to what: its act's, never read from its id.
  static setting(row: PageRow): { key: keyof Settings; value: string } | undefined {
    return row.act.kind === 'set' ? { key: row.act.key, value: row.act.value } : undefined;
  }
  // A setting's row taken: the settings it makes, or none where the row sets none.
  static set(now: Settings, row: PageRow): Settings | undefined {
    const to = OpeningPages.setting(row), s = to && OpeningPages.settings.find(x => x.key === to.key);
    return s && s.values.some(v => v.id === to!.value) ? { ...now, [s.key]: to!.value } as Settings : undefined;
  }
}
