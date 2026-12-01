import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OpeningPages } from '../../../src/creation/opening-pages';
import { Presses } from '../../../src/presentation/press';
import { PageActs } from '../../../web/reader/page-acts';
import { GameMark } from '../../../web/reader/game-mark';
import { BeginMenu } from '../../../web/reader/begin-menu';
import { ZxKeys, type ZxNow } from '../../../web/reader/spectrum/zx-keys';
import { ZxScreen, type ZxParts } from '../../../web/reader/spectrum/zx-screen';
import { ZxConsole } from '../../../web/reader/spectrum/zx-console';
import type { ReaderApp } from '../../../web/reader/reader-app';

// Feature pins: see test/features/choice/consequence.pin.test.ts. The way out of play (the owner, 29 November, night,
// OR-4480: "I got pretty frustrated not being able to find the options page or 'start a new life' for a character;
// resorted to hard-refresh which we really don't want to train people to do"): the game's own page is the engine's
// (OpeningPages.game: Continue, Options, A new life, Save and quit), A new life held where a life in play would be let
// go and asked nowhere again; its quiet mark is the engine's row (OpeningPages.mark), drawn in a corner of play by
// both clients and never one of the four; Escape opens it where nothing nearer is open, in both clients. The walk in
// the browser is test/way-out-browser (two presses from any page of play, a new life with no reload, the mark inside
// the window at Options' Larger).
const sent: unknown[] = [];
const app = (phase: string, frame?: object) => ({ state: { phase, frame, options: { size: 'usual', rolls: 'shown' } },
  props: { query: new URLSearchParams() }, setState: (s: object) => { sent.push(s); },
  opening: { anew: (seed?: string, released?: boolean) => { sent.push({ anew: released }); }, kept: () => undefined,
    where: () => ({}) } }) as unknown as ReaderApp;
describe('Interface › The way out of play', () => {
  it('is the engine\'s page: Continue, Options, A new life held over a life in play, Save and quit', () => {
    const alive = OpeningPages.game(true), ended = OpeningPages.game(false);
    // The crystal ball among them since 30 November (OR-1151, the owner: "enable a crystal ball on every platform").
    expect(alive.rows.map(r => r.label)).toEqual(['Continue', 'Options', 'A new life', 'The crystal ball',
      'Save and quit']);
    expect(alive.rows.map(r => r.act.kind)).toEqual(['play', 'options', 'new', 'ball', 'quit']);
    expect(alive.chosen).toBe('play');
    // A life in play is let go only by a hold; a life ended loses nothing, and is begun again at a press.
    const anew = (page: typeof alive) => page.rows.find(r => r.id === 'anew')!;
    expect(Presses.held(anew(alive).press)).toBe(true);
    expect(anew(alive).act).toEqual({ kind: 'new', letGo: true });
    expect(anew(ended).press).toBeUndefined();
    expect(anew(ended).act).toEqual({ kind: 'new' });
    // Every row says what it does.
    expect(alive.rows.every(r => !!r.say?.trim())).toBe(true);
    expect(OpeningPages.says(alive)).toBe(true);
  });
  it('asks once: a new life let go of by the hold opens how it begins, which asks nothing of it again', () => {
    sent.length = 0;
    PageActs.send(app('game', {}), { kind: 'new', letGo: true });
    PageActs.send(app('game', {}), { kind: 'new' });
    expect(sent).toEqual([{ anew: true }, { anew: undefined }]);
    // How a life begins with nothing kept to let go holds nothing (OpeningPages.begin with no kept game).
    expect(OpeningPages.begin({}).rows.some(r => !!r.press)).toBe(false);
  });
  it('is opened by its quiet mark, the engine\'s row, drawn in play alone and never among the four', () => {
    expect(OpeningPages.mark.act).toEqual({ kind: 'game' });
    sent.length = 0;
    PageActs.send(app('play', {}), OpeningPages.mark.act);
    expect(sent).toEqual([{ phase: 'game', help: false }]);
    const drawn = renderToStaticMarkup(createElement(GameMark.View, { app: app('play', {}) }));
    expect(drawn).toContain('class="game-mark" data-control="game-mark" data-action="game"');
    expect(drawn).toContain(`aria-label="${OpeningPages.mark.said}"`);
    expect(renderToStaticMarkup(createElement(GameMark.View, { app: app('title') }))).toBe('');
    // The page draws the engine's page: its rows and nothing else.
    expect(BeginMenu.page(app('game', {})).id).toBe('game');
    // The Spectrum draws it in its console line where play provides it, by the diamond; before play, nothing.
    const parts: ZxParts = { kind: 'scene', id: 's', lines: [], rows: [] };
    const zx = (mark?: { label: string; go: () => void }) => renderToStaticMarkup(createElement(ZxConsole.Game.Provider,
      { value: mark }, createElement(ZxScreen.View, { parts })));
    expect(zx({ label: 'Game', go: () => undefined })).toContain('data-control="game-mark" data-action="game"');
    expect(zx(undefined)).not.toContain('game-mark');
  });
  it('lets Escape pass in the Spectrum where its screen has no way back of its own, to the page\'s (the game\'s page)', () => {
    const now = (back?: () => void): ZxNow => ({ parts: { kind: 'scene', id: 's', lines: [], rows: [],
      ...back ? { back } : {} }, rows: [], lit: 0, pages: 1, page: 0 });
    const set = { light: () => undefined, arm: () => undefined, say: () => undefined, turn: () => undefined,
      take: () => undefined };
    expect(ZxKeys.key('Escape', now(), set)).toBe(false);
    let backed = false;
    expect(ZxKeys.key('Escape', now(() => { backed = true; }), set)).toBe(true);
    expect(backed).toBe(true);
  });
});
