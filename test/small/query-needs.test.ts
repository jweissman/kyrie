import { afterEach, describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Operators } from '../../src/campaign/operators';
import { QueryNeeds } from '../../src/campaign/query-needs';
import { PlayerView } from '../../src/presentation/player-view';
import { Dependencies } from 'kyr-lang';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: ['inhabitants'], ...options });

// A query a schema asks of its actor is a dependency on its proposal space (OR-1700; the external review of 29
// November, step 2): attack asks reaches(actor, opponent), and where it proposes no one the company could fight (no
// one here, or only the peaceable), nothing is grounded, having read only what the proposals read. Never a guess: with
// every passed-over schema grounded anyway (Operators.checking), none is found to hold.
const lane = `
  Place lane "the lane" is room at 0, 0 outdoors.
  Place den "the den" is room at 1, 0 outdoors.
  Passage track "the track" is path between lane and den.
  Company party "You" of 1 at lane.
  Person wat "Wat" at lane { Role "a hedger". Ancestry human. Peaceable. Pronouns he. }
  Person rats "the rats" at den { Role "rats, fat and bold". Species rat. Numbers 3. Level 1. Lair den. }
  Goal false.`;
const attacks = (t: Tiny) => PlayerView.choices(t.campaign).map(r => r.choice.id).filter(id => id.startsWith('attack('));
const met = (t: Tiny) => QueryNeeds.met(t.world, t.world.module.actions.find(a => a.id === 'attack')!, 'party', {
  propose: Operators.proposed.bind(Operators), fits: () => true, proposes: () => true });
describe('a schema\'s need of a query asked of its actor', () => {
  afterEach(() => { Operators.checking = false; });
  it('passes attack over where reaches proposes no one to fight, and grounds it where it does', async () => {
    Operators.checking = true;
    const t = await start(lane);
    // Wat is reached and peaceable; the rats are a room off.
    expect([met(t), attacks(t)]).toEqual([false, []]);
    await t.play('the den');
    expect([met(t), attacks(t)]).toEqual([true, ['attack(t__rats)']]);
  });
  it('says what it depends on', async () => {
    const t = await start(lane), attack = t.world.module.actions.find(a => a.id === 'attack')!;
    expect(QueryNeeds.dependencies(t.world.module, attack, 'party').map(d => Dependencies.said(d)))
      .toEqual(['reaches(party, ·) proposes']);
  });
});
