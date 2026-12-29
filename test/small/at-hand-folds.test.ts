import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { Glanced } from '../support/glanced';
import { AskedRows } from '../support/asked-rows';
import { Drawn } from '../support/drawn';
import { QuestionMenu } from '../../src/frame/question-menu';
import { AtHand } from '../../web/reader/stage/at-hand';
import { Act } from '../../web/reader/stage/act';
import { Explorer } from '../../web/reader/stage/explorer';
import type { AppState, ReaderApp } from '../../web/reader/reader-app';

// The page as Look… sees it: its state, changed as setState would, and its menu made from what is open.
class Page {
  constructor(public state: AppState) {}
  get menu() { return QuestionMenu.drawn(this.state.frame, 'here', this.state.open); }
  setState(patch: Partial<AppState>) { this.state = { ...this.state, ...patch }; }
  get app(): ReaderApp { return this as unknown as ReaderApp; }
  // What the pane opened under Look… shows: its heading, and its acts.
  pane(): string {
    return renderToStaticMarkup(createElement(AtHand.View, { app: this.app, draw: Act.draw(this.app) }));
  }
}

// The fresh playtest of 7 November: under Look…, a rotted pack offered "Put in" and "Examine", and either, chosen, put
// the pack's pane away for the first thing at hand's (a torch's), with none of its acts open, so that nothing seemed
// to happen. A fold opened in a thing's pane opens there, and the pane stays the thing's. The deep's old camp, its
// rotted pack beside a torch (OR-7494: a1's halls had drawn a whole country for it).
const camp = `
  Place well "the well-room" is room indoors.
  Company party "You" of 1 at well.
  Item well_torch "a torch" is torch at well.
  Thing pack "a rotted pack" at well {
    Holds.
    State lying "A pack lies against the wall where its owner left it, the straps rotted through.".
  }
  Goal false.`;
describe('a thing at hand', () => {
  it('offers its acts in its own pane, each a row: what to put in a rotted pack, and how to examine it', async () => {
    const t = await Tiny.start(camp);
    const page = new Page({ frame: Glanced.of(t.session).frame(), view: 'here', open: [], cursor: 0, member: '' } as never);
    Object.assign(page.app, { engine: { request: () => Promise.resolve(undefined) } });
    Explorer.open(page.app, 'look');
    const pack = AtHand.of(page.app).find(h => h.name === 'a rotted pack')!;
    expect(AtHand.of(page.app)[0]!.name).not.toBe('a rotted pack');
    AtHand.pick(page.app, pack);
    // Since only a fight, a store and creation unfold (PB-29), neither is a fold. And since a thing's acts are its own
    // question's (one flat level outside a fight, OR-1295, OR-8669), the pane stays the pack's, with its words, and
    // each act is a row of what the pack asks in place of the four, in whole words, none with rows of its own.
    const acts = AtHand.of(page.app).find(h => h.id === pack.id)!.choices;
    expect(acts.filter(k => k.children?.length)).toEqual([]);
    expect(/<h3>(.*?)<\/h3>/.exec(page.pane())?.[1]).toBe('A rotted pack');
    // What is put in it is asked for by one row of those (BoxRow).
    const own = AskedRows.all(page.state.frame!, Drawn.thing(page.state.frame!, pack.id));
    expect(own.filter(k => k.children?.length)).toEqual([]);
    expect(['Put a battleaxe in a rotted pack', 'Prod it with the pole'].map(l => own.some(k => k.label.startsWith(l))))
      .toEqual([true, true]);
  });
});
