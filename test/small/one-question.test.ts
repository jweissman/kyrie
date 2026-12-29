import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { QuestionAsked } from '../../src/frame/question-asked';
import { Drawn } from '../support/drawn';
import { QuestionMenu } from '../../src/frame/question-menu';
import { TalkQuestion } from '../../src/frame/talk-question';
import { SheetTree } from '../../src/frame/sheet-tree';
import { Fold } from '../../src/presentation/fold';
import type { Frame } from '../../src/creation/protocol';
import type { ReaderApp } from '../../web/reader/reader-app';
import { PlaceMark } from '../../web/reader/stage/place-mark';
import { AtHand } from '../../web/reader/stage/at-hand';
import { GlanceStage } from '../../web/reader/stage/glance';
import { ChoiceRow } from '../../web/reader/stage/choice-row';
import { Wayfinder } from '../../web/reader/stage/wayfinder';
import { Played } from '../support/played';
import { SheetMenu } from '../../src/frame/sheet-menu';

// One Question on the frame (OR-2803): what a client reads of the resting scene is the question's, the frame carrying
// no menu of its own (Frame.menu retired, and MenuModel.build with it). It was moved a kind a slice: the scene's marks
// (Question.marks: the place's own, the map's, each row's, each lens's), the same whatever the focus; every way from
// here (Question.ways, PlaceWays); the resting scene's menu and the books (Question.resting, Question.books), which a
// client draws as they are (QuestionMenu.drawn), never building its own from the frame.
// Setting-independent: a lane with a tablet to read, a way on and someone to talk to, on the kernel.
const lane = `
  Place lane "the lane" is room outdoors.
  Place bailey "the bailey" is room outdoors.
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
const told = (t: Tiny) => { t.look(); return { screen: t.screen, leaf: t.leaf } as Frame; };
const asked = (t: Tiny) => {
  const frame = told(t), question = QuestionAsked.settle(t.session, frame);
  return { frame: { ...frame, question }, question, menu: MenuTree.of(frame) };
};
// A client's app over a frame: what it draws, it draws from the question.
const app = (frame: Frame) => ({ state: { frame }, props: { query: new URLSearchParams() } }) as unknown as ReaderApp;
describe('one question on the frame', () => {
  it('carries the scene\'s marks whatever the focus, the menu\'s own', async () => {
    const t = await Tiny.start(lane, { horizon: ['conflict', 'probing'] });
    const at = asked(t);
    expect(at.question.marks).toEqual(at.menu.marks);
    expect(at.question.marks!.place.length).toBeGreaterThan(0);
    await Played.perform(t.session, `focus:talk:${t.screen.people[0]!.id}`);
    const talking = asked(t);
    expect(talking.question.focus.kind).toBe('talk');
    expect(talking.question.marks).toEqual(at.question.marks!);
  });
  it('is what the painted page draws the scene\'s marks from', async () => {
    const t = await Tiny.start(lane, { horizon: ['conflict', 'probing'] });
    const { frame, question } = asked(t), page = app(frame), marks = question.marks!;
    expect(PlaceMark.facets(page)).toEqual(Fold.mark(marks.place, true)!);
    const read = Object.keys(marks.led).find(id => /tablet#look$/.test(id))!;
    expect(GlanceStage.marked(page, read, true)).toEqual(ChoiceRow.mark(Fold.mark(marks.led[read]!, true)));
    expect(GlanceStage.marked(page, read, true).indicator).toBeDefined();
    const look = question.resting!.choices.filter(c => /#look$/.test(c.id));
    expect(AtHand.leaves(page, { choices: look } as never)).toEqual(look.flatMap(c => marks.rows[c.id] ?? []));
    expect(AtHand.leaves(page, { choices: look } as never).length).toBeGreaterThan(0);
  });
  it('carries every way from here whatever the focus, the menu\'s own, and the page\'s Go… reads them there', async () => {
    const t = await Tiny.start(lane, { horizon: ['conflict', 'probing'] });
    const at = asked(t);
    expect(at.question.ways).toEqual(at.menu.ways);
    expect(at.question.ways!.map(w => w.to)).toEqual([t.screen.exits[0]!.destination.id]);
    expect(Wayfinder.ways(app(at.frame))).toBe(at.question.ways!);
    await Played.perform(t.session, `focus:talk:${t.screen.people[0]!.id}`);
    expect(asked(t).question.ways).toEqual(at.question.ways!);
  });
  it('carries the resting scene\'s menu and the books, which a client draws as they are', async () => {
    const t = await Tiny.start(lane, { horizon: ['conflict', 'probing'] });
    const at = asked(t), { marks, ways, books, lenses, ...resting } = at.menu, frame = at.frame;
    // Each lens over the place, the question's own (LensQuestion, OR-8098 rule 6), worked out with the menu.
    expect([at.question.marks, at.question.ways, at.question.books, at.question.lenses])
      .toEqual([marks, ways, books, lenses]);
    expect(at.question.resting).toEqual(resting);
    expect(Object.keys(MenuTree.framed(told(t)))).not.toContain('menu');
    expect(QuestionMenu.drawn(frame, 'here', [])).toEqual(MenuTree.opened(resting, []));
    expect(QuestionMenu.drawn(frame, 'pack', [])).toEqual(SheetTree.opened(books!.pack, []));
    const first = t.screen.party[0]!.id;
    // The character, whoever is asked for: the first page of its own menu, over the sections the question carries.
    expect(QuestionMenu.drawn(frame, 'company', [], { member: 'nobody' }).page)
      .toEqual(SheetMenu.character(t.screen, books!.company[first]!.sections, {}, books!.notes)!);
    const tablet = /^(.+)#look$/.exec(resting.choices.find(c => /tablet#look$/.test(c.id))!.id)![1]!;
    expect(Drawn.thing(frame, tablet).at(-1)?.label).toBe('Read the strokes on the wax tablet');
    await Played.perform(t.session, `focus:talk:${t.screen.people[0]!.id}`);
    const talking = asked(t).frame;
    expect(QuestionMenu.drawn(talking, 'here', [])).toEqual(TalkQuestion.menu(talking)!);
    expect(QuestionMenu.drawn(talking, 'here', []).talk?.subject.id).toBe(t.screen.people[0]!.id);
  });
});
