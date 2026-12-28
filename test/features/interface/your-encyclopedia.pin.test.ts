import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Notebook } from '../../../src/frame/notebook';
import { Sheet } from '../../../web/reader/sheet';
import type { Screen } from '../../../src/presentation/screen-types';
import { QuestionMenu } from '../../../src/frame/question-menu';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › Your notes, your encyclopedia (the
// owner's play, 1 December, OR-5141: "Notes is incomprehensible. The first action is 'Follow this' but — follow what?
// There's multiple items on the page … I just started the game; why do I have so many notes anyway? … really they
// should 'be' encyclopedia pages, ie queries over the full running world db that are styled with the encyclopedia's
// equipment"). The engine composes the notes (Notebook) from what the company has learned, as the world holds it: a
// matter for each aim, a person and a place for each whom and where its knowledge names, a word for what names
// neither; held up as the encyclopedia's cards are, each a page a card deep, whose rows each name what they act on.
const debt = 'Fifty coin by market day, owed to Mik, salter at Lowmouth.';
const screen = (over: Partial<Screen> = {}) => ({
  objectives: [debt], deadlines: [], done: [], deeds: [], surfaces: [], map: [{ id: 'saltings', name: 'Mik’s salt-house',
    zone: '', visited: true, here: true }],
  aims: [{ id: 'debt', text: debt, follow: 'follow:debt', places: ['saltings'] },
    { id: 'rats', text: 'Clear the rats from the corn-store, for Bask.', follow: 'follow:rats' }],
  knowledge: [{ text: 'Bask sells salt by the green.', how: 'Bask told you', kind: 'reported',
    about: [{ id: 'bask', name: 'Bask, a corn-factor', kind: 'person' }] },
  { text: 'At the inn at Lowmouth, Cyril, a pedlar, is looking for work.', how: '', kind: 'known' }],
  ...over }) as unknown as Screen;
describe('Interface › Your notes, your encyclopedia', () => {
  it('composes a page for each matter, person and word the company has learned, and no more', () => {
    const notes = Notebook.of(screen());
    expect(notes.hints).toEqual({ theme: 'folio', present: 'cards' });
    expect(notes.groups.map(g => [g.kind, g.notes.map(n => n.title)])).toEqual([
      ['matter', ['Fifty coin by market day', 'Clear the rats from the corn-store']], ['person', ['Bask']],
      ['word', ['At the inn at Lowmouth']]]);
    expect(Notebook.all(notes).find(n => n.id === 'bask')?.facts).toEqual([{ text: 'Bask sells salt by the green.',
      how: 'Bask told you' }]);
    // The line under a title begins with a word, never with the stop its title ended at.
    const dark = Notebook.of(screen({ aims: [{ id: 'light', text: 'Pitch dark. Make a light.', followed: true }] } as never));
    expect(Notebook.all(dark)[0]).toMatchObject({ title: 'Pitch dark', say: 'Make a light.' });
    // A place is titled as a row is, with a capital: "the edge of the old woods" had stood among rows (OR-12891).
    const edge = Notebook.of(screen({ surfaces: ['the_map'], map: [{ id: 'edge', name: 'the edge of the woods' }],
      knowledge: [{ text: 'A path goes in.', about: [{ id: 'edge', name: 'the edge of the woods', kind: 'place' }] }] } as never));
    expect(Notebook.all(edge).find(n => n.id === 'edge')).toMatchObject({ title: 'The edge of the woods',
      rows: [{ label: 'The edge of the woods, on the map' }, Notebook.back] });
    // Nothing learned, nothing set down.
    expect(Notebook.of(screen({ objectives: [], aims: [], knowledge: [] })).groups).toEqual([]);
  });
  it('names what every row acts on: no Follow this, the map only once earned, and each page its way back', () => {
    const rows = (s: Screen) => Notebook.all(Notebook.of(s)).flatMap(n => n.rows.map(r => r.label));
    const all = rows(screen());
    expect(all).not.toContain('Follow this');
    expect(all).toContain('Follow your aim: Fifty coin by market day');
    expect(all).toContain('Follow your aim to clear the rats from the corn-store');
    expect(all.some(l => /on the map/.test(l))).toBe(false);
    expect(rows(screen({ surfaces: ['the_map'] } as never))).toContain('Mik’s salt-house, on the map');
    const followed = Notebook.of(screen({ aims: [{ id: 'debt', text: debt, followed: true }] } as never));
    expect(Notebook.all(followed)[0]!.rows[0]).toMatchObject({ label: 'Following your aim: Fifty coin by market day', shut: true });
    expect(Notebook.all(Notebook.of(screen())).every(n => n.rows.at(-1)?.act.kind === 'back')).toBe(true);
  });
  it('draws them as the encyclopedia\'s cards, with no row of the page\'s own but the book\'s', () => {
    const notes = Notebook.of(screen()), frame = { screen: screen(), question: { books: { notes } } };
    // The heading is read; the cards are the frame's menu's own, each a row of the notes' list (SheetMenu.notes).
    const app = { state: { frame, view: 'journal' }, menu: QuestionMenu.drawn(frame as never, 'journal', []) };
    const read = renderToStaticMarkup(createElement(Sheet.Journal, { app: app as never, frame: frame as never }));
    expect(read).toContain('class="journal notes-book"');
    expect(read).not.toMatch(/<button|<a /);
    const cards = renderToStaticMarkup(createElement(Sheet.Cards, { app: app as never, frame: frame as never }));
    const rows = app.menu.page!.rows.map(r => r.id);
    expect([...cards.matchAll(/data-choice="(note:[^"]*)"/g)].map(m => m[1]!)).toEqual(rows.slice(0, 4));
    expect(rows.slice(4)).toEqual(['sheet:back']);
    const html = read + cards;
    expect(html).not.toMatch(/Follow this|What you know|Told you, not yet seen/);
  });
});
