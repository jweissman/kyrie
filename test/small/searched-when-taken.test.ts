import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// A company taken is searched, and the world keeps it (OR-10876, DR-045; careful-reader-v3-8, #89-#97: beaten and
// thrown back in the pit, it kept its bow, its armour, the iron bar and the silver, though it had been told once "They
// took your gear").
const world = `
  Place hall "the hall" is room at 0, 0 indoors.
  Company party "You" of 2 at hall.
  Person captor "Captain Reeve" at hall { Role "a captain". Ancestry human. Calling warrior. Level 4. Peaceable. }
  Item sack "the sack of silver" is toll_silver nowhere. Initially Assert handed(sack, party).
  Initially Set quantity(party, gold) to 12. Initially Set quantity(party, rations) to 2.
  Goal false.`;
const start = () => Tiny.start(world, { pages: true, horizon: ['belongings'], party: [
  { name: 'Hild', raceId: 'human', classId: 'warrior' }, { name: 'Bram', raceId: 'human', classId: 'warrior' }] });
const say = (t: Tiny, ...facts: [string, ...string[]][]) => t.campaign.commitWorld(t.campaign.world.apply(facts
  .map(([name, ...args]) => ({ kind: 'assert' as const, call: ModuleWriter.call(name, ...args) }))));
const worn = (t: Tiny) => t.campaign.readout.partyIds.map(id => t.campaign.readout.creatures.find(c => c.id === id)!
  .state.inventory!.map(i => `${i.id.replace(/^.*__/, '')}${i.equipped ? '*' : ''}`).sort());
const purse = (t: Tiny) => ['gold', 'rations'].map(k => t.world.number(ModuleWriter.call('quantity', 'party', k)));
describe('a company taken and searched', () => {
  it('has nothing left on it, and has it all back but what is kept', async () => {
    const t = await start(), had = worn(t);
    expect([had.flat().length > 4, purse(t)]).toEqual([true, [12, 2]]);
    say(t, ['frisked', 't__captor', 'party'], ['keeps', 't__captor', 't__sack']);
    await t.play('Wait a while');
    expect(t.journey.latest).toMatch(/All you were carrying is taken from you/);
    expect(t.journey.latest).not.toMatch(/You eat/);
    expect([worn(t), purse(t)]).toEqual([[[], []], [0, 0]]);
    say(t, ['givesBack', 't__captor', 'party']);
    await t.play('Wait a while');
    expect(t.journey.latest).toMatch(/You have your own things back/);
    expect([worn(t), purse(t)]).toEqual([had.map(h => h.filter(i => i !== 'sack')), [0, 2]]);
    // Beaten after, whoever took it gives up the rest.
    say(t, ['yieldsUp', 't__captor', 'party']);
    await t.play('Wait a while');
    expect(t.journey.latest).toMatch(/You now carry the sack of silver/);
    expect([worn(t), purse(t)]).toEqual([had, [12, 2]]);
  });
});
