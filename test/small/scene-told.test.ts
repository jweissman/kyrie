import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { QuestionAsked } from '../../src/frame/question-asked';
import type { ToldPart } from '../../src/frame/scene-told';
import { Prologue, type Told } from '../../src/presentation/prologue';
import type { Frame } from '../../src/creation/protocol';
import { Played } from '../support/played';
import { ZxPlay } from '../../web/reader/spectrum/zx-play';
import { GlanceStage } from '../../web/reader/stage/glance';
import { renderToStaticMarkup } from 'react-dom/server';

// What the scene tells is the engine's, composed once and in order (OR-2413): the painted page had ordered what came of
// an act before or after the place, recalled the place by its first sentence, added the dark's note and left out who
// is drawn beside it for itself (Told.Place, Told.Setting, GlanceStage.Rest), and the Spectrum had composed a simpler
// third (ZxPlay.told). The question asks it at the place (Question.told), part by part, and every client draws it as
// it is. Setting-independent: a yard on the kernel.
const yard = `
  Place yard "the mill yard" is room outdoors.
  Observe beaten at yard when true "The yard is beaten earth, and sacks are stacked by the mill door.".
  Company party "You" of 1 at yard.
  Person bask "Bask" at yard { Role "a corn-factor". Ancestry human. Peaceable. Pronouns he. }
  Topic bask_corn with bask "Ask Bask about the corn" when at(actor, yard) once { Says "'Dear,' says Bask.". }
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
  // Come home, the keeper with something to ask was told to be here twice over, in the same words, one paragraph above
  // the other (returner-v3-1, P131 and P233; OR-12345).
  it('names nobody twice: whoever is told of first is left out of the roll beside it', async () => {
    const t = await Tiny.start(yard, { horizon: ['probing', 'inhabitants'] });
    t.look();
    const leaf = { ...t.leaf, roll: 'Bask, a corn-factor, is here. Wynn, a carter, is here.' };
    const glance = { ...leaf.glance!, life: { text: 'Bask, a corn-factor, is here.', subject: 't__bask' } };
    const roll = (l: Partial<typeof leaf>) => part(asked(t, { leaf: { ...leaf, ...l } }).told, 'setting')!.roll;
    expect(roll({ glance })).toBe('Wynn, a carter, is here.');
    expect(roll({ glance, roll: 'Bask, a corn-factor, is here.' })).toBeUndefined();
    expect(roll({})).toBe(leaf.roll);
  });
  // The scene's budget had left the first of the roll among what is about, and the roll beside it named her again
  // (careful-reader-v3-13, P94: "Elspie, a girl of ten with a crook taller than she is, is here." twice running).
  it('leaves the roll out of what is about, whole or cut short (OR-12759)', async () => {
    const t = await Tiny.start(yard, { horizon: ['probing', 'inhabitants'] });
    t.look();
    const roll = 'Bask, a corn-factor, is here. Wynn, a carter, is here.';
    const glanced = { situation: [], presence: ['Bask, a corn-factor, is here.', 'The miller’s cart is here.'],
      held: ['Wynn, a carter, is here.'] };
    const setting = part(asked(t, { leaf: { ...t.leaf, roll, glanced } }).told, 'setting')!;
    expect([setting.presence, setting.roll]).toEqual([['The miller’s cart is here.'], roll]);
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
  // One come to where the company came: the glance says it is here, and leaves its coming unsaid. The Spectrum said
  // both, since each client had the unsaid to take away for itself (OR-12807).
  it('says on no page what the glance leaves unsaid of a coming', async () => {
    const t = await Tiny.start(yard, { horizon: ['probing', 'inhabitants'] });
    t.look();
    const coming = 'Something is coming along the lane toward you: the miller’s bull.', gone = 'Your torch gutters out.';
    const leaf = { ...t.leaf, moved: true, exchange: { lines: [gone, coming].map(text => ({ kind: 'event', text })),
      notes: [], tone: 'event' }, glanced: { situation: [], presence: [], held: [], unsaid: [coming] },
    } as unknown as Frame['leaf'], question = asked(t, { leaf });
    expect(part(question.told, 'happened')!.lines.map(l => l.text)).toEqual([gone]);
    const said = ZxPlay.told({ question, leaf } as never).map(l => l.text);
    expect(said).toContain(gone);
    expect(said.join(' ')).not.toContain('is coming along');
  });
  // "Look closely at the sack" and "Put an ear to the humming stone" were rows of places whose telling, held to three
  // sentences, had left the sack and the stone out, and no page after said them (OR-11658; OR-11589's charge).
  it('says the thing a row of the page acts on, once in the stay, where the place\'s few sentences left it out', async () => {
    const hut = `
      Place yard "the yard" is room outdoors. Place hut "the hut" is room outdoors.
      Passage path "the path" is path between yard and hut taking 3 minutes.
      Company party "You" of 1 at yard.
      Thing cart "a cart" at hut { State here "A cart stands on the grass, its shafts down.". }
      Observe wall at hut as fixture when true "A stone hut stands here. Its door is barred. Its one window is barred too. Grass grows on its roof.".
      Thing sack "the sack" at hut { State tied "A sack lies by the door, tied at the neck. It is heavy.". State open "It is open.".
        Change untie "Untie the sack" from tied to open. }
      Goal false.`, line = 'A sack lies by the door, tied at the neck.';
    const t = await Tiny.start(hut, { horizon: ['probing', 'inhabitants'] });
    const drawn = () => { const q = asked(t); return { rows: q.place!.rows.map(r => r.label),
      said: ZxPlay.told({ question: q, leaf: {} } as never).map(l => l.text).join(' ') }; };
    await t.play('To the hut');
    const come = drawn();
    expect(come.rows).toContain('Untie the sack');
    expect(come.said.split(line).length).toBe(2);
    // The same frame asked again tells the same; the next, something done there, does not say it again.
    expect(drawn()).toEqual(come);
    await t.play('Wait a while');
    expect(drawn().rows).toContain('Untie the sack');
    expect(drawn().said).not.toContain(line);
  });
  // A boy under a stone of a broken wall was told of by the roll alone, which the painted page leaves to likenesses,
  // and once he had been sat down by, no page said how he lay, over three answers to him (OR-13859).
  it('says how somebody dying lies on every page there, once and before the rest, in every dress', async () => {
    const t = await Tiny.start(yard, { horizon: ['probing', 'inhabitants'] });
    t.look();
    const line = 'Bask, a corn-factor, lies here under a stone, and has not long.', other = 'Wynn, a carter, is here.';
    const people = t.screen.people.map(p => ({ ...p, dying: 'under a stone' }));
    const leaf = { ...t.leaf, roll: `${line} ${other}`, glanced: { situation: ['The yard is beaten earth.'], presence: [],
      held: [`${line} ${other}`] } };
    const said = (happened: string[], stayed: boolean): string[][] => {
      const exchange = { lines: happened.map(text => ({ kind: 'event', text })), notes: [], tone: 'event' };
      const told = asked(t, { screen: { ...t.screen, people }, leaf: { ...leaf, exchange,
        glanced: { ...leaf.glanced, ...stayed ? { stayed } : {} } } as unknown as Frame['leaf'] }).told!;
      const painted = told.filter(p => !(p.kind === 'setting' && p.look)).map(part => renderToStaticMarkup(
        GlanceStage.Part({ app: { state: {} } as never, part, glance: leaf.glance! })));
      return [ZxPlay.told({ question: { told }, leaf: {} } as never).map(l => l.text), painted];
    };
    for (const page of [...said([], false), ...said(['‘Go on,’ he says.'], true)]) {
      expect(page.join(' ').split(line).length).toBe(2);
      expect(page[0]).toContain(line);
    }
    // Where what has just happened says it, it is left to that.
    for (const page of said([line], true)) { expect(page.join(' ').split(line).length).toBe(2); }
  });
});
