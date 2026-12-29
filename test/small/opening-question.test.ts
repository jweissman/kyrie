import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { QuestionAsked } from '../../src/frame/question-asked';
import { Prologue, type Told } from '../../src/presentation/prologue';
import { Focusing } from '../../src/session/focus';
import type { Frame } from '../../src/creation/protocol';
import { Played } from '../support/played';

// Which page of a new game's opening is up is the engine's (OR-2412): the session holds it as its focus while the
// opening is told apart (PlaySession.open, the host's as it tells it), turns it by its own commands (focus:opening:<n>,
// taking no time, steps as every focus command is), and the question asks it (Question.opening: the page and its rows,
// each with its command), which every client draws and sends as they are. The painted page had counted the pages itself
// (AppState.prologue), and the Spectrum had read its count. Setting-independent: a yard on the kernel, an ostler met.
const yard = `
  Place yard "the yard" is room.
  Person ostler "the ostler" at yard { Role "ostler, who keeps the yard". }
  Company party "You" of 1 at yard.
  Action read_letter(actor: group) "Read your sister's letter" { Requires at(actor, yard). Result "She writes of a pin.". }
  Goal false.`;
const asked = (t: Tiny) => {
  t.look();
  return QuestionAsked.settle(t.session, { screen: t.screen, leaf: t.leaf } as Frame);
};
const opening = async (meeting: boolean) => {
  const t = await Tiny.start(yard, { pages: true, horizon: ['conflict'] });
  const answer = asked(t).resting!.choices.find(c => c.command && !Focusing.is(c.command))!;
  const told: Told = { title: 'Coming home', beats: ['The letter is in your coat.', 'The yard opens before you.'],
    on: Prologue.onward, ...meeting ? { meeting: { who: 'ostler', name: 'the ostler', text: 'The ostler waves you over.',
      choices: [{ label: answer.label, command: answer.command! }] } } : {} };
  t.session.open(told);
  return { t, told, answer };
};
describe('a new game\'s opening', () => {
  it('is asked page by page by the engine, each row with its command, into the place', async () => {
    const { t, told } = await opening(false), elapsed = t.campaign.tickState.current.elapsed;
    let q = asked(t);
    expect(q.opening?.page).toEqual({ kind: 'beat', at: 0, last: false });
    expect(q.opening?.rows).toEqual([{ id: 'go-on', label: told.on.label, tone: 'way', command: 'focus:opening:1' }]);
    await Played.perform(t.session, q.opening!.rows[0]!.command!);
    q = asked(t);
    expect(q.opening?.page).toEqual({ kind: 'beat', at: 1, last: true });
    expect(q.opening?.rows[0]?.command).toBe('focus:place');
    expect(t.campaign.tickState.current.elapsed).toBe(elapsed);
    expect(t.session.transcript.steps.at(-1)?.command).toBe('focus:opening:1');
    await Played.perform(t.session, 'focus:place');
    q = asked(t);
    expect(q.opening).toBeUndefined();
    expect(q.focus.kind).toBe('place');
    expect(q.resting?.choices.length).toBeGreaterThan(0);
  });
  it('asks whoever is met on the road, and then what came of the answer, the answer an act of the world', async () => {
    const { t, answer } = await opening(true);
    await Played.perform(t.session, 'focus:opening:1');
    expect(asked(t).opening?.page).toEqual({ kind: 'beat', at: 1, last: false });
    await Played.perform(t.session, 'focus:opening:2');
    let q = asked(t);
    expect(q.opening?.page).toEqual({ kind: 'meeting' });
    expect(q.opening?.rows.map(r => r.command)).toEqual([answer.command]);
    await Played.perform(t.session, answer.command!);
    q = asked(t);
    expect(q.opening?.page).toEqual({ kind: 'after' });
    expect(q.opening?.rows[0]?.command).toBe('focus:place');
    // Turned again once answered, nothing: what came of it stays up until the place is gone on to.
    await Played.perform(t.session, 'focus:opening:0');
    expect(asked(t).opening?.page).toEqual({ kind: 'after' });
  });
  // Her sister's letter read out of the pack, the careful reader came back to a page of the letter, and to none of the
  // four answers to whoever was up the tree (v3-16, P46 to P52; OR-13436).
  it('waits for its answer while a thing of the pack is seen to', async () => {
    const { t, answer } = await opening(true);
    await Played.perform(t.session, 'focus:opening:2');
    await Played.perform(t.session, 't__read_letter');
    const q = asked(t);
    expect(q.opening?.page).toEqual({ kind: 'meeting' });
    expect(q.opening?.rows.map(r => r.command)).toEqual([answer.command]);
  });
  it('is told only by the host that tells it apart: replayed with no opening, its commands change nothing', async () => {
    const t = await Tiny.start(yard, { pages: true, horizon: ['conflict'] });
    await Played.perform(t.session, 'focus:opening:1');
    expect(t.session.focus).toEqual({ kind: 'place' });
    expect(asked(t).opening).toBeUndefined();
  });
});
