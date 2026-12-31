import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { HostTransitions } from '../../src/campaign/host-transitions';

// Talk through the transition IR (the language lane's brief, lang5-1201 item 1): a topic asked, a question put by its
// speaker and an answer given to it (Operator.topic, Operator.answers, as the language lowers them: PutQuestions and
// Transitions.latched) are offered by their transitions' plans and committed by their commits; a word that may not
// come off (a lie) by its transition's choice of two means, the check's or otherwise. The oracle is the Operator's
// path, run beside it at every offer and commit (HostTransitions.oracle), which throws where they differ.
// test/census-walks holds it over the golden walk.
const porch = `
  Place porch "the porch" is room outdoors.
  Company party "You" of 1 at porch.
  Person nell "Nell Arkle" at porch { Role "a herb-wife". Ancestry human. Peaceable. Pronouns she. }
  Relation met(group). Relation herbsShown(group). Relation doubted(group).
  Entity runs_known: fact "A boar's runs go off the old ride through the holly.".
  Topic nell_asks with nell "Nell asks what brings you up to the woods" when addressed(nell, actor) once {
    Says "'What brings you up to the woods?' Nell asks.".
    On discuss { Assert met(actor). }
  }
  Topic nell_herbs with nell "Say you have come for herbs" answering nell_asks when true {
    Says "'Then you want the old ride,' says Nell.".
    On discuss { Assert herbsShown(actor). }
  }
  Action nell_lie(actor: group, site: place) "Say you are only passing through" {
    Speaker nell.
    Requires able(actor) and at(actor, site) and at(nell, site) and asks(nell, actor) and met(actor).
    Time 1 minute.
    Resolve check(actor, deception, dc_fair).
    On success { Assert knows(actor, runs_known). }
    On failure { Assert doubted(actor). }
    Result "'Then keep out of the holly,' says Nell. 'A boar runs there.'".
    Otherwise "'Passing through,' says Nell, and laughs.".
  }
  Topic weather with nell "Ask Nell about the weather" when true { Says "'Rain by dark,' says Nell.". }
  Goal false.`;
const start = () => Tiny.start(porch, { party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }], horizon: [] });
const talk = () => HostTransitions.checkedBy.get('talk') ?? { offered: 0, committed: 0 };
describe('talk run through the transition IR on the host', () => {
  beforeEach(() => {
    HostTransitions.oracle = true;
    HostTransitions.checked.offered = HostTransitions.checked.committed = 0;
    HostTransitions.checkedBy.clear();
  });
  afterEach(() => { HostTransitions.oracle = false; });
  it('offers and commits a topic and an answer by their transitions, as their Operators did', async () => {
    const t = await start();
    const asked = t.campaign.operators.schema(t.campaign.operator('t__weather(party,t__porch)')!)!;
    expect(HostTransitions.family(asked)).toBe('talk');
    expect(HostTransitions.of(asked)?.source).toEqual({ form: 'Operator', id: 't__weather' });
    // Hers is put as she is greeted, never in the breath of an answer (OR-14094).
    await t.play('Ask Nell about the weather', 'Take your leave', 'Talk to Nell', 'Say you have come for herbs');
    expect(t.journey.holds('t__herbsShown', 'party')).toBe(true);
    expect(talk().offered).toBeGreaterThan(0);
    expect(talk().committed).toBe(2);
  }, 30000);
  it('commits a word that may not come off by the means its check took, either way', async () => {
    for (const roll of ['pass', 'fail'] as const) {
      HostTransitions.checkedBy.clear();
      const t = await start();
      await t.play('Talk to Nell');
      t.journey.roll(roll);
      await t.play('Say you are only passing through');
      expect(roll === 'pass' ? t.journey.holds('knows', 'party', 't__runs_known')
        : t.journey.holds('t__doubted', 'party')).toBe(true);
      expect(talk().committed).toBe(1);
    }
  }, 30000);
});
