import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RailMarks, type Framed } from '../../src/frame/rail-marks';
import type { Rail } from '../../src/presentation/glance-types';
import type { ReaderApp } from '../../web/reader/reader-app';
import { SceneRail } from '../../web/reader/stage/scene-rail';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { QuestionMenu } from '../../src/frame/question-menu';
import type { Frame } from '../../src/creation/protocol';

// One lens on at a time (OR-9216; the owner, 21 December: "multiple lenses can be selected at once"). The person lens
// is on while its page is the place's question (PlaceAsked.self.on); a lens the page holds open over the scene (Look,
// Wait, Talk, the compass's places) takes no time and changes no world, and while it is open it is the one on, the
// person lens's page under it. The rail as the engine lists it says which (RailMarks.of, every client alike), and the
// page draws its marks pressed by that alone: Yourself had stayed pressed with Look open over its page. Yourself is
// the party's aside's since 28 December (DR-382), and on there by the same rule (RailMarks.asided).
const rail: Rail = { fold: 'folded', lenses: ['look', 'wait'], tools: ['compass', 'book'], diamond: [], unfolded: false,
  drawn: false };
const self = { id: 'place:self', label: 'Yourself', tone: 'company', command: 'focus:page:0', on: true };
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place lane "the lane" is room at 1, 0 outdoors.
  Passage gate "the gate" is path between yard and lane.
  Company party "You" of 1 at yard.
  Thing cart "a cart" at yard { State laden "A cart stands laden.". State empty "The cart is empty.".
    Change unload "Unload the cart" from laden to empty. }
  Goal false.`;
const framed = {
  screen: { surfaces: ['lens_look', 'lens_wait'], people: [], things: [], exits: [], place: { id: 'yard' } },
  leaf: { glance: { rail } }, question: { focus: { kind: 'place' }, place: { marks: {}, rows: [], self } } };
// The page's rail drawn over a tiny world's own frame and menu, the person lens's page the question's.
const buttons = async (exploring?: string, world = yard) => {
  const t = await Tiny.start(world, { horizon: ['probing'] });
  const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
  const place = frame.question?.place;
  if (place) { place.self = { ...self, tone: 'company' }; }
  frame.leaf.glance = { ...frame.leaf.glance!, rail };
  const menu = QuestionMenu.drawn(frame, 'here', []);
  const app = { state: { frame, open: [], exploring, keyed: false, cursor: 0 }, menu,
    props: { query: new URLSearchParams() }, setState: () => undefined, choose: () => undefined,
    hover: () => undefined, explore: () => undefined, show: () => undefined } as unknown as ReaderApp;
  const html = renderToStaticMarkup(createElement(SceneRail.View, { app }));
  return [...html.matchAll(/<button[^>]*>/g)].map(m => m[0]);
};
// The marks pressed: the diamond is no lens, and unfolds the lenses it holds while one of them is open.
const pressed = async (exploring?: string) => {
  return (await buttons(exploring)).filter(b => !/data-action="lenses"/.test(b))
    .filter(b => /class="[^"]*\bpressed\b/.test(b) || /aria-expanded="true"/.test(b) || /aria-pressed="true"/.test(b))
    .map(b => /data-part="(\w+)"/.exec(b)?.[1] ?? '?');
};
describe('one lens on at a time', () => {
  it('is the lens open over the scene, else the person lens while its page is the question\'s', () => {
    const f = framed as unknown as Framed;
    expect(RailMarks.on(RailMarks.of(f))).toBeUndefined();
    expect(RailMarks.asided(f).find(m => m.on)?.part).toBe('person');
    for (const open of ['look', 'wait', 'go'] as const) {
      const list = RailMarks.of(f, { open });
      expect(list.marks.filter(m => m.on).map(m => m.part)).toEqual([open === 'go' ? 'compass' : open]);
      expect(RailMarks.asided(f, open).filter(m => m.on)).toEqual([]);
    }
  });
  it('draws one mark pressed on the page, whichever is open', async () => {
    expect(await pressed()).toEqual([]);
    expect(await pressed('look')).toEqual(['look']);
    expect(await pressed('wait')).toEqual(['wait']);
  });
  // Each mark's hover names the kind of thing it marks (OR-8537), as the engine lists it (RailMarks.hover), in the
  // page's own words under it (rest.css: data-names), never the browser's hover text (test/small/no-hover-text).
  it('names on a hover the kind of thing each mark marks', async () => {
    const marks = (await buttons()).filter(b => !/data-action="lenses"/.test(b));
    expect(marks.map(b => /data-names="([^"]*)"/.exec(b)?.[1])).toEqual(['Look: things here', 'Wait: time and rest',
      'The compass: places and the ways to them']);
  });
  // The mark of a lens that is on puts it away, though nothing is left to do under it (Low Water's gauge read, the
  // nightly of 28 December: Look stood open and its mark shut).
  it('is put away by its mark even where nothing is left for it to show', async () => {
    const bare = yard.replace(/ {2}Thing cart[^}]*}/, '');
    for (const on of [undefined, 'look']) {
      const look = (await buttons(on, bare)).find(b => /data-part="look"/.test(b));
      expect([on, /\sdisabled/.test(look ?? '')]).toEqual([on, !on]);
    }
  });
});
