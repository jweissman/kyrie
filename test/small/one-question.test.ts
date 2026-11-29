import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { QuestionAsked } from '../../src/frame/question-asked';
import { Fold } from '../../src/presentation/fold';
import { MenuModel, type View } from '../../src/frame/menu-model';
import { QuestionMenu } from '../../src/frame/question-menu';
import type { Frame } from '../../src/creation/protocol';
import type { ReaderApp } from '../../web/reader/reader-app';
import { PlaceMark } from '../../web/reader/stage/place-mark';
import { AtHand } from '../../web/reader/stage/at-hand';
import { GlanceStage } from '../../web/reader/stage/glance';
import { Wayfinder } from '../../web/reader/stage/wayfinder';
import { ChoiceRow } from '../../web/reader/stage/choice-row';

// One Question on the frame (OR-2803): what a client reads of the resting scene is the question's, the frame's menu
// (Frame.menu) to be retired once nothing reads it. Each slice moves one kind of it into the question: first the
// scene's marks (Question.marks: the place's own, the map's, each row's, each lens's), the same whatever the focus;
// then every way from here (Question.ways, PlaceWays); then the resting scene's menu and the books (Question.resting,
// Question.books), which the page draws as they are (QuestionMenu.drawn), never building its own from the frame.
// Setting-independent: a lane with a tablet to read, a way on and someone to talk to, on the kernel.
const lane = `
  Place lane "the lane" is room at 0, 0 outdoors.
  Place bailey "the bailey" is room at 1, 0 outdoors.
  Passage gate "the gate" is path between lane and bailey.
  Thing tablet "a wax tablet in a wooden case" at lane {
    State shut "A wax tablet in a wooden case lies on the step, its wax scratched in rows.".
    State read "Rows of notches: so many oaks, felled by night.".
    Change read "Read the strokes on the wax tablet" from shut to read.
  }
  Entity oak: fact "Someone was felling the Hall's oak by night.".
  Observe tablet_learned at lane of tablet as reading when state(tablet, read) "The count of oak cut by night." teaches oak.
  Person ostler "the ostler" at lane { Role "ostler, who keeps the gate". }
  Company party "You" of 1 at lane.
  Goal false.`;
const asked = (t: Tiny) => {
  t.look();
  const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as Omit<Frame, 'menu'>);
  return { framed, question: QuestionAsked.settle(t.session, framed) };
};
// A client's app over a frame that has the question alone, no menu: what it draws, it draws from the question.
const app = (frame: Frame) => ({ state: { frame: { ...frame, menu: undefined } },
  props: { query: new URLSearchParams() } }) as unknown as ReaderApp;
describe('one question on the frame', () => {
  it('carries the scene\'s marks whatever the focus, the menu\'s own', async () => {
    const t = await Tiny.start(lane, { horizon: ['probing'] });
    const at = asked(t);
    expect(at.question.marks).toBe(at.framed.menu.marks);
    expect(at.question.marks!.place.length).toBeGreaterThan(0);
    await t.session.perform(`focus:talk:${t.screen.people[0]!.id}`);
    const talking = asked(t);
    expect(talking.question.focus.kind).toBe('talk');
    expect(talking.question.marks).toEqual(at.question.marks!);
  });
  it('carries every way from here whatever the focus, the menu\'s own, and the page\'s Go… reads them there', async () => {
    const t = await Tiny.start(lane, { horizon: ['probing'] });
    const at = asked(t);
    expect(at.question.ways).toBe(at.framed.menu.ways);
    expect(at.question.ways!.map(w => w.to)).toEqual([t.screen.exits[0]!.destination.id]);
    expect(Wayfinder.ways(app({ ...at.framed, question: at.question } as Frame))).toBe(at.question.ways!);
    await t.session.perform(`focus:talk:${t.screen.people[0]!.id}`);
    expect(asked(t).question.ways).toEqual(at.question.ways!);
  });
  it('is what the painted page draws the scene\'s marks from, with no menu on the frame', async () => {
    const t = await Tiny.start(lane, { horizon: ['probing'] });
    const { framed, question } = asked(t), page = app({ ...framed, question } as Frame), marks = question.marks!;
    expect(PlaceMark.facets(page)).toEqual(Fold.mark(marks.place, true)!);
    const read = Object.keys(marks.led).find(id => /tablet#look$/.test(id))!;
    expect(GlanceStage.marked(page, read, true)).toEqual(ChoiceRow.mark(Fold.mark(marks.led[read]!, true)));
    expect(GlanceStage.marked(page, read, true).indicator).toBeDefined();
    const look = framed.menu.choices.filter(c => /#look$/.test(c.id));
    expect(AtHand.leaves(page, { choices: look } as never)).toEqual(look.flatMap(c => marks.rows[c.id] ?? []));
    expect(AtHand.leaves(page, { choices: look } as never).length).toBeGreaterThan(0);
  });
  it('carries the resting scene\'s menu and the books, which the page draws as the frame\'s menu had them', async () => {
    const t = await Tiny.start(lane, { horizon: ['probing'] });
    const at = asked(t), { marks, ways, books, ...resting } = at.framed.menu;
    expect([at.question.marks, at.question.ways]).toEqual([marks, ways]);
    expect(at.question.resting).toEqual(resting);
    expect(at.question.books).toBe(books!);
    const frame = { ...at.framed, question: at.question } as Frame, only = { ...frame, menu: undefined } as never;
    for (const view of ['here', 'pack', 'company'] as View[]) {
      expect(QuestionMenu.drawn(only, view, [])).toEqual(MenuModel.build(frame, view, []));
    }
    const tablet = /^(.+)#look$/.exec(resting.choices.find(c => /tablet#look$/.test(c.id))!.id)![1]!;
    expect(QuestionMenu.drawn(only, 'here', [], { examined: tablet })).toEqual(MenuModel.build(frame, 'here', [],
      { attention: { kind: 'thing', id: tablet } }));
    expect(QuestionMenu.drawn(only, 'here', [], { examined: tablet }).examined?.subject.id).toBe(tablet);
    const who = t.screen.people[0]!.id;
    await t.session.perform(`focus:talk:${who}`);
    const talk = asked(t), talking = { ...talk.framed, question: talk.question } as Frame;
    expect(QuestionMenu.drawn({ ...talking, menu: undefined } as never, 'here', [])).toEqual(MenuModel.build(talking,
      'here', [], { attention: { kind: 'person', id: who } }));
  });
});
