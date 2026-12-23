import { describe, expect, it } from 'bun:test';
import type { MouseEvent } from 'react';
import { EncyclopediaOverlay } from '../web/reader/encyclopedia-overlay';
import type { ReaderApp } from '../web/reader/reader-app';

// An entry opened in play is opened over the game, not followed out of it (the owner's play of 10 November), and
// from the title and Options over them (OR-8653: a window of its own is refused without a word in an app's page).
describe('the encyclopedia, from a game', () => {
  const click = (href: string) => {
    const a = { getAttribute: () => href };
    const target = { closest: (sel: string) => sel.includes('encyclopedia/') ? a : null };
    let stopped = false;
    const e = { target, preventDefault: () => { stopped = true; } } as unknown as MouseEvent;
    return { e, stopped: () => stopped };
  };
  const app = (phase: string) => {
    const set: Record<string, unknown>[] = [];
    const setState = (x: Record<string, unknown>) => set.push(x);
    return { app: { state: { phase }, setState } as unknown as ReaderApp, set };
  };
  // The one encyclopedia's own page, as the link names it (the owner, 14 December: its rail, its front door, its
  // chapters at once), the front door's ?id= taking it to the entry.
  it('opens an entry over the game in play, the encyclopedia\'s own page at it', () => {
    const { app: a, set } = app('play'), c = click('encyclopedia/index.html?id=item-battleaxe&q=Battleaxe');
    EncyclopediaOverlay.caught(a, c.e);
    expect([c.stopped(), set]).toEqual([true, [{ entry: 'encyclopedia/index.html?id=item-battleaxe&q=Battleaxe' }]]);
  });
  it('opens it over the title and Options as well, never in a window of its own', () => {
    const { app: a, set } = app('options'), c = click('encyclopedia/index.html');
    EncyclopediaOverlay.caught(a, c.e);
    expect([c.stopped(), set]).toEqual([true, [{ entry: 'encyclopedia/index.html' }]]);
  });
});
