import { describe, expect, it } from 'bun:test';
import { OpeningPages, type EnginePage, type PageAct } from '../../../src/creation/opening-pages';
import { PageActs } from '../../../web/reader/page-acts';
import { PageBall } from '../../../web/reader/page-ball';
import { BeginMenu } from '../../../web/reader/begin-menu';
import { OptionsPage } from '../../../web/reader/options-page';
import type { ReaderApp } from '../../../web/reader/reader-app';

// Back returns to the page it came from (the owner's play, 5 December, OR-7620: "I got brought back to a different
// [page] after clicking hammer → crystal ball (back then brought me to a page I had never seen)"). The title's hammer
// was Options (OpeningPages.tools), which held the crystal ball, whose Back had always opened the game's page. The ball
// is in Options again since 25 December (OR-11377), on its first page alone, and its Back is to it; Options' own pages
// go back a page at a time, and out to the page Options was opened over: play, or a life being made, as it stood.
const settings = { size: 'usual', rolls: 'shown' } as const;
// The engine's pages before play, each reached by an act.
const open = (act: PageAct, playing: boolean): EnginePage => {
  switch (act.kind) {
    case 'options': return OpeningPages.options(settings, { paused: playing, ...act.at ? { at: act.at } : {} });
    case 'title': return OpeningPages.title();
    case 'ball': return OpeningPages.ball([], playing);
    default: throw new Error(`no page for ${act.kind}`);
  }
};
const row = (p: EnginePage, id: string) => [...p.rows, ...p.rail ?? []].find(r => r.id === id)!;
const back = (p: EnginePage) => p.rows.find(r => r.id === 'back' || r.id === 'title')!;
describe('Interface › The crystal ball', () => {
  it('Back returns to the page it came from: walks the hammer, a part of Options and Back, each Back landing on the page before, never one unseen', () => {
    let at = OpeningPages.title();
    const seen = [at.ask];
    for (const id of ['options', 'options:settings', 'options:page']) { at = open(row(at, id).act, false); seen.push(at.ask); }
    expect(seen.slice(1)).toEqual(['Options', 'Settings', 'Page']);
    for (const want of [...seen].reverse().slice(1)) { at = open(back(at).act, false); expect(at.ask).toBe(want); }
  });
  it('from Options, the ball goes back to Options, over a game or before one', () => {
    for (const playing of [true, false]) {
      const options = open({ kind: 'options' }, playing), ball = open(row(options, 'ball').act, playing);
      expect(open(back(ball).act, playing)).toEqual(options);
    }
  });
  it('in the browser, the ball\'s Back is to Options, and Options\' to the page it was opened over', async () => {
    const app = { state: { phase: 'begin', options: settings }, opening: { kept: () => undefined },
      props: { query: new URLSearchParams() },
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
      PageActs.send(app, { kind: 'options' });
      PageBall.open(app);
      await new Promise(r => setTimeout(r, 0));
      expect(app.state.phase).toBe('ball');
    } finally { lent.forEach(k => { delete g[k]; }); }
    const page = BeginMenu.page(app);
    PageActs.send(app, back(page).act);
    expect(app.state.phase).toBe('options');
    PageActs.send(app, back(OptionsPage.page(app)).act);
    expect(app.state.phase).toBe('begin');
  });
});
