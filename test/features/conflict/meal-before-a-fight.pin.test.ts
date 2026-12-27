import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../../support/tiny';

// The day's meal, had on the way into a fight, is told as eaten (OR-12805): the last telling of the fight said "You
// give up a ration (1 left).", the meal's own mark being in the part of the command before it, and none in the fight's.
const howe = `
  Place flutes "the fluted hall" is room underground.
  Place throne "the high chamber" is room underground.
  Passage high "the steps up" is steps between flutes and throne.
  Company party "You" of 1 at flutes.
  Initially Set quantity(party, rations) to 2.
  Person king "the barrow-king" at throne {
    Role "the last king of the Barrow-Kin". Species revenant. Level 1. Temperament territorial. Lair throne.
    Warns "The king on the seat lifts his skull from his chest.".
  }
  Goal false.`;
describe('a meal had before a fight in one command', () => {
  it('is told as eaten', async () => {
    const t = await Tiny.start(howe, { horizon: ['inhabitants', 'belongings', 'needs'],
      party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] });
    const set = (name: string, who: string, n: number) => t.campaign.commitWorld(t.world.apply([{ kind: 'set',
      call: ModuleWriter.call(name, who), value: ModuleWriter.number(n) }]));
    await t.perform('light_item(t__party_1__torch)');
    await t.perform('go(t__high,t__throne)');
    set('patience', 't__king', 0);
    set('nextMeal', 'party', t.world.number(ModuleWriter.call('watch', 'clock')));
    await t.perform('light_item(t__party_1__candle)');
    const last = t.campaign.history.at(-1)!, said = (t.leaf.exchange?.lines ?? []).map(l => l.text);
    // The meal is the first part's, the fight the last's.
    expect(last.prelude?.consequences?.some(c => 'of' in c && c.of === 'rations')).toBe(true);
    expect(said).toContain('You eat a ration (1 left).');
    expect(said.filter(l => /give up/.test(l))).toEqual([]);
  });
});
