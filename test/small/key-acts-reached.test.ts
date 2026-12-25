import { describe, expect, it } from 'bun:test';
import { MenuTree } from '../../src/frame/menu-tree';
import type { Frame } from '../../src/creation/protocol';
import { GlanceStage } from '../../web/reader/stage/glance';
import type { ReaderApp } from '../../web/reader/reader-app';
import { Tiny } from '../support/tiny';
import { Terminal } from '../../src/cli/terminal';
import { TerminalScene } from '../../src/cli/terminal-scene';
import { QuestionAsked } from '../../src/frame/question-asked';
import { ScreenModel } from '../../src/ui/screen-model';

// Key acts not a lens deep, and the places in the scene (AP-07: slip past the hobs, the Gaffer's ledge, a found box,
// the nest, all under a lens; places only in Go… and not in the scene; re-checked 28 November, after the one menu,
// OR-1490, and no lens until earned, OR-1491). A first-level company has earned no lens, so nothing it can do waits
// under one: the place's ways stand among the engine's four, and every act at hand (the cart's, the hatch's two) is
// on a page of the place's one menu. And the page draws a thing that holds one act as that act, in its own words, not
// the thing's name (MT-18): the cart is "Lead the horse while he heaves". So does the engine's question, by the act's
// words and its command, so that every client reading it (the terminal, the runner, the Spectrum) says and does it
// alike (OR-2080: it had listed the cart by its name, the act a press under it).
const lane = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place lane "the lane" is room at 0, 1 outdoors.
  Passage gate "the yard gate" is path between yard and lane.
  Thing cart "the cart" at yard { State stuck "A cart, its wheel in the ditch.". State free "A cart, on the road.".
    Change heave "Lead the horse while he heaves" from stuck to free. }
  Thing hatch "a hatch" at yard { State down "A hatch, down.". State up "A hatch, up.". State fast "A hatch, made fast.".
    Change lift "Lift the hatch" from down to up. Change bar "Bar the hatch" from down to fast. }
  Company party "You" of 1 at yard.`;
const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level: 1, backgroundId: 'soldier' }];

describe('the key acts of a place, with no lens earned', () => {
  it('stand on the one menu\'s pages, the ways among the four', async () => {
    const t = await Tiny.start(lane, { pages: true, party, horizon: ['probing'] });
    expect(t.screen.surfaces).toEqual([]);
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const first = MenuTree.question(framed, { kind: 'place', page: 0 })!.place!;
    expect(first.rows.slice(0, first.promoted).map(r => r.command)).toContain('go(t__gate,t__lane)');
    const pages = Array.from({ length: first.page.of }, (_, n) =>
      MenuTree.question(framed, { kind: 'place', page: n })!.place!.rows).flat();
    // Each act of each thing at hand is a row of the menu (OR-11130).
    expect(pages.map(r => r.label)).toEqual(expect.arrayContaining(['The cart: lead the horse while he heaves',
      'Lift the hatch', 'Bar the hatch']));
    const acts = framed.question!.resting!.scene.subjects.flatMap(s => s.choices).flatMap(c => [c, ...c.children ?? []])
      .map(c => c.label);
    expect(acts).toEqual(expect.arrayContaining(['Lead the horse while he heaves', 'Lift the hatch', 'Bar the hatch']));
  });
  it('draws a thing that holds one act as that act, in its words, on the page', async () => {
    const t = await Tiny.start(lane, { pages: true, party, horizon: ['probing'] });
    const app = { state: { frame: { leaf: t.leaf, screen: t.screen } } } as unknown as ReaderApp;
    const four = GlanceStage.offered(app)!.map(a => a.label);
    expect(four).toContain('The cart: lead the horse while he heaves');
    expect(four).not.toContain('the cart');
  });
  it('asks a thing that holds one act as that act, by its words and command, and the terminal lists it so', async () => {
    const t = await Tiny.start(lane, { pages: true, party, horizon: ['probing'] });
    const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
    const four = MenuTree.question(framed, { kind: 'place', page: 0 })!.place!;
    const cart = four.rows.slice(0, four.promoted).find(r => r.id === 't__cart#look')!;
    expect([cart.label, cart.command]).toEqual(['The cart: lead the horse while he heaves', 'change_thing(t__cart_heave)']);
    const c = t.campaign, screen = ScreenModel.build(c), leaf = new TerminalScene().leaf(c, screen);
    const question = QuestionAsked.settle(t.session, MenuTree.framed({ screen, leaf } as unknown as Frame));
    const first = Terminal.foreground(t.session, leaf.glance, screen, { question }).first.map(l => l.name);
    expect(first).toContain('Lead the horse while he heaves');
    expect(first).not.toContain('the cart');
  });
});
