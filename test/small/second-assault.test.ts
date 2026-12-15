import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// A band that comes at the company while it fights another is met in the same command, as the first was, and told
// coming between the two fights (OR-8700): on the mage's first hour, as the corpse-lights' fight in the bone hall
// ended, "The swift banshees come at you without a sound." was told and nothing came of it, the banshees' assault left
// standing as the company walked on to the gallery. The barrow-king's chamber in miniature (test/small/onset-once),
// with his thane beside him: both warn as the company comes in; the king's time is up as a candle is lit, and the
// thane's runs out in the fight with the king.
const howe = `
  Place flutes "the fluted hall" is room at 0, 0 underground.
  Place throne "the high chamber" is room at 1, 0 underground.
  Passage high "the steps up" is steps between flutes and throne.
  Company party "You" of 1 at flutes.
  Person king "the barrow-king" at throne {
    Role "the last king of the Barrow-Kin". Species revenant. Level 1. Temperament territorial. Lair throne.
    Warns "The king on the seat lifts his skull from his chest.".
  }
  Person thane "the barrow-thane" at throne {
    Role "the king's last thane". Species revenant. Level 1. Temperament territorial. Lair throne.
    Warns "The thane by the seat turns his skull toward you.".
  }
  Goal false.`;
const warned = async () => {
  const t = await Tiny.start(howe, { horizon: ['inhabitants', 'belongings'],
    party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] });
  await t.perform('light_item(t__party_1__torch)');
  await t.perform('go(t__high,t__throne)');
  expect(t.world.related('warned').map(r => r.args[0])).toEqual(['t__king', 't__thane']);
  // The time he gave is up; the thane's is not.
  t.campaign.commitWorld(t.world.apply([{ kind: 'set', call: ModuleWriter.call('patience', 't__king'),
    value: ModuleWriter.number(0) }]));
  return t;
};
describe('a band that comes at the company as it fights another', () => {
  it('is fought in the same command, its coming told between the fights', async () => {
    const t = await warned();
    await t.perform('light_item(t__party_1__candle)');
    // Neither assault is left standing, and both bands were fought.
    expect(t.world.related('assails')).toEqual([]);
    const event = t.campaign.history.at(-1)!;
    expect(event.combat.filter(e => e.type === 'end')).toHaveLength(2);
    expect(event.prelude?.onsets).toEqual([{ fought: expect.any(Number), told: ['The barrow-thane comes at you.'] }]);
    const said = (t.leaf.exchange?.lines ?? []).map(l => l.text);
    expect(said[0]).toBe('Ama lights a candle. The barrow-king comes at you.');
    const king = said.indexOf('The barrow-king falls.'), thane = said.indexOf('The barrow-thane comes at you.');
    expect(king).toBeGreaterThan(0);
    expect(thane).toBeGreaterThan(king);
    expect(said.indexOf('The barrow-thane falls.')).toBeGreaterThan(thane);
    expect(said.filter(l => l.includes('comes at you'))).toHaveLength(2);
  });
  // The campaign's own command, outside any session, meets both too.
  it('in the campaign\'s command itself', async () => {
    const t = await warned();
    t.campaign.execute(t.campaign.offered().find(o => o.id.startsWith('light_item(party,t__party_1__candle'))!.id);
    expect(t.world.related('assails')).toEqual([]);
    expect(t.campaign.history.at(-1)!.combat.filter(e => e.type === 'end')).toHaveLength(2);
  });
});
