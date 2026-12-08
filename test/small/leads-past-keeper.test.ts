import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A lead on to the unseen never runs past a room whose dwellers the company reckons beyond it (OR-8094; the owner, 9
// December: gold paths "in circles"). A hurt mage on a fresh life fled the eels of the gate-hall in the drowned
// cisterns; with no aim, "the nearest place not yet seen" lay past them, and the page led down the stair under the
// fallen stones and up again, round. LeadsOn had asked only of the unseen place itself; it asks of every place on the
// way. Gatesend: every way about the sea-bank been along, the gate-well's conger met, the sea-gate's chamber beyond.
const gate = (keeper: string) => `
  Place hamlet "Gatesend" is settlement at 0, 0.
  Place bank "the sea-bank" is room within hamlet at 0, 0 outdoors.
  Place gatehouse "the gatehouse" is room within hamlet at 0, 1 indoors.
  Place well "the gate-well" is room within hamlet at 0, 2.
  Place chamber "the sea-gate's chamber" is room at 0, 3.
  Passage gatedoor "the gatehouse door" is door between bank and gatehouse.
  Passage rungs "the iron rungs" is stair between gatehouse and well.
  Passage sluice "the sluice" is path between well and chamber.
  Company party "You" of 1 at well.
  ${keeper}
  Initially Assert been(party, well). Initially Assert been(party, gatehouse).
  Goal false.`;
const conger = `Person conger "the conger in the gate-well" at well {
    Role "a sea-eel thicker than a man's arm". Species eel. Numbers 1. Level 5. Temperament territorial. Lair well.
    Warns "A grey back as long as you are rolls past the chain.".
  }`;
const party = [{ name: 'Ilse', raceId: 'elf' as const, classId: 'mage' as const }];
const leads = (t: Tiny) => t.glance.acts.filter(a => a.why === 'leads').map(a => a.label);
describe('a lead on to the unseen', () => {
  it('leads on toward the chamber past an empty well', async () => {
    const t = await (await (await Tiny.start(gate(''), { party, horizon: ['inhabitants'] })).perform('go(t__rungs,t__gatehouse)')).perform('go(t__gatedoor,t__bank)');
    expect(leads(t)).toEqual(['To the gate-well']);
  });
  it('never past the well whose conger the company reckons beyond it', async () => {
    const t = await (await (await Tiny.start(gate(conger), { party, horizon: ['inhabitants'] })).perform('go(t__rungs,t__gatehouse)')).perform('go(t__gatedoor,t__bank)');
    expect(leads(t)).toEqual([]);
  });
});
