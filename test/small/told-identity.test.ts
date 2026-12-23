import { describe, expect, it } from 'bun:test';
import { InertAct } from '../../src/campaign/inert-act';
import type { CampaignEvent } from '../../src/record/command-event';
import { Tiny } from '../support/tiny';
import { ToldWalk } from '../support/told-walk';

// What the telling's contract holds of identity (the careful reader's fifth run, careful-reader-v3-5): an act taken
// that did nothing, nothing written and nothing said (OR-10200), is the lifecycle's diagnostic on its receipt and the
// contract's inert; an event of the world's told again as new in its first words (OR-10201) is retold, by the rule's
// identity kept in the history, unless its rule says other words each time after the first.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Company party "You" of 1 at yard.
  Relation rung(group).
  Action stare(actor: group) "Stare at the wall" { Requires at(actor, yard). Time 0. }
  Action hum(actor: group) "Hum to yourself" { Requires at(actor, yard). Time 0. Result "You hum.". }
  Action ring(actor: group) "Pull the bell-rope" { Requires at(actor, yard). On success { Assert rung(actor). } }
  Action still(actor: group) "Hold the rope still" { Requires at(actor, yard). On success { Retract rung(actor). } }
  Rule bell when rung(party) says "The bell rings out over the yard." { }
  Goal false.`;
const start = () => Tiny.start(yard, { horizon: [] });

describe('an act taken', () => {
  it('that did nothing and said nothing is marked inert on its receipt, and breaks the contract', async () => {
    const walk = new ToldWalk((await start()).journey);
    await walk.played('Stare at the wall', 'Hum to yourself');
    const receipts = walk.j.session.receipts;
    expect(walk.breaches).toEqual(['Stare at the wall: inert: t__stare(party): an act taken that did nothing and said '
      + 'nothing | told: ']);
    expect(receipts.map(r => !!r.inert).slice(-2)).toEqual([true, false]);
    expect(receipts.map(r => r.wordsOnly).slice(-2)).toEqual([undefined, 'alone']);
  });
  it('distinguishes a line from progress, even when the act failed or only time passed', () => {
    const e: CampaignEvent = { action: 'try', result: 'failure', elapsed: 1, changes: [], combat: [],
      response: 'The door holds.', lineage: { bound: { actor: 'party' }, served: [{ record: 'r', incident: 'i' }] } };
    expect(InertAct.words(e)).toBe('alone');
    expect(InertAct.words({ ...e, changes: ['+ watch(clock) = 1'] })).toBe('clock');
    expect(InertAct.words({ ...e, changes: ['+ watch(clock) = 1', '+ knows(party, key)'] })).toBeUndefined();
    expect(InertAct.words({ ...e, changes: ['- creatureHp(aud) = 2', '+ creatureHp(aud) = 1'] })).toBeUndefined();
    expect(InertAct.words({ ...e, lineage: { advanced: [{ record: 'r', from: 'a', to: 'b' }] } })).toBeUndefined();
    expect(InertAct.words({ ...e, lineage: { resolved: [{ record: 'r', incident: 'i' }] } })).toBeUndefined();
    expect(InertAct.words({ ...e, response: '', perceptions: [
      { id: 'stone', kind: 'observation', text: 'A stone.' }] })).toBeUndefined();
  });
});
describe('an event told', () => {
  it('again in its first words while it is the same occurrence, by its identity, is retold', async () => {
    const walk = new ToldWalk((await start()).journey);
    await walk.played('Pull the bell-rope', 'Hold the rope still', 'Pull the bell-rope');
    expect(walk.breaches).toEqual([]);
    // Told again while it is the same occurrence (its condition held since): retold.
    const c = walk.j.campaign, told = c.history.at(-1)!;
    expect(walk.contract.identity.retold(c, told).map(b => `${b.kind}: ${b.change}`))
      .toEqual(['retold: t__bell told again as new']);
  });
});
