import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ActAnswers } from '../../src/campaign/act-answers';
import { RunnerFidelity } from '../../src/cli/runner-fidelity';
import { Emphasis } from '../../src/presentation/emphasis';
import { PlaySession } from '../../src/session/play-session';
import type { Aspect } from '../../src/presentation/glance-types';

// What keeps a mark's promise is said once, by the setting's Atlas (Keeps, data/rules/atlas.mercy), in the kinds of
// thing the engine types as coming of an act (ActAnswers); every judge of a promise reads that (OR-10740, DR-369).
const world = `
  Place glade "the glade" is room at 0, 0 outdoors.
  Company party "You" of 1 at glade.
  Initially Set quantity(party, gold) to 9.
  Thing gate "a wicket gate" at glade is scenery { State shut "A wicket gate, shut.". State open "A wicket gate, open.". }
  Thing stone "a standing stone humming" at glade is scenery {
    Marvel.
    State unwoken "A standing stone hums, very low.".
    State woken "The stone is quiet.".
    Change meet "Lay a hand on the humming stone" from unwoken to woken.
  }
  Person tolly "Tolly" at glade { Role "a toll-keeper". Ancestry human. Peaceable. Pronouns he. }
  Topic toll with tolly "Pay Tolly his toll" when true once {
    Says "'Much obliged,' says Tolly.".
    On discuss { Decrease quantity(actor, gold) by 2. Retract state(gate, shut). Assert state(gate, open). }
  }
  Goal false.`;
const judged = async (label: RegExp, aspect: Aspect, subject?: string) => {
  const t = await Tiny.start(world, { horizon: ['services'] }), save = t.campaign.save();
  const row = t.journey.choices().find(c => label.test(c.label))!;
  const act = { ...t.glance.acts[0]!, label: 'it', command: row.command, choice: row.command, aspects: [aspect],
    inside: [], subject };
  return RunnerFidelity.of({ ...t.glance, acts: [act] } as unknown as typeof t.glance,
    () => PlaySession.fromSave(structuredClone(save)));
};
describe('what keeps a mark\'s promise', () => {
  it('is declared in kinds the engine knows, for every aspect but the aim\'s own gold', () => {
    const { keeps } = RunnerFidelity;
    expect(Object.values(keeps).flat().filter(k => !Object.hasOwn(ActAnswers.kinds, k))).toEqual([]);
    expect(Object.keys(keeps).sort()).toEqual(Emphasis.order.filter(a => a !== 'undertaking').sort());
  });
  it('coin spent keeps no gain', async () => {
    expect((await judged(/toll/i, 'payoff')).broken).toEqual(['it: drawn payoff, brought none']);
  });
  it('a wonder is kept by its own thing\'s answer, never by another thing\'s change', async () => {
    expect((await judged(/toll/i, 'wonder', 't__tolly')).broken).toEqual(['it: drawn wonder, brought none']);
    expect((await judged(/humming stone/i, 'wonder', 't__stone')).broken).toEqual([]);
  });
});
