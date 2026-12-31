import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OpeningPages } from '../../../src/creation/opening-pages';
import { Presses } from '../../../src/presentation/press';
import { PageActs } from '../../../web/reader/page-acts';
import { GameMark } from '../../../web/reader/game-mark';
import { ZxKeys, type ZxNow } from '../../../web/reader/spectrum/zx-keys';
import { ZxScreen, type ZxParts } from '../../../web/reader/spectrum/zx-screen';
import { ZxConsole } from '../../../web/reader/spectrum/zx-console';
import type { ReaderApp } from '../../../web/reader/reader-app';

// Feature pins: see test/features/choice/consequence.pin.test.ts. The way out of play (the owner, 29 November, night,
// OR-4480: "I got pretty frustrated not being able to find the options page or 'start a new life' for a character;
// resorted to hard-refresh which we really don't want to train people to do"): the game's own few rows are the engine's
// (OpeningPages.foot: Options and A new life), at the foot of the party's aside since 28 December (DR-382: its page,
// "THE GAME", is gone, and with it Continue, for play is never left), Save and quit in Options, which holds it and the
// crystal ball (OR-11377), A new life held where a life in play would be let go and asked nowhere again; the mark that
// unfolds the aside is the engine's row (OpeningPages.mark), drawn in a corner of play by the painted page with no word
// on it and never one of the four; Escape unfolds it where nothing nearer is open (test/small/party-aside). The
// Spectrum has a page of rows in its place (DR-630: test/small/how-you-stand). The walk in the browser is
// test/way-out-browser (two presses from any page of play, a new life with no reload, the mark inside the window at
// Options' Larger).
const sent: unknown[] = [];
const app = (phase: string, frame?: object) => ({ state: { phase, frame, options: { size: 'usual', rolls: 'shown', render: 'painted' } },
  props: { query: new URLSearchParams() }, setState: (s: object) => { sent.push(s); },
  opening: { anew: (seed?: string, released?: boolean) => { sent.push({ anew: released }); }, kept: () => undefined,
    where: () => ({}) } }) as unknown as ReaderApp;
describe('Interface › The way out of play', () => {
  it('is the engine\'s rows: Options, with Save and quit in it, and A new life held over a life in play', () => {
    const alive = OpeningPages.foot(true), ended = OpeningPages.foot(false);
    expect(alive.map(r => r.label)).toEqual(['Options', 'A new life']);
    expect(alive.map(r => r.act.kind)).toEqual(['options', 'new']);
    const options = OpeningPages.options({ size: 'usual', rolls: 'shown' }, { paused: true });
    expect(options.rows.map(r => r.act.kind)).toEqual(['options', 'ball', 'quit', 'play']);
    // A life in play is let go only by a hold; a life ended loses nothing, and is begun again at a press.
    const anew = (rows: typeof alive) => rows.find(r => r.id === 'anew')!;
    expect(Presses.held(anew(alive).press)).toBe(true);
    expect(anew(alive).act).toEqual({ kind: 'new', letGo: true });
    expect(anew(ended).press).toBeUndefined();
    expect(anew(ended).act).toEqual({ kind: 'new' });
    // Every row says what it does.
    expect(alive.every(r => !!r.say?.trim())).toBe(true);
  });
  it('asks once: a new life let go of by the hold opens how it begins, which asks nothing of it again', () => {
    sent.length = 0;
    PageActs.send(app('play', {}), { kind: 'new', letGo: true });
    PageActs.send(app('play', {}), { kind: 'new' });
    expect(sent).toEqual([{ anew: true }, { anew: undefined }]);
    // How a life begins with nothing kept to let go holds nothing (OpeningPages.begin with no kept game).
    expect(OpeningPages.begin({}).rows.some(r => !!r.press)).toBe(false);
  });
  it('is opened by its quiet mark, the engine\'s row, drawn in play alone and never among the four', () => {
    expect(OpeningPages.mark.act).toEqual({ kind: 'aside' });
    let asked = 0;
    PageActs.send(Object.assign(app('play', {}), { aside: () => { asked++; } }), OpeningPages.mark.act);
    expect(asked).toBe(1);
    const drawn = renderToStaticMarkup(createElement(GameMark.View,
      { app: app('play', { screen: {}, leaf: {} }) }));
    expect(drawn).toContain('class="game-mark" data-control="game-mark" data-action="aside"');
    // No word on it (the owner, 28 December, the third time of asking).
    expect(drawn.replace(/<[^>]*>/g, '')).toBe('');
    expect(drawn).toContain(`aria-label="${OpeningPages.mark.said!.replace('\'', '&#x27;')}"`);
    expect(renderToStaticMarkup(createElement(GameMark.View, { app: app('title') }))).toBe('');
    // The Spectrum has no mark and no aside (DR-630): where one is, at its head, is pressed in play; before it, only
    // read.
    const parts: ZxParts = { kind: 'scene', id: 's', head: ['The yard'], lines: [], rows: [] };
    const zx = (go?: () => void) => renderToStaticMarkup(createElement(ZxConsole.Named.Provider,
      { value: go }, createElement(ZxScreen.View, { parts })));
    expect(zx(() => undefined)).toMatch(/<button[^>]*data-control="where"[^>]*>The yard<\/button>/);
    expect(zx(undefined)).toContain('<h1 class="zx-title" data-slot="header">The yard</h1>');
    expect(zx(() => undefined)).not.toContain('game-mark');
  });
  it('lets Escape pass in the Spectrum where its screen has no way back of its own, to the page\'s', () => {
    const now = (back?: () => void): ZxNow => ({ parts: { kind: 'scene', id: 's', lines: [], rows: [],
      ...back ? { back } : {} }, rows: [], lit: 0, pages: 1, page: 0 });
    const set = { light: () => undefined, arm: () => undefined, say: () => undefined, turn: () => undefined,
      take: () => undefined };
    expect(ZxKeys.key('Escape', now(), set)).toBe(false);
    let backed = false;
    expect(ZxKeys.key('Escape', now(() => { backed = true; }), set)).toBe(true);
    expect(backed).toBe(true);
  });
  it('leaves the keys to an entry of the encyclopedia open over the Spectrum, which Escape puts away', () => {
    let backed = 0, open = true;
    const now: ZxNow = { parts: { kind: 'scene', id: 's', lines: [], rows: [], back: () => { backed++; } }, rows: [],
      lit: 0, pages: 1, page: 0 };
    const keys = new ZxKeys({ current: now }, { light: () => undefined, arm: () => undefined, say: () => undefined,
      turn: () => undefined, take: () => undefined });
    const was = globalThis.document, escape = { key: 'Escape', target: null, preventDefault: () => undefined,
      stopImmediatePropagation: () => undefined } as unknown as KeyboardEvent;
    globalThis.document = { documentElement: { dataset: {} }, querySelector: (q: string) => open && q === '.enc-overlay'
      ? {} : null } as unknown as Document;
    try {
      keys.handleEvent(escape);
      expect(backed).toBe(0);
      open = false;
      keys.handleEvent(escape);
      expect(backed).toBe(1);
    } finally { globalThis.document = was; }
  });
});
