import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import type { CreatureStore } from '../../src/creature-store';
import { DangerSense } from '../../src/presentation/danger-sense';

// The aim's way out by a band met there (OR-8125, DR-397). On s4 a mage and her friends, sent back to the town from the
// old workings, were told that the goblins in the drift were beyond them, and led from the crossing back to the stope
// three times over before they were led out. A company that would likely win is led out past such a band, its row
// saying the risk, before any way further in; one alone who could fall is told what stands between.
const mound = `
  Place holm "Holm" is settlement.
  Place green "the green" is room within holm outdoors.
  Place heath "the heath" is room outdoors.
  Place mound "the mound" is site.
  Place mouth "the forecourt" is room within mound outdoors.
  Place chamber "the chamber" is room within mound indoors.
  Place back "the back-stone" is room within mound indoors.
  Place halls "the halls" is room within mound indoors.
  Passage stair "the stair" is path between back and halls.
  Passage lane "the lane" is path between green and heath.
  Passage track "the track" is path between heath and mouth.
  Passage way_in "the way in" is path between mouth and chamber.
  Passage run "the way through" is path between chamber and back.
  Person rats "the rats" at chamber { Role "rats". Species rat. Numbers COUNT. Level 1. Temperament territorial. Lair chamber.
    Warns "The rats bristle.". }
  Person hob "Hob" at green { Role "a carter". Ancestry human. Calling warrior. Peaceable. Pronouns he. }
  Relation told(entity).
  Topic word with hob "Tell Hob what the mound holds" when been(party, back) once {
    Says "'Rats,' says Hob.".
    On discuss { Assert told(hob). }
  }
  Objective home when not told(hob) toward hob "Take word of the mound to {hob}.".
  Goal false.`;
const who = [{ name: 'Moll', raceId: 'human' as const, classId: 'thief' as const },
  { name: 'Thea', raceId: 'human' as const, classId: 'warrior' as const }];
const back = async (n: number, count: number, hurt: number): Promise<Tiny> => {
  const t = await Tiny.start(`${mound.replace('COUNT', String(count))}\n  Company party "You" of ${n} at green.`,
    { party: who.slice(0, n), seed: 'shock0', horizon: ['conflict', 'inhabitants', 'needs', 'services', 'belongings'], unread: true });
  await t.perform('go(t__lane,t__heath)');
  await t.perform('go(t__track,t__mouth)');
  await t.perform('go(t__way_in,t__chamber)');
  await t.perform('go(t__run,t__back)');
  const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
  const lease = store.acquire([...t.campaign.readout.partyIds]);
  try { lease.creatures[0]!.state.hp = hurt; lease.commit(lease.creatures); } finally { lease.release(); }
  t.campaign.refreshProjection();
  t.follow('home');
  return t.look();
};
describe('the aim\'s way out by a band met there', () => {
  it('leads a company that would likely win, though one of them could fall, before the way further in', async () => {
    const t = await back(2, 7, 4), rats = DangerSense.there(t.campaign, 't__rats');
    expect([rats?.danger, rats?.mortal, DangerSense.shuns(t.campaign, 't__rats')]).toEqual(['hard', true, false]);
    expect(t.glance.acts.map(a => `${a.why} ${a.label}`)).toEqual(['out To the chamber']);
    expect(t.glance.continuance?.said).toBe('Your aim\'s way on is to the chamber, at a risk.');
  });
  // Eight rats, where seven had been enough: engaged in active time, as the page begins a fight (OR-13041), the two of
  // them beat seven nine times in ten, however hurt Moll is, since the rats go for the one who stands in front.
  it('does not lead one alone, nor a company too hurt to win it likely, and says what stands there', async () => {
    for (const [t, whom] of [[await back(1, 2, 4), 'you as you are'], [await back(2, 8, 2), 'the company as it is']] as const) {
      expect(t.glance.acts[0]?.label).toBe('To the halls');
      expect(t.glance.continuance?.said).toContain(`The way through: the rats are beyond it, and ${DangerSense.beyond(t.campaign, 't__rats')
        ? `beyond ${whom}` : 'you could fall in that fight'}; more hands, or more seasoning, first.`);
    }
  });
});
