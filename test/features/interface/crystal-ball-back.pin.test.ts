import { describe, expect, it } from 'bun:test';
import { OpeningPages, type BallFrom, type EnginePage, type PageAct } from '../../../src/creation/opening-pages';
import { PageActs } from '../../../web/reader/page-acts';
import { PageBall } from '../../../web/reader/page-ball';
import { BeginMenu } from '../../../web/reader/begin-menu';
import type { ReaderApp } from '../../../web/reader/reader-app';

// Back returns to the page it came from (the owner's play, 5 December, OR-7620: "I got brought back to a different
// [page] after clicking hammer → crystal ball (back then brought me to a page I had never seen)"). The title's hammer
// is Options (OpeningPages.tools); among its saves and reports is the crystal ball, whose Back had always opened the
// game's page.
// Back is the engine's record of the page the ball was opened from, the same for every client.
const settings = { size: 'usual', rolls: 'shown' } as const;
// The engine's pages before play, each reached by an act, the ball's remembering the page it was opened from.
const open = (act: PageAct, at: EnginePage, playing: boolean): EnginePage => {
  switch (act.kind) {
    case 'options': return OpeningPages.options(settings, { paused: playing, ...act.at ? { at: act.at } : {} });
    case 'game': return OpeningPages.game(playing, playing);
    case 'title': return OpeningPages.title();
    case 'ball': return OpeningPages.ball([], playing, undefined, at.id as BallFrom);
    default: throw new Error(`no page for ${act.kind}`);
  }
};
const row = (p: EnginePage, id: string) => [...p.rows, ...p.rail ?? []].find(r => r.id === id)!;
const back = (p: EnginePage) => p.rows.find(r => r.id === 'back' || r.id === 'title')!;
describe('Interface › The crystal ball', () => {
  it('Back returns to the page it came from: walks the hammer, the ball and Back, each Back landing on the page before, never one unseen', () => {
    let at = OpeningPages.title();
    const seen = [at.ask];
    for (const id of ['options', 'options:saves', 'ball']) { at = open(row(at, id).act, at, false); seen.push(at.ask); }
    expect(seen.slice(1)).toEqual(['Options', 'Saves and reports', 'The crystal ball']);
    for (const want of [...seen].reverse().slice(1)) { at = open(back(at).act, at, false); expect(at.ask).toBe(want); }
  });
  it('from the game\'s page, the ball goes back to the game\'s page', () => {
    const game = OpeningPages.game(false, false), ball = open(row(game, 'ball').act, game, false);
    expect(back(ball).act).toEqual({ kind: 'game' });
  });
  it('in the browser, the ball keeps where it was opened from and its Back goes there', async () => {
    const app = { state: { phase: 'options', options: settings }, opening: { kept: () => undefined },
      engine: { request: () => Promise.resolve({ build: { commit: 'c', stamp: 's' }, save: { checkpoint: 1, kept: 1 } }) },
      setState(s: object) { Object.assign((this as unknown as { state: object }).state, s); } } as unknown as
      ReaderApp & { state: { phase: string } };
    // A window's size for the ball's report, put away after: left standing, it had told the next spec of the same
    // process that it was in a browser.
    const g = globalThis as Record<string, unknown>, sized = { innerWidth: 390, innerHeight: 800, devicePixelRatio: 1 };
    const lent = Object.keys(sized).filter(k => !(k in g));
    lent.forEach(k => { g[k] = sized[k as keyof typeof sized]; });
    g.navigator ??= { userAgent: 'test' };
    try {
      PageBall.open(app);
      await new Promise(r => setTimeout(r, 0));
      expect(app.state.phase).toBe('ball');
    } finally { lent.forEach(k => { delete g[k]; }); }
    const page = BeginMenu.page(app);
    PageActs.send(app, back(page).act);
    expect(app.state.phase).toBe('options');
  });
});
