import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OpeningPages, type EnginePage } from '../../../src/creation/opening-pages';
import { CreationFlow } from '../../../src/creation/creation-flow';
import type { Setting } from '../../../src/creation/protocol';
import { Prologue } from '../../../src/presentation/prologue';
import { TerminalPlay } from '../../../src/cli/terminal-play';
import { TerminalCreation } from '../../../src/cli/terminal-creation';
import { Creation } from '../../../web/engine/creation';
import { TitlePage } from '../../../web/reader/title-page';
import { LoadingPage } from '../../../web/reader/loading-page';
import { PrologueStage } from '../../../web/reader/stage/prologue-stage';
import { OpeningQuestion } from '../../../src/frame/opening-question';
import type { ReaderApp } from '../../../web/reader/reader-app';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The beginning says how to go on (OR-2104,
// the owner's play of 28 November: "We can't have a page that doesn't tell you what to do. If it's a forced wait, say
// that. If it's 'touch/tap anywhere' or 'press any key' fine but we need to say that. It seems like it's a menu option
// being elided"). A census of the beginning's pages, the engine's and as each client draws them: the title, New Game,
// Quit's page, Options, every step of creation, the wait while the world is made, and each page of the opening. Each
// draws a row to take, or says in words that it waits. The page that had said nothing was the opening's first page
// shown while the world was made under it (LoadingPage): its way on now stands there, waiting, and the page says it
// waits; the terminal says it too.
const kept = { where: 'The lane', when: 'Morning, the first day', seed: 'bakelo' };
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const setting: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' },
  origins: [{ id: 'debt', title: 'A debt', choice: 'You owe money' }], names,
  party: [Creation.protagonist('human', 'flow', names)] };
const app = (state: Record<string, unknown>) => ({ state: { options: { size: 'usual', rolls: 'shown' }, party: [], ...state },
  props: { query: new URLSearchParams() }, opening: { way: () => undefined, kept: () => kept, beginAs: () => undefined,
    where: () => ({ kept: kept.seed }), apart: () => true, origin: () => state.origin as string | undefined } }) as
  unknown as ReaderApp;
const rows = (html: string) => [...html.matchAll(/data-action="([\w-]+)"/g)].map(m => m[1]);
describe('Interface › The beginning says how to go on', () => {
  it('asks every page of the beginning with a row, or says that it waits', () => {
    const pages: EnginePage[] = [OpeningPages.title(), OpeningPages.title(kept), OpeningPages.begin(),
      OpeningPages.begin({ kept: kept.seed }), OpeningPages.closed(true), OpeningPages.closed(false),
      OpeningPages.options({ size: 'usual', rolls: 'shown' }), OpeningPages.options({ size: 'usual', rolls: 'shown' }, { paused: true }),
      OpeningPages.waiting(), OpeningPages.waiting('Drawing the world')];
    expect(pages.filter(p => !OpeningPages.says(p)).map(p => p.id)).toEqual([]);
    // The wait says it waits, and its way on stands under it.
    const waiting = OpeningPages.waiting();
    expect(waiting.waits).toMatch(/^Wait/);
    expect(waiting.rows.map(r => r.label)).toEqual([Prologue.onward.label]);
    // Every step of the making has its cards, or a name to write.
    const steps = new CreationFlow(setting, Creation.catalog()).steps();
    expect(steps.length).toBeGreaterThan(3);
    expect(steps.filter(x => !x.cards.length && x.write === undefined).map(x => x.id)).toEqual([]);
  });
  it('draws them so on the page: the title\'s rows, and the wait\'s row and words', () => {
    for (const phase of ['title', 'begin', 'closed']) {
      expect(rows(renderToStaticMarkup(createElement(TitlePage.View, { app: app({ phase }) }))).length)
        .toBeGreaterThan(0);
    }
    const setting = { pitch: { heading: '', text: '' }, origins: [{ id: 'debt', opening: { title: 'Coming home', beats: ['The road is long.'] } }] };
    const opening = renderToStaticMarkup(createElement(LoadingPage.View, { app: app({ phase: 'loading',
      leaving: true, approach: 'way', setting, origin: 'debt' }) }));
    expect(opening).toContain('The road is long.');
    expect(opening).toMatch(/data-action="go-on"[^>]*disabled/);
    expect(opening).toContain(OpeningPages.waits);
    const plain = renderToStaticMarkup(createElement(LoadingPage.View, { app: app({ phase: 'loading', leaving: true,
      stage: 'Drawing the world' }) }));
    expect(plain).toContain(OpeningPages.waits);
  });
  it('draws each page of the opening with its way on, or the answers to whoever is met', () => {
    const told = { title: 'Coming home', beats: ['Why you came.', 'The town comes into sight.'], on: Prologue.onward,
      meeting: { who: 'w', name: 'The wagoner', text: 'A cart is in the ditch.', choices: [
        { label: 'Help him', command: 'help' }, { label: 'Go on by', command: 'pass' }] } };
    // Each page as the engine asks it (OpeningQuestion, OR-2412): the two beats, the meeting, what came of it.
    for (const at of [0, 1, 2, 3]) {
      const focus = { kind: 'opening' as const, told, page: Math.min(at, 2), ...at === 3 ? { answered: true } : {} };
      const frame = { screen: { dark: true, objectives: [], place: { id: 'p' } }, leaf: {},
        question: { focus, opening: OpeningQuestion.of(focus) } };
      const html = renderToStaticMarkup(createElement(PrologueStage.View, { app: app({ phase: 'play', frame, seed: 's0',
        setting: { terrain: 'forest' } }) }));
      expect(rows(html).filter(r => r === 'go-on' || r === 'beat' || r === 'answer').length).toBeGreaterThan(0);
    }
  });
  it('is asked so in the terminal: the title\'s rows numbered, and the wait said', async () => {
    const said: string[] = [], answers = ['1'];
    const input = { ask: async () => answers.shift() ?? null, close: () => undefined };
    const say = (line: string) => { said.push(line); };
    await TerminalPlay.way(TerminalPlay.page(OpeningPages.title(kept)), new TerminalCreation(input, say));
    expect(said.filter(l => /^ {2}\d\. /.test(l)).length).toBe(OpeningPages.title(kept).rows.length + 1);
    const waited: string[] = [];
    TerminalPlay.waiting(l => waited.push(l));
    expect(waited).toEqual([OpeningPages.waits]);
  });
});
