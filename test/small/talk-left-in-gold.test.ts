import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { QuestionAsked } from '../../src/frame/question-asked';
import type { Frame } from '../../src/creation/protocol';

// The gold through a talk (OR-7914; the trust contract, "the gold stays continuous to its destination"): in a talk
// where nothing said is the followed aim's next step, taking leave is that step, gold; in the oubliette's pit a failed
// swear had left Wenna's talk open with no gold row at all. With no aim followed, nothing in the talk is gilded.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place lane "the lane" is room at 1, 0 outdoors.
  Passage gate "the gate" is path between yard and lane.
  Company party "You" of 1 at yard.
  Person wat "Wat" at yard { Role "a carter". Ancestry human. Peaceable. Pronouns he. }
  Topic weather with wat "Ask Wat about the weather" when true once { Says "'Rain by noon,' says Wat.". }
  Objective aim when not been(party, lane) toward lane "Go to the lane.".
  Goal false.`;
// The talk as the page's host asks it of the frame: each row by its command, and whether its mark bears the aim.
const talk = async (follow: boolean) => {
  const t = await Tiny.start(yard, { horizon: ['inhabitants'] });
  if (follow) { t.follow('aim'); }
  await t.perform('talk_to(t__wat)');
  const q = QuestionAsked.settle(t.session, { screen: t.screen, leaf: t.leaf } as Frame);
  expect(q.focus).toMatchObject({ kind: 'talk', with: 't__wat' });
  const gilded = (id: string) => (q.talk!.marks[id] ?? [])
    .some(l => l.witnesses.some(w => w.aspects.includes('undertaking')));
  return Object.fromEntries(q.talk!.rows.map(r => [r.command, gilded(r.id)]));
};

describe('the gold in a talk that nothing in it advances', () => {
  it('leads out of it: taking leave is the step toward the aim', async () => {
    expect(await talk(true)).toEqual({ 't__weather': false, 'take_leave(t__wat)': true });
  });
  it('gilds nothing where no aim is followed', async () => {
    expect(await talk(false)).toEqual({ 't__weather': false, 'take_leave(t__wat)': false });
  });
});
