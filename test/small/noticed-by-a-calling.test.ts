import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// What one calling notices that no other does (OR-11385): the band next door, whose own way past it is the easier for
// it; and a thing wrong under a town's roof, which whoever keeps the house is the better for being shown.
const den = `
  Place hall "the hall" is room at 0, 0.
  Place den "the den" is room at 1, 0.
  Passage arch "the arch" is doorway between hall and den taking 1 minute.
  Company party "You" of 1 at hall.
  Person gang "the wolves" at den { Role "wolves". Species wolf. Numbers 2. Temperament territorial. }
  Initially Assert bandSort(gang, sort_beast). Goal false.`;
const houses = `
  Place town "Ley" is settlement.
  Place lane "the lane" is room within town at 0, 0 outdoors.
  ${[['inn', 'inn_talk', 'Finnan'], ['shop', 'shop_talk', 'Wat'], ['shrine', 'shrine_talk', 'Mel']].map(([id, talk, name], i) => `
  Place ${id} "the ${id}" is room within town at ${i + 1}, 0 indoors.
  Passage to_${id} "the door" is doorway between lane and ${id} taking 1 minute.
  Person k_${id} "${name}" at ${id} { Role "a keeper". Peaceable. Pronouns she. Sells lamp_oil for 3 coin from 6. }
  Initially Assert hearsTalk(k_${id}, town, ${talk}).`).join('')}
  Company party "You" of 1 at lane.
  Goal false.`;
class Noticed {
  static start(kyr: string, classId: string, seed = 's0', horizon = ['inhabitants']) {
    return Tiny.start(kyr, { horizon, seed, party: [{ name: 'Averil', raceId: 'human', classId, level: 2 }] });
  }
  static act(t: Tiny, name: string) { return t.session.campaign.offered().find(o => o.id.startsWith(name)); }
  static told(t: Tiny) { return (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' '); }
  static go(t: Tiny, to: string) {
    return t.perform(t.session.campaign.offered().find(o => o.id.startsWith('go(') && o.id.endsWith(`,t__${to})`))!.id);
  }
  static holds(t: Tiny, name: string, ...of: string[]) { return t.world.test(ModuleWriter.call(name, ...of)); }
}
describe('what a calling notices', () => {
  it('is said of the band next door, once a day, to that calling alone, and makes its way past the easier', async () => {
    const ranger = await Noticed.start(den, 'ranger'), warrior = await Noticed.start(den, 'warrior'), mage = await Noticed.start(den, 'mage');
    for (const t of [ranger, warrior, mage]) { await t.perform('wait'); }
    expect(Noticed.told(ranger)).toContain('There are droppings by the way to the den, full of fur.');
    expect(Noticed.told(warrior)).toContain('The floor of the den is clawed');
    expect([Noticed.holds(mage, 'artRead', 't__gang', 'party'), /droppings|clawed/.test(Noticed.told(mage))]).toEqual([false, false]);
    await Noticed.go(ranger, 'den');
    expect(Noticed.act(ranger, 'try_art(')!.id).toContain('dc_easy');
    await ranger.perform('wait');
    expect(Noticed.told(ranger)).not.toContain('droppings');
  });
  it('is one thing wrong in one kind of house, shown to its keeper for what that house gives', async () => {
    const said: Record<string, string> = {};
    for (const classId of ['warrior', 'thief', 'mage', 'ranger', 'cleric', 'monk']) {
      const t = await Noticed.start(houses, classId, 's0', ['roles']);
      for (const house of ['inn', 'shop', 'shrine']) {
        await Noticed.go(t, house);
        const row = Noticed.act(t, 'show_wrong(');
        if (row) {
          said[classId] = `${house}: ${row.name}`;
          await t.perform(row.id);
          expect([classId, Noticed.holds(t, 'warmTo', `t__k_${house}`, 'party'), !!Noticed.act(t, 'show_wrong(')]).toEqual([classId, true, false]);
          const given = { inn: () => Noticed.holds(t, 'onTheHouse', 't__k_inn', 'party'), shop: () => Noticed.holds(t, 'haggledDown', 't__k_shop'),
            shrine: () => t.world.number(ModuleWriter.call('quantity', 'party', 'rations')) >= 2 }[house]!;
          expect([classId, given()]).toEqual([classId, true]);
        }
        await Noticed.go(t, 'lane');
      }
    }
    expect(said).toEqual({ warrior: 'inn: Show the rotten door-bar to Finnan', thief: 'inn: Show the scratched lock to Finnan',
      mage: 'shop: Say what is in the jar to Wat', ranger: 'shop: Point out the bad hides to Wat',
      cleric: 'shrine: Trim the smoking lamp with Mel', monk: 'shrine: Set right the hip of Mel' });
  }, 20000);
});
