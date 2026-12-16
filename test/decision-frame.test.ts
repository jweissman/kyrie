import { beforeAll, describe, expect, it } from 'bun:test';
import { Glanced } from './support/glanced';
import { DecisionFrame, type Acted } from '../src/presentation/decision-frame';
import type { ActionFeedback } from '../src/presentation/action-feedback';
import type { Promoted } from '../src/presentation/glance-types';

// After every act the glance carries one frame (the cold review's REV-05, the systemic review's SYS-01): what was
// attempted, what came of it, what changed in the company's state, and the act it has made relevant, when it has
// made one. Played in kite, come home as kin: the bridge-foot come to, Nicol asked what he means to do, the notice
// on the well-post read; and on acts made up for it.
class Made {
  static feedback(extra: Partial<ActionFeedback> = {}): ActionFeedback {
    return { attempt: 'Pull the lever', result: '', resources: [], time: '', immediate: [], discoveries: [],
      observations: [], available: [], unavailable: [], events: [], ...extra };
  }
  static act(choice: string, why: Promoted['why'], extra: Partial<Promoted> = {}): Promoted {
    return { choice, command: choice, label: choice, why, facets: ['here'], tier: 3, aspects: [], marks: [], ...extra };
  }
  static acted(extra: Partial<ActionFeedback> = {}, moved = false, failed = false): Acted {
    return { feedback: Made.feedback(extra), moved, failed, place: 'the mill' };
  }
  static readonly standing = { names: new Map([['miller', 'Odo']]), choices: [
    { command: 'take_leave(miller)', label: 'Take your leave', schema: 'take_leave' },
    { command: 'climb(ladder)', label: 'Climb the ladder', schema: 'climb' }] };
}

describe('the frame after an act, in kite', () => {
  let g: Glanced;
  beforeAll(async () => { g = await Glanced.country('kite'); }, 120000);
  it('comes somewhere: where it now is, the aims it gave, and what the place leads with', async () => {
    const v = await g.choose(/,region__s2_green\)$/);
    expect(v.after).toMatchObject({ attempt: 'Take the road to the bridge-foot at Brookfast',
      result: 'You arrive at the bridge-foot at Brookfast.' });
    expect(v.after!.changed[0]).toBe('Now at the bridge-foot at Brookfast');
    // Come upon unasked, the hobs' bell is an aim to take up (OR-248), told as one.
    expect(v.after!.changed).toContainEqual(expect.stringMatching(/^To take up: Hobs took a bell/));
    // The aim's gold way first (the owner, 18 November: a golden option first), before the brother.
    expect(v.after!.next).toEqual({ command: 'travel:region__s5_s2_way',
      // Told apart from the other bridge over the Redwater by its side of the country, not a town (OR-810, OR-940).
      label: 'To the north-eastern bridge over the Redwater', choice: 'exit:region__s5_s2_way', why: 'named' });
  });
  // A company of one is led to whoever would join it (M19-59: a lone cleric had turned back from every fight of the
  // first town's jobs, never told the traveller at the inn would come): the answer opened it, and the glance leads it.
  it('says what an answer opened, and leads a company of one to the brother who would now join it', async () => {
    await g.perform('talk_to(drover__son)');
    const v = await g.perform('drover__son_plan');
    // (Lambert: his given name drawn apart from the town's, the Company's hand and its overdue delver among them. He
    // was Walter Sedge until OR-8722 renamed the town: the drover's kin are drawn by the town's name.)
    expect(v.after).toMatchObject({ attempt: 'Ask Lambert Brook what he means to do',
      result: '\'Go after him,\' says Lambert Brook.' });
    expect(v.after!.next).toMatchObject({ choice: 'drover__son#talk', command: 'recruit(drover__son)', why: 'companion' });
    expect(v.acts.find(a => a.choice === 'drover__son#talk')).toMatchObject({ for: 'recruit(drover__son)',
      note: 'would join you' });
  });
  // The notice gives no aim: its jobs are leads, learnt, until their giver is asked (HP-01).
  it('reads the notice: what was learnt, no aim, and no act made up for people not here', async () => {
    const v = await g.choose(/notice/);
    expect(v.after!.changed.filter(x => /^Aim: /.test(x))).toEqual([]);
    expect(v.after!.changed).toContainEqual(expect.stringMatching(/^Learnt: A notice on the post by the well/));
    expect(v.after!.next).toBeUndefined();
  });
});

describe('the frame after an act, made up', () => {
  it('leads with an answer, then whoever a new aim names, then what it opened', () => {
    const acts = [Made.act('ladder', 'own', { command: 'climb(ladder)' }), Made.act('odo#talk', 'asked',
      { subject: 'miller', command: 'talk_to(miller)' }), Made.act('reply', 'answer')];
    expect(DecisionFrame.after(Made.acted(), acts, Made.standing).next?.choice).toBe('reply');
    const aimed = Made.acted({ aims: ['Odo at the mill wants his sacks back.'], opened: ['climb(ladder)'] });
    expect(DecisionFrame.after(aimed, acts.slice(0, 2), Made.standing).next?.choice).toBe('odo#talk');
    expect(DecisionFrame.after(Made.acted({ opened: ['climb(ladder)'] }), acts.slice(0, 2), Made.standing).next)
      .toEqual({ command: 'climb(ladder)', label: 'ladder', choice: 'ladder', why: 'own' });
  });
  it('makes none up: a farewell opened is not one, and staying with nothing new has none', () => {
    expect(DecisionFrame.after(Made.acted({ opened: ['take_leave(miller)'] }), [], Made.standing).next).toBeUndefined();
    expect(DecisionFrame.after(Made.acted({ opened: ['climb(ladder)'] }), [], Made.standing).next)
      .toEqual({ command: 'climb(ladder)', label: 'Climb the ladder' });
  });
  it('says a failure, its result in a sentence, and what it cost', () => {
    const f = DecisionFrame.after(Made.acted({ result: 'It will not move. The lever is rusted fast.',
      resources: [{ name: 'Coin', from: 12, to: 10 }] }, false, true), [], Made.standing);
    expect(f).toEqual({ attempt: 'Pull the lever', result: 'It will not move.', failed: true,
      changed: ['Coin: 12 → 10'] });
  });
});
