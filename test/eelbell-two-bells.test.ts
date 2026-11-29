import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import steps from './fixtures/eelbell/journey.json';

const campaign = 'data/campaigns/eelbell.campaign.json';
const ended = (journey: Journey) => journey.campaign.world.related('reached').map(row => row.args[0]);
const gathered = async () => {
  const journey = await Journey.start(campaign, 'eelbell-two-bells');
  await journey.play(...steps.arrive);
  await journey.play(...steps.gather.slice(1));
  return journey;
};
const cradled = async () => {
  const journey = await gathered();
  await journey.play('To the staithe', 'To the foot of the sea-gate tower', 'To the bell loft',
    'Ask Eve Rasp what the Grandam is worth', 'To the foot of the sea-gate tower',
    "Ask Dyce to keep the Grandam out of Eve Rasp's crate", 'To the bell loft',
    "Bind the Grandam's lip into Dyce's test cradle");
  return journey;
};
const atOlderMouth = async () => {
  const journey = await cradled();
  await journey.play('To the staithe', 'To the church green', ...steps.ringers, ...steps.fire, ...steps.tune, ...steps.hang,
    '=until tideOn()', "Strike the Grandam's cradled lip", '=until midTide()',
    'To the staithe', 'To the eel-weirs', "Follow the Grandam's note");
  return journey;
};

// A bounded trial of the corpus-intervention plan: a rival claimant, a physical rule and a playable continuation.
describe('The Eel Bell: two voices', () => {
  it("Eve Rasp can take the Grandam's remainder, and the sale has material custody and payment", async () => {
    const journey = await gathered();
    const before = journey.measure('quantity', 'party', 'gold');
    const eveBefore = journey.measure('quantity', 'rasp', 'gold');
    await journey.play('To the staithe', 'To the foot of the sea-gate tower', 'To the bell loft',
      'Ask Eve Rasp what the Grandam is worth', "Sell Eve Rasp the Grandam's remaining pieces");
    expect(journey.holds('state', 'grandam', 'sold')).toBe(true);
    expect(journey.holds('at', 'grandam', 'staithe')).toBe(true);
    expect(journey.holds('at', 'rasp', 'staithe')).toBe(true);
    expect(journey.holds('grandamSold', 'party')).toBe(true);
    expect(journey.measure('quantity', 'party', 'gold')).toBe(before + 12);
    expect(journey.measure('quantity', 'rasp', 'gold')).toBe(eveBefore - 12);
  }, 240000);

  it('reveals a returnable older mouth and gives Bream its first local chart', async () => {
    const journey = await atOlderMouth();
    expect(journey.holds('state', 'grandam', 'cradled')).toBe(true);
    expect(journey.holds('at', 'grandam', 'gate_foot')).toBe(true);
    expect(journey.holds('grandamRung', 'party')).toBe(true);
    expect(journey.holds('oldMouthMarked', 'party')).toBe(true);
    expect(journey.at('party')).toBe('eelbell__old_mouth');
    expect(journey.holds('at', 'bream', 'old_mouth')).toBe(true);
    expect(journey.holds('at', 'rasp', 'old_mouth')).toBe(true);
    expect(journey.matches('To the eel-weirs')).toHaveLength(1);
    await journey.play('Ask Bream what lies beyond the east weirs', 'Give Bream Rushby the first chart', '=until dawnOn()');
    expect(journey.latest).toMatch(/first chart in the family.s hand/);
    expect(ended(journey)).toEqual(['eelbell__older_mouth_bream']);
    expect(journey.page).toMatch(/keeper.s hut/);
  }, 300000);

  it("lets Eve make a paid Exchange route that changes her purse and Bream's future", async () => {
    const journey = await atOlderMouth();
    const partyGold = journey.measure('quantity', 'party', 'gold');
    const eveGold = journey.measure('quantity', 'rasp', 'gold');
    await journey.play('Sell Eve Rasp the first chart', '=until dawnOn()');
    expect(journey.holds('oldMouthEve', 'party')).toBe(true);
    expect(journey.holds('oldMouthBream', 'party')).toBe(false);
    expect(journey.holds('oldMouthClosed', 'party')).toBe(false);
    expect(journey.measure('quantity', 'party', 'gold')).toBe(partyGold + 10);
    expect(journey.measure('quantity', 'rasp', 'gold')).toBe(eveGold - 10);
    expect(ended(journey)).toEqual(['eelbell__older_mouth_eve']);
    expect(journey.page).toMatch(/three Exchange boats/);
  }, 300000);

  it('can close the mouth physically, leaving a route with an uncanny aftershock', async () => {
    const journey = await atOlderMouth();
    await journey.play('Lash the withy stakes across the older mouth', '=until dawnOn()');
    expect(journey.holds('oldMouthClosed', 'party')).toBe(true);
    expect(journey.matches('Give Bream Rushby the first chart')).toHaveLength(0);
    expect(journey.matches('Sell Eve Rasp the first chart')).toHaveLength(0);
    expect(ended(journey)).toEqual(['eelbell__older_mouth_closed']);
    expect(journey.page).toMatch(/ringing without bronze/);
  }, 300000);

  it('can leave the route unclaimed and open a consequence beyond the main ending', async () => {
    const journey = await atOlderMouth();
    await journey.play('=until dawnOn()');
    expect(journey.holds('oldMouthChosen')).toBe(false);
    expect(ended(journey)).toEqual(['eelbell__older_mouth']);
    expect(journey.page).toMatch(/not all three have brought back the same story/);
  }, 300000);

  it('leaves two voices and a shorter winter when the Grandam is heard but not followed', async () => {
    const journey = await cradled();
    await journey.play('To the staithe', 'To the church green', ...steps.ringers, ...steps.fire, ...steps.tune, ...steps.hang,
      '=until tideOn()', "Strike the Grandam's cradled lip", '=until dawnOn()');
    expect(journey.holds('grandamRung', 'party')).toBe(true);
    expect(journey.holds('oldMouthMarked', 'party')).toBe(false);
    expect(ended(journey)).toEqual(['eelbell__two_voices']);
    expect(journey.page).toMatch(/shorter winter/);
  }, 300000);
});
