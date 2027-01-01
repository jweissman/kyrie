import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { Glanced } from '../support/glanced';
import { QuestionMenu } from '../../src/frame/question-menu';
import { Act } from '../../web/reader/stage/act';
import { Grave } from '../../src/presentation/grave';
import { Wayfinder } from '../../web/reader/stage/wayfinder';
import type { AppState, ReaderApp } from '../../web/reader/reader-app';

// The page as Go… sees it, with a way chosen.
class Page {
  constructor(public state: AppState) {}
  get menu() { return QuestionMenu.drawn(this.state.frame, 'here', this.state.open); }
  get app(): ReaderApp { return this as unknown as ReaderApp; }
  preview(): string {
    const html = renderToStaticMarkup(createElement(Wayfinder.View, { app: this.app, draw: Act.draw(this.app) }));
    return /<aside class="wf-preview"[\s\S]*?<\/aside>/.exec(html)?.[0] ?? '';
  }
}

// The fresh playtest of 7 November: in the tower's drowned cellar, Go… chose the garrison strongroom, beyond the black
// water in the drift, and its "Go there" did nothing. Two went together, so the water asked first who of them goes
// under first; the one Go had opened that question out of sight. Each of them is a going of its own now, and what
// going risks is said under it when it is chosen once, as anywhere else.
// The unquiet tower's drowned cellar and its flooded drift (OR-7494: kite had drawn a whole country for it).
const cellar = `
  Place cistern "the drowned cellar" is room underground.
  Place strongroom "the garrison strongroom" is room underground.
  Passage drift "the flooded drift" is crawl between cistern and strongroom.
  Company party "You" of 2 at cistern.
  Hazard black_water "Black water" means { Deal (1d6) physical damage to ally unless constitution save against (12). }
  Thing flood "the black water in the drift" on drift {
    State deep dangerous "Black water fills the drift to within a hand of its roof. Whoever goes through goes under.".
    State lined "A line runs through the black water from end to end.".
    Hurts with black_water when deep then lined.
  }
  Goal false.`;
describe('a way that asks who goes first', () => {
  it('is gone by each of the company, by name, from Go…', async () => {
    const t = await Tiny.start(cellar, { horizon: ['probing'], pages: true, party: [{ name: 'Wenna', raceId: 'human', classId: 'cleric' },
      { name: 'Brand', raceId: 'human', classId: 'warrior' }] }), g = Glanced.of(t.session);
    t.campaign.commitWorld(t.world.apply([{ kind: 'retract', call: ModuleWriter.call('unlit', 't__cistern') }]));
    await g.perform('wait');
    const page = new Page({ frame: g.frame(), view: 'here', open: [], cursor: 0, member: '' } as unknown as AppState);
    const way = Wayfinder.ways(page.app).find(x => x.name === 'the garrison strongroom')!;
    const goings = Wayfinder.goings(way);
    // Each a row of the engine's own, said whole (PB-29), a button each, whoever would bear it best the first: a lead
    // takes the first of them, and had sent a mage of five hit points past what could kill her (OR-11675).
    const said = ['Brand goes first', 'you go first'].map(w => expect.stringMatching(new RegExp(`^To the garrison strongroom — risk .+ — ${w}$`)));
    expect(goings.map(x => x.label)).toEqual(said);
    expect(goings.every(x => /^risk\(/.test(x.command ?? ''))).toBe(true);
    page.state = { ...page.state, hovered: way.c.id };
    const buttons = [...page.preview().matchAll(/<button[^>]*wf-go[^>]*>([^<]*)/g)].map(m => m[1]);
    expect(buttons).toEqual(said);
    // Chosen once (the session's, OR-2802: the question says it), the risk is said under it, to be chosen again.
    const armed = { command: goings[0]!.command!, said: Grave.said(goings[0]!)! };
    const question = { ...page.state.frame!.question!, armed };
    page.state = { ...page.state, frame: { ...page.state.frame!, question } };
    expect(Act.asks(goings[0]!)).toBeDefined();
    expect(page.preview()).toContain('Choose it again to do it.');
  });
});
