import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';

// World › The house hears the town (OR-8904). A first town's story-shape (uneasy.kyrt's shape group: a beast in the
// race, a neighbour on trial, a debt come due, a toll on the crossing) had been heard only on the green, among the
// town's other noises, and a company following its gold to the deep crossed the green by a journey and never came
// round to it: none of six gold-followers took one up, four never heard its sign. Each kit's sign is now told where
// the town's talk is heard as well, at the board of the house its first aim and its return lead to (the house's
// keeper, staged as each kit's `house`, the toll's trader the same), and asked of the house it is begun from there:
// what the kit's first person would have told, taught, and its way from the green open. Never led to: no gold.
// Proved first on a fragment for each kit (the company in a taproom off the green, never on the green).
describe('World › The house hears the town', () => {
  const town = (kit: string, roles: string) => `Module t "A town" {
  Place burg "Amble" is settlement at 0, 0.
  Place square "the green" is room within burg at 1, 1 outdoors.
  Place taproom "the taproom" is room within burg at 2, 1 indoors.
  Passage tap_door "the taproom door" is door between square and taproom taking 1 minutes.
  Company party "You" of 1 at taproom.
  Person maud "Maud" at taproom { Role "the keeper of the house". Peaceable. Pronouns she. }
  Person agnes "Agnes" at square { Role "the keeper of the shrine". Peaceable. Pronouns she. }
  Initially Set quantity(party, gold) to 10.
  Stage it "the trouble at Amble" of ${kit} at square {
    town bound to burg.
    green bound to square.
${roles}  }
}`;
  const kits = [
    { kit: 'toll', roles: '    trader bound to maud.\n', sign: 'shouting', heard: 'there is a chain across',
      ask: 'Ask Maud about the chain at the crossing',
      taught: 'toll_known', way: 'To the crossing' },
    { kit: 'trial', roles: '    keeper bound to agnes.\n    house bound to maud.\n', sign: 'cry',
      heard: 'shut in the lock-up',
      ask: 'Ask Maud about the lock-up', taught: 'charge_known', way: 'To the lock-up' },
    { kit: 'debt-due', roles: '    keeper bound to agnes.\n    house bound to maud.\n', sign: 'come_for',
      heard: 'a stranger on the green has come for',
      ask: 'Ask Maud about the stranger on the green', taught: 'terms_known' },
    { kit: 'stranded', roles: '    house bound to maud.\n', sign: 'bellow', heard: 'something big has washed down the river',
      ask: 'Ask Maud about the beast in the race',
      taught: 'fed_known', way: 'To the mill-race' }];
  it.each(kits.map(k => [k.kit, k]))('%s: heard at the house\'s board, asked of the house, and begun from there',
    async (_, k) => {
      const t = await Tiny.start(town(k.kit, k.roles), { horizon: ['probing'] });
      const knows = (local: string) => t.journey.holds('knows', 'party', `tit__${local}`);
      await t.play('Wait a while');
      expect(t.where()).toBe('t__taproom');
      expect(knows(k.sign)).toBe(true);
      expect(JSON.stringify(t.leaf)).toContain(k.heard);
      expect(t.gold).toEqual([]);
      await t.play(k.ask);
      expect(knows(k.taught)).toBe(true);
      if (k.way) {
        await t.play('To the green');
        expect(t.journey.offers(k.way)).toBe(true);
      }
    }, 20000);
});
