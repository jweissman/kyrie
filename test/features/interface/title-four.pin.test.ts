import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OpeningPages } from '../../../src/creation/opening-pages';
import { TitlePage } from '../../../web/reader/title-page';

// Feature pins: see test/features/choice/consequence.pin.test.ts. The title's two (the owner's play, 30 November,
// night, OR-4850: "Title still has too many options … New and Continue should be the stars of the show … Quit … safe
// to remove it"; the core four of OR-1072 before it): the engine's title page offers the ways in alone, New Game at the
// top (OR-1683), then Continue only where a life is kept to continue; the arenas, Options and the encyclopedia are its
// rail's marks (a sword, a hammer and a book, where a player's book sits in play), never rows; and Quit is gone from
// the browser, the terminal keeping its own way out. The page draws those and nothing else that can be pressed.
describe('Interface › The title\'s two', () => {
  const kept = { where: 'The lane', when: 'Morning, the first day', seed: 'bakelo' };
  it('offers New Game and Continue, in that order, Continue only with a life to continue', () => {
    expect(OpeningPages.title(kept).rows.map(r => r.label)).toEqual(['New Game', 'Continue']);
    // The keys are on the first: New Game.
    expect([OpeningPages.title(kept).chosen, OpeningPages.title().chosen]).toEqual(['begin', 'begin']);
    expect(OpeningPages.title().rows.map(r => r.label)).toEqual(['New Game']);
    expect(OpeningPages.title({ ...kept, ended: true }).rows.map(r => r.id)).toEqual(['begin']);
    expect(OpeningPages.title({ ...kept, refused: 'no such world' }).rows.map(r => r.id)).toEqual(['begin']);
    // The serial, the arenas (DR-686), Options and the encyclopedia on its rail, by their emblems (DR-393);
    // no Quit anywhere on it.
    expect(OpeningPages.title(kept).rail!.map(r => [r.id, r.glyph, r.act.kind])).toEqual([
      ['serial', 'the_set', 'serial'], ['arenas', 'the_sword', 'read'],
      ['options', 'the_tools', 'options'], ['encyclopedia', 'the_book', 'read']]);
    const all = [...OpeningPages.title(kept).rows, ...OpeningPages.title(kept).rail!];
    expect(all.filter(r => r.act.kind === 'quit')).toEqual([]);
  });
  it('is drawn as those rows and its rail\'s four marks, and nothing else to press', () => {
    for (const saved of [undefined, kept]) {
      const app = { state: { phase: 'title', options: {} }, props: { query: new URLSearchParams('dev') },
        opening: { way: () => undefined, kept: () => saved, quit: () => undefined } } as never;
      const html = renderToStaticMarkup(createElement(TitlePage.View, { app }));
      // The studio's stab's Skip, drawn before the title comes up, is the stab's and goes with it.
      const pressed = [...html.matchAll(/<(?:button|a|input|select)\b[^>]*>/g)]
        .map(m => /data-action="([^"]+)"/.exec(m[0])?.[1] ?? '(unnamed)').filter(id => id !== 'skip');
      expect(pressed).toEqual([...OpeningPages.title(saved).rows.map(r => r.id),
        ...OpeningPages.rail.map(r => r.id)]);
      expect([...html.matchAll(/class="rail-mark title-mark" data-control="title-mark"/g)]).toHaveLength(4);
    }
  });
  it('takes Quit honestly where it is still offered: the game put away, kept, and a way back to the title', () => {
    const closed = OpeningPages.closed(true);
    expect(closed.rows.map(r => r.id)).toEqual(['title']);
    expect(closed.line).toMatch(/kept in this browser/);
    expect(OpeningPages.closed(false).line).not.toMatch(/kept/);
  });
});
