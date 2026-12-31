import { describe, expect, it } from 'bun:test';
import { Tiny } from './support/tiny';

// An aim with its first step in a site and the rest of it outside, by whom the aim names there (OR-13941; AimLeft). The
// bell rung in the pit, with the yard still to be told, the page had led on into rooms not yet seen, or said that
// nothing there bore on it.
class Pit {
  static readonly toward = 'toward yard "Ring the pit bell, and tell {ada} in {yard}."';
  static readonly named = '"Ring at {floor}, and tell {ada} in {yard}."';
  static start(words: string): Promise<Tiny> {
    return Tiny.start(`
  Place pit "the pit" is site. Place yard "the yard" is room outdoors.
  Place floor "the pit floor" is room within pit. Place cut "the cut" is room within pit.
  Place low "the low road" is room within pit.
  Passage ladder "the ladder" is path between yard and floor. Passage crawl "the crawl" is path between floor and cut.
  Passage drift "the drift" is path between cut and low.
  Relation rang(). Relation told(group).
  Action ring "Ring the bell" at floor { Requires not rang(). Time 1. On success { Assert rang(). } Result "It rings.". }
  Person ada "Ada" at yard { Role "a hewer". Ancestry human. Peaceable. Pronouns she. }
  Topic news with ada "Tell Ada that it rang" when rang() once { Says "'I heard,' says Ada.". On discuss { Assert told(ada). } }
  Objective bell when not (rang() and told(ada)) until rang() and told(ada) ${words}.
  Company party "You" of 1 at yard.
  Goal false.`, { horizon: ['services', 'inhabitants', 'people'], party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }] });
  }
  static gold(t: Tiny): string | undefined { return t.glance.acts.find(a => a.continues)?.label; }
}

describe('an aim whose first step is in a site, and the rest of it outside', () => {
  for (const [how, words] of [['by where it is toward', Pit.toward], ['by its words alone', Pit.named]] as const) {
    it(`leads out once that step is done, from any room of it: known ${how}`, async () => {
      const t = (await Pit.start(words)).follow('bell');
      await t.perform('go(t__ladder,t__floor)');
      expect(Pit.gold(t)).toBe('Ring the bell');
      await t.play('Ring the bell');
      const gold = [Pit.gold(t)];
      await t.perform('go(t__crawl,t__cut)');
      expect([...gold, Pit.gold(t)]).toEqual(['Out to the yard', 'Out to the yard']);
      await t.perform('travel:t__yard');
      expect(Pit.gold(t)).toBe('Talk to Ada');
    });
  }
  it('is not led out while a step of it is still wanting that nobody outside is for', async () => {
    const t = (await Pit.start(Pit.toward)).follow('bell');
    await t.perform('go(t__ladder,t__floor)');
    await t.perform('go(t__crawl,t__cut)');
    expect(Pit.gold(t)).not.toBe('Out to the yard');
    expect(Pit.gold(t)).toBeDefined();
  });
});
