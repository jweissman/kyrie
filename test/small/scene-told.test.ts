import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { QuestionAsked } from '../../src/frame/question-asked';
import type { ToldPart } from '../../src/frame/scene-told';
import { Prologue, type Told } from '../../src/presentation/prologue';
import type { Frame } from '../../src/creation/protocol';
import { Played } from '../support/played';

// What the scene tells is the engine's, composed once and in order (OR-2413): the painted page had ordered what came of
// an act before or after the place, recalled the place by its first sentence, added the dark's note and left out who
// is drawn beside it for itself (Told.Place, Told.Setting, GlanceStage.Rest), and the Spectrum had composed a simpler
// third (ZxPlay.told). The question asks it at the place (Question.told), part by part, and every client draws it as
// it is. Setting-independent: a yard on the kernel.
const yard = `
  Place yard "the mill yard" is room at 0, 0 outdoors.
  Observe beaten at yard when true "The yard is beaten earth, and sacks are stacked by the mill door.".
  Company party "You" of 1 at yard.
  Person bask "Bask" at yard { Role "a corn-factor". Ancestry human. Peaceable. Pronouns he. }
  Thing cart "the miller's cart" at yard { State waiting "The miller's cart is here.". }
  Goal false.`;
const asked = (t: Tiny, frame: Partial<Frame> = {}) =>
  QuestionAsked.settle(t.session, { screen: t.screen, leaf: t.leaf, ...frame } as Frame);
const part = <K extends ToldPart['kind']>(told: ToldPart[] | undefined, kind: K) =>
  told?.find((p): p is Extract<ToldPart, { kind: K }> => p.kind === kind);

describe('what the scene tells', () => {
  it('is asked at the place, the place and who is about it, the roll of who is here left to their likenesses', async () => {
    const t = await Tiny.start(yard, { horizon: ['probing', 'inhabitants'] });
    t.look();
    const told = asked(t).told!, setting = part(told, 'setting')!;
    expect(setting.lines.join(' ')).toContain('The yard is beaten earth');
    expect(t.leaf.roll).toBe('Bask, a corn-factor, is here.');
    expect(setting.presence).toContain('The miller’s cart is here.');
    expect(setting.presence.join(' ')).not.toContain('Bask, a corn-factor');
    expect(setting.look).toBeUndefined();
  });
  it('is asked only at the place: in a talk, none', async () => {
    const t = await Tiny.start(yard, { horizon: ['probing', 'inhabitants'] });
    t.look();
    await Played.perform(t.session, `focus:talk:${t.screen.people[0]!.id}`);
    expect(asked(t).told).toBeUndefined();
  });
  it('leaves out what the opening told, never the first goal, which no page of the opening says (OR-5140)', async () => {
    const t = await Tiny.start(yard, { horizon: ['probing', 'inhabitants'] });
    t.look();
    const place = part(asked(t).told, 'setting')!.lines[0]!, goal = part(asked(t).told, 'goal');
    const told: Told = { title: 'Coming home', beats: ['The letter is in your coat.', place], aim: 'Find the miller.',
      on: Prologue.onward };
    t.session.open(told);
    await Played.perform(t.session, 'focus:opening:1');
    await Played.perform(t.session, 'focus:place');
    expect(t.session.focus).toEqual({ kind: 'place', opened: { beats: told.beats } });
    const after = asked(t).told!;
    // The yard says nothing but the one line the opening told: told again rather than a scene told empty (the lead's
    // ruling on OR-6602; test/small/scene-never-empty holds the rest, a line told less the opening's sentences).
    expect(part(after, 'setting')!.lines).toEqual([place]);
    expect(part(after, 'setting')!.lines).not.toContain(told.beats[0]);
    expect(part(after, 'goal')).toEqual(goal);
    // Gone straight on from the first page (Esc), the same.
    t.session.open({ ...told, title: 'Again' });
    await Played.perform(t.session, 'focus:place');
    expect(t.session.focus).toEqual({ kind: 'place', opened: { beats: told.beats } });
  });
  it('tells what came of an act done where the company stands after the place, the place then only looked about', async () => {
    const t = await Tiny.start(yard, { horizon: ['probing', 'inhabitants'] });
    t.look();
    const row = asked(t).resting!.choices.find(c => c.command === 'wait');
    expect(row).toBeDefined();
    await t.perform(row!.command!);
    const told = asked(t).told!, kinds = told.map(p => p.kind), happened = part(told, 'happened');
    expect(happened).toBeDefined();
    expect(kinds.indexOf('happened')).toBeGreaterThan(kinds.indexOf('setting'));
    expect(happened!.said).toBe(true);
    expect(happened!.lines.every(l => l.kind !== 'roll')).toBe(true);
    expect(t.leaf.glanced?.stayed).toBe(true);
    expect(part(told, 'setting')!.look).toBe(true);
  });
  // Gone on from a fight's page, the place tells what came after the fight: its frame's telling is asked with the fight
  // still on it, so that the page, which goes on from the fight by that frame, has it (the careful reader's cold run of
  // 24 December, OR-9892: the toll-silver's thirty coin and Aled's words, after Morrow yielded, were on no page).
  it('is asked with a fight\'s last frame, and tells what came after the fight, its blows left to its page', async () => {
    const t = await Tiny.start(yard, { horizon: ['probing', 'inhabitants'] });
    t.look();
    const leaf = { ...t.leaf, exchange: { lines: [{ kind: 'fight', text: 'The fight is won over Captain Morrow.' },
      { kind: 'event', text: 'You gain 30 coin.' }], notes: [], tone: 'fight', held: true } } as unknown as Frame['leaf'];
    // Go on uses the outcome frame itself. All rows must already have their short and full labels (OR-10331).
    const rest = asked(t, { leaf }).place;
    expect(rest?.rows.length).toBeGreaterThan(0);
    expect(asked(t, { leaf, combat: {} as Frame['combat'] }).place).toBeUndefined();
    const { told, place } = asked(t, { leaf, combat: { outcome: 'won' } as Frame['combat'] });
    expect(place?.depths).toEqual(rest?.depths);
    expect(place?.rows).toEqual(rest?.rows);
    const happened = part(told, 'happened')!;
    expect(happened.lines.map(l => l.text)).toEqual(['You gain 30 coin.']);
  });
});
