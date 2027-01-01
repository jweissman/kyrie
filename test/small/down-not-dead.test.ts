import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import type { CreatureStore } from '../../src/creature-store';

// Down is not dead (OR-10070, careful-reader v3-2, P93–110): the world had held a group dead when no body of theirs
// stood, one of the company down and still to be tended among them, so an observation reading dead told a death the
// company could still tend (Aled Hale hanged from his wheel while he lay in the company, "Tend Aled Hale" the gold).
// The world holds dead for the killed alone: one of the company is dead when the care rules slay them.
const yard = `
  Place yard "the yard" is room outdoors.
  Company party "You" of 1 at yard.
  Person hob "Hob" at yard { Role "a hired hand". Ancestry human. Calling warrior. Peaceable. Pronouns he. }
  Initially Assert willing(hob, party). Initially Set hire(hob) to 0.
  Observe hob_grave at yard when dead(hob) "Hob lies dead in the yard, and nothing will wake him.".
  Goal false.`;
const told = (t: Tiny) => JSON.stringify(t.screen).includes('Hob lies dead');
const fall = (t: Tiny, slain: boolean) => {
  const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
  const hob = t.campaign.readout.creatures.find(c => c.name === 'Hob')!.id, lease = store.acquire([hob]);
  try {
    const h = lease.creatures[0]!;
    h.state.hp = 0;
    if (slain) { h.state.conditions.push({ id: 'slain', remaining: 1, clock: 'until-removed' }); }
    lease.commit(lease.creatures);
  } finally { lease.release(); }
  t.campaign.refreshProjection(); t.look();
};
const dead = (t: Tiny) => t.world.related('dead', 't__hob').length > 0;

describe('one of the company down', () => {
  it('is held down and not dead, and no observation tells their death until they are slain', async () => {
    const t = await Tiny.start(yard, { horizon: [], unread: true });
    await t.play('Ask (Hob|him) to join the company');
    fall(t, false);
    expect(dead(t)).toBe(false);
    expect(told(t)).toBe(false);
    fall(t, true);
    expect(dead(t)).toBe(true);
    expect(told(t)).toBe(true);
  });
});
