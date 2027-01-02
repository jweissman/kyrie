import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';

// The page plays what the engine offers: its controls are the engine's rows (the one row, ChoiceRow and Act), the
// lenses and the books, and nothing else (the owner, 18 November: "the webapp should not be inventing flows/buttons
// but ideally just be a simple player of what the engine is specifying ... any buttons outside of menu items ...
// should be strictly forbidden"). A "Back out to the map" of the page's own stood beside the engine's "Open the world
// map". Every <button the page still writes is named here by its kind (its data-control, else its data-action), file
// by file, with why it is allowed: a new kind of button fails, and so does one burnt and left listed (OR-94).
type Why = 'walked' | 'row' | 'lens' | 'map' | 'book' | 'before play' | 'notice' | 'unreached' | 'developer' | 'way out';
const why: Record<Why, string> = {
  row: 'the one row: an engine choice (Act.View) or a row of the menu (ChoiceRow.Button), its kinds pinned below',
  lens: 'a lens\'s instrument: its mark on the rail, a tile of its strip, a likeness of who is here',
  map: 'the map\'s instrument: its mark, its tools (nearer, further, here), a cell let go of, the map put away',
  book: 'the book\'s instrument: its mark and tabs, the way out of it, what is read in it (an ability, an aim, a ware, '
    + 'an entry, the fight\'s log)',
  'before play': 'the title, the choice of a campaign and of a company, creation\'s rail: no engine of play yet',
  notice: 'an error said, put away',
  developer: 'the oracle (OR-1151): a developer\'s, drawn in a dev build or under ?oracle alone, never in a player\'s game',
  'way out': 'the party\'s aside (DR-382, OR-4480): the engine\'s mark (OpeningPages.mark) on the painted page, unfolding it'
    + ' (its rows are the one row\'s); in the Spectrum, which has none, a press on where one is (StandingPage, DR-630)',
  walked: 'the company on a floor that is walked, a portrait each (DR-752): who of them is walked, and no act of the life',
  unreached: 'drawn by no page since the panel over a place went (Wayfinder.View, rendered only by specs: AT-07 I6)',
};
const allowed: Record<string, [string, Why][]> = {
  'web/reader/stage/act.tsx': [['choice', 'row'], ['mode', 'book']],
  'web/reader/stage/choice-row.tsx': [['row', 'row']],
  // The book's mark, and the company's own page kept within reach where the book is not earned (Rail.keep, OR-1685).
  'web/reader/stage/scene-rail.tsx': [['lens', 'lens'], ['explore', 'lens'], ['explore', 'lens'], ['map-mark', 'map']],
  'web/reader/stage/lenses.tsx': [['lens-tile', 'lens']],
  // The lenses folded at rest into one diamond (OR-1084): the rail's lens marks behind one more of the rail's own.
  'web/reader/stage/folded-rail.tsx': [['lenses', 'lens']],
  'web/reader/stage/world-stage.tsx': [['likeness-still', 'lens']],
  'web/reader/board-field.tsx': [['map-nearer', 'map'], ['map-further', 'map'], ['map-here', 'map']],
  'web/reader/route-card.tsx': [['map-unchoose', 'map']],
  'web/reader/map-view.tsx': [['close', 'map']],
  'web/reader/stage/book-stage.tsx': [['back', 'book'], ['country', 'map']],
  // A note's card of your own encyclopedia, which opens its page (Notebook, OR-5141): a row of the frame's menu (the
  // notes' list: SheetMenu.notes), held up as a card.
  'web/reader/sheet.tsx': [['note', 'book']],
  // A card of the arcana opened to its whole painting (CardWhole, OR-8188; the owner, 10 December: "a special
  // interaction you can do to 'zoom' into a tarot card and get a full-screen version of the painting"): the card
  // itself, looked at, read closer; it does nothing in the world.
  'web/reader/card-face.tsx': [['card-whole', 'book']],
  'web/reader/stage/fight-stage.tsx': [['fight-log', 'book']],
  'web/reader/toast.tsx': [['dismiss', 'notice']],
  'web/reader/oracle-mark.tsx': [['oracle', 'developer'], ['oracle-copy', 'developer']],
  'web/reader/game-mark.tsx': [['game-mark', 'way out']],
  // What a talk is left by (TalkAsked.dismiss, the engine's; the owner, 17 December: "it makes sense for there to be an
  // 'x' in the upper-right corner during conversation"; DR-332), where a row of its four had been.
  'web/reader/stage/page-away.tsx': [['page-away', 'way out']],
  // The title's rail (OpeningPages.rail, OR-4850): Options and the encyclopedia, the engine's rows with their own acts,
  // drawn as the owner asked, marks at the corner and never rows.
  'web/reader/title-page.tsx': [['skip', 'before play'], ['title-mark', 'before play']],
  // The encyclopedia's four cards in the frame (BookPages, OR-2514): the engine's rows its hint holds up as cards.
  'web/reader/book-page.tsx': [['book-card', 'before play']],
  'web/reader/campaign-page.tsx': [['back-to-title', 'before play'], ['campaign', 'before play']],
  'web/reader/company-page.tsx': [['back-to-campaigns', 'before play'], ['preset', 'before play'],
    ['alone', 'before play'], ['start', 'before play'], ['campaigns', 'before play']],
  'web/reader/companion-card.tsx': [['change-companion', 'before play']],
  // Its ways out, and the one small arrow that folds the rest of a step's page (CreationStep.fold, OR-13304).
  'web/reader/creation/edge-mark.tsx': [['creation-mark', 'before play']],
  // An ancestry's card, which turns over to its page (OR-1801), and taken by a hold where the engine holds the choice
  // (OR-1975); and the page's two leaves, the pages either side, turned to while it is open (OR-1974): the book's own.
  'web/reader/creation/creation-cards.tsx': [['card', 'before play'], ['book-page', 'book']],
  // A calling's emblem on the wheel (CallingWheel, OR-7190): the engine's card, attended to, read and taken as its row
  // is, before play (it took the place of the calling's figure, OR-2251).
  'web/reader/creation/calling-wheel.tsx': [['emblem', 'before play']],
  // A card of the draw (CreationPresent 'draw', CardDraw, OR-6087): the engine's card dealt, turned over at a press as
  // its row is, and taken by a hold where the engine holds the choice, before play.
  'web/reader/creation/draw-spread.tsx': [['draw-card', 'before play']],
  // The engine's stages of a long act (Stages, OR-2256: creation's), a stage done gone back to from the rail.
  'web/reader/stages-rail.tsx': [['stage', 'before play']],
  'web/reader/stage/wayfinder.tsx': [['way-row', 'unreached']],
  'web/reader/walked-company.tsx': [['walked-as', 'walked']],
  // The Spectrum's (OR-2222): its one row, every engine row drawn by it.
  'web/reader/spectrum/zx-rows.tsx': [['zx-row', 'row']],
  // And the rail's marks in its console line (the title's, OpeningPages.rail, OR-4850; the person lens, RailMarks),
  // never rows.
  'web/reader/spectrum/zx-screen.tsx': [['rail-mark', 'lens'], ['where', 'way out']],
};
// The rows of the one row that are no engine choice of their own, by kind (data.action, else the data's first key),
// file by file: the menu's turns (a page, a focus, out of one, a kind of move opened), a talk's Trade, the map's
// card, creation's and the title's own. A new kind fails here as a new button does above.
const rows: Record<string, string[]> = {
  // How a new game begins: the engine's two rows (FirstChoice), each by its own id (OR-120).
  'web/reader/begin-menu.tsx': ['action'],
  // A companion changed on an authored campaign's company page: the engine's rows (CompanionRows, OR-5144), no select.
  'web/reader/companion-card.tsx': ['companion'],
  'web/reader/creation/composed-row.tsx': ['option'],
  // The ancestry's page's way back to the cards (OR-1801).
  // The row that takes what is read, in the engine's words for it (CreationStep.press, OR-1975): the engine's choice.
  // Setting out, held long (CreationState.made, OR-2228): the engine's last choice of the making.
  'web/reader/creation/set-out.tsx': ['option'],
  'web/reader/map-menu.tsx': ['go-on', 'enter', 'set-out', 'action', 'more-places', 'put-away-map'],
  'web/reader/notices.tsx': ['download'],
  // The encyclopedia's own pages in the frame: the engine's, every row by its own id (BookPages, OR-2514).
  'web/reader/book-page.tsx': ['action'],
  // The serial played out: the engine's two rows (SerialPage, DR-393).
  'web/reader/serial-stage.tsx': ['action'],
  // Options: the engine's page, every row by its own id (OpeningPages.options, OR-382).
  'web/reader/options-page.tsx': ['action'],
  'web/reader/stage/at-hand.tsx': ['pick'],
  // The end of a life: the engine's page, every row by its own id (EndingPage, OR-2416).
  'web/reader/stage/book-stage.tsx': ['action'],
  'web/reader/stage/fight-moves.tsx': ['attack', 'engage', 'panel', 'whom', 'move'],
  'web/reader/stage/glance.tsx': ['choice', 'aim-map', 'choice'],
  'web/reader/stage/lens-focused.tsx': ['defocus', 'lens-page', 'focus'],
  'web/reader/stage/prologue-stage.tsx': ['answer', 'action'],
  'web/reader/stage/talk-stage.tsx': ['action', 'more-talk', 'trade', 'unbought'],
  // The title's rows, the engine's by their ids (OpeningPages.title, OR-382): the ways in, Options and Quit (OR-1072).
  'web/reader/title-page.tsx': ['action'],
};
class Source {
  // The opening tag from `at`, to its `>` outside braces and quotes.
  static tag(src: string, at: number): string {
    let depth = 0, quote = '';
    for (let i = at; i < src.length; i++) {
      const ch = src[i]!;
      if (quote) { if (ch === quote) { quote = ''; } continue; }
      if (ch === '"' || ch === '\'' || ch === '`') { quote = ch; } else if (ch === '{') { depth++; }
      else if (ch === '}') { depth--; } else if (ch === '>' && depth === 0) { return src.slice(at, i); }
    }
    return src.slice(at);
  }
  static tags(src: string, open: string): string[] {
    const out: string[] = [];
    for (let i = src.indexOf(open); i >= 0; i = src.indexOf(open, i + 1)) { out.push(Source.tag(src, i)); }
    return out;
  }
  static button(t: string): string {
    return /data-control="([^"]+)"/.exec(t)?.[1] ?? /data-action="([^"]+)"/.exec(t)?.[1]
      ?? /'data-action': '([^']+)'/.exec(t)?.[1] ?? '(unnamed)';
  }
  static row(t: string): string {
    return /action: '([^']+)'/.exec(t)?.[1] ?? /data=\{\{ (\w+)/.exec(t)?.[1] ?? '(unnamed)';
  }
  // A file's controls: its buttons written out (a row's), and those it draws by the one atom (Pressable, OR-13359),
  // by either door, each named where it stands; the atom's own button is the atom, and names none.
  static controls(src: string, file: string): string[] {
    const own = file.endsWith('/pressable.tsx') ? [] : Source.tags(src, '<button');
    return [...own, ...Source.tags(src, '<Pressable.View'), ...Source.tags(src, '<Pressable.Own')].map(t => Source.button(t));
  }
  static async scan(read: (src: string, file: string) => string[]): Promise<Record<string, string[]>> {
    const out: Record<string, string[]> = {};
    for await (const f of new Glob('web/reader/**/*.tsx').scan('.')) {
      const kinds = read(await Bun.file(f).text(), f);
      if (kinds.length) { out[f] = kinds; }
    }
    return out;
  }
  static sorted(m: Record<string, string[]>): Record<string, string[]> {
    return Object.fromEntries(Object.entries(m).filter(([, v]) => v.length).sort(([a], [b]) => a.localeCompare(b))
      .map(([f, v]) => [f, [...v].sort()]));
  }
}

describe('the page\'s own controls', () => {
  it('are the allowed set, by name, file by file', async () => {
    const drawn = await Source.scan(Source.controls);
    expect(Source.sorted(drawn)).toEqual(Source.sorted(Object.fromEntries(Object.entries(allowed)
      .map(([f, ks]) => [f, ks.map(([k]) => k)]))));
    expect(Object.values(allowed).flat().filter(([, w]) => !why[w])).toEqual([]);
  });
  // 36 with the folded lenses' diamond (OR-1084, the owner's), a lens's instrument; 38 with the oracle's two (OR-1151),
  // a developer's, which no player's game draws; 39 with the company's own page kept within reach, the owner's ask
  // (OR-1685: "minimally we may always want the book available, even if tucked away"), the engine's Rail.keep.
  // 40 with the ancestry's card (the owner, 27 November: \"If anything is a card, it's this\"; OR-1801), an instrument
  // that opens a page and chooses nothing. 41 with the page's leaves (OR-1974, the owner, 28 November: "we should be
  // able to page through the cards without closing them"), the book's own instrument, one kind for its two.
  // 42 with the calling's figure (OR-2251, the owner, 28 November, evening: "simple cards (no borders, just a subtitle
  // with what they are)"), the engine's card drawn without the row's mark. 43 with the stages' rail (OR-2256: "phases
  // need to be distinct from actions you're taking within those phases"), the engine's stages, apart from the menu.
  // 45 with the Spectrum (OR-2222, 29 November): a second rendering of the same rows, its one row and its diamond.
  // 48 with the encyclopedia brought back subtly (OR-2514): the engine's quiet book link on each client's title, and
  // the four cards its page holds up. 50 with the way out of play (OR-4480, the owner, 29 November, night: "resorted to
  // hard-refresh"): the engine's quiet mark, one in each client. 51 with the draw's card (OR-6087, the owner, 1
  // December: "a clean picker"), the engine's card dealt, face down until a press turns it over. 50 with the place's
  // dice toggle gone (OR-2081, 1 December: the dice are the engine's log's). 51 with a card opened whole (OR-8188, the
  // owner, 10 December), the card itself read closer. 50 with the encyclopedia over the game the engine's page of the
  // book (OR-8504), its way back to the place a row of the frame's (OR-8545), not a button of its own.
  // 48 with the book's and your character's marks off the rail, rows of the party's aside (DR-382).
  // 46 with the character sheet read and not pressed (OR-8545, 28 December): a thing carried chosen in the grid and a
  // rule read in place are rows of the frame's menu (SheetMenu).
  // 47 with the × a talk is left by (OR-9744, DR-332), the engine's dismiss, in place of a row on every page of it.
  // 46 with the Spectrum's diamond gone (DR-631).
  // 47 with the company's portraits on a floor that is walked (OR-14421, DR-752; the owner, 1 January: "you can control
  // them/switch to them by their portraits along the right-hand side"), one kind for them all: whose feet one is on.
  it('count no more than they did: 70 in 28 files on 18 November, 53 on the 19th, 35 on the 25th, 47 now', async () => {
    const drawn = await Source.scan(Source.controls);
    expect(Object.values(drawn).flat().length).toBe(47);
  });
  it('make rows of the one row of no kind not named', async () => {
    const drawn = await Source.scan(src => Source.tags(src, '<ChoiceRow.Button').map(t => Source.row(t)));
    expect(Source.sorted(drawn)).toEqual(Source.sorted(rows));
  });
});
