import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import type { Frame } from '../../src/creation/protocol';
import { QuestionAsked } from '../../src/frame/question-asked';
import { Knowing } from '../../src/presentation/knowing';
import { Words } from '../../src/presentation/words';
import { Tiny } from '../support/tiny';

// What one calling notices that no other does (OR-11385): the band next door, whose own way past it is the easier for
// it; and a thing wrong under a town's roof, which whoever keeps the house is the better for being shown.
const den = `
  Place hall "the hall" is room.
  Place den "the den" is room.
  Place stair "the stair" is room.
  Passage foot "the foot of the stair" is doorway between stair and hall taking 1 minute.
  Passage arch "the arch" is doorway between hall and den taking 1 minute.
  Company party "You" of 1 at stair.
  Person gang "the wolves" at den { Role "wolves". Species wolf. Numbers 2. Temperament territorial. }
  Initially Assert bandSort(gang, sort_beast). Goal false.`;
const houses = `
  Place town "Ley" is settlement.
  Place lane "the lane" is room within town outdoors.
  ${[['inn', 'inn_talk', 'Finnan'], ['shop', 'shop_talk', 'Wat'], ['shrine', 'shrine_talk', 'Mel']].map(([id, talk, name]) => `
  Place ${id} "the ${id}" is room within town indoors.
  Passage to_${id} "the door" is doorway between lane and ${id} taking 1 minute.
  Person k_${id} "${name}" at ${id} { Role "a keeper". Peaceable. Pronouns she. Sells lamp_oil for 3 coin from 6. }
  Initially Assert hearsTalk(k_${id}, town, ${talk}).`).join('')}
  Company party "You" of 1 at lane.
  Goal false.`;
class Noticed {
  static start(kyr: string, classId: string, seed = 's0', of = ['inhabitants']) {
    return Tiny.start(kyr, { horizon: of, seed, party: [{ name: 'Averil', raceId: 'human', classId, level: 2 }] });
  }
  static act(t: Tiny, name: string) { return t.session.campaign.offered().find(o => o.id.startsWith(name)); }
  static told(t: Tiny) { return (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' '); }
  static go(t: Tiny, to: string) {
    return t.perform(t.session.campaign.offered().find(o => o.id.startsWith('go(') && o.id.endsWith(`,t__${to})`))!.id);
  }
  static holds(t: Tiny, name: string, ...of: string[]) { return t.world.test(ModuleWriter.call(name, ...of)); }
}
describe('what a calling notices', () => {
  // The page had said "Point out the wrong jar to Levan" back, its row again, for what was done (25 December).
  it('is told back as done, as each calling\'s own way past a band is', async () => {
    const t = await Noticed.start(houses, 'mage', 's0', ['roles', 'inhabitants']);
    const { entities } = t.session.campaign.module;
    const acts = entities.filter(e => ['callingeye', 'bandart'].includes(e.type))
      .map(e => e.type === 'bandart' ? e.name : `Tell Levan ${e.name}`);
    expect(acts.length).toBeGreaterThan(12);
    expect(acts.filter(act => !Words.echo(act).startsWith('You '))).toEqual([]);
  });
  it('is said of the band next door on coming in, once a day, to that calling alone, and makes its way past the easier', async () => {
    const ranger = await Noticed.start(den, 'ranger'), warrior = await Noticed.start(den, 'warrior'), mage = await Noticed.start(den, 'mage');
    for (const t of [ranger, warrior, mage]) { await Noticed.go(t, 'hall'); }
    expect(Noticed.told(ranger)).toContain('There are droppings by the way to the den, full of fur.');
    expect(Noticed.told(warrior)).toContain('The claw marks on the floor of the den all go backwards.');
    expect([Noticed.holds(mage, 'artRead', 't__gang', 'party'), /droppings|clawed/.test(Noticed.told(mage))]).toEqual([false, false]);
    await Noticed.go(ranger, 'den');
    expect(Noticed.act(ranger, 'try_art(')!.id).toContain('dc_easy');
    for (const to of ['hall', 'stair', 'hall']) {
      await Noticed.go(ranger, to);
      expect([to, Noticed.told(ranger).includes('droppings')]).toEqual([to, false]);
    }
  });
  // Said in the midst of an act, it was told in place of what a search had found, and broke off a wait.
  it('is never said of a band that comes next door while the company stands there', async () => {
    const t = await Noticed.start(den.replace('at den {', 'at stair {').replace('at stair.', 'at hall.'), 'ranger');
    await t.perform('wait');
    expect([Noticed.holds(t, 'artRead', 't__gang', 'party'), Noticed.told(t).includes('droppings')]).toEqual([false, false]);
  });
  // Each row says what is wrong, never of a thing nobody has been told of: "Point out the bad hides to Ziven"
  // (careful-reader-v3-13, P59; OR-12765).
  it('is one thing wrong in one kind of house, told to its keeper for what that house gives', async () => {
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
    expect(said).toEqual({ warrior: 'inn: Tell Finnan the door-bar is rotten', thief: 'inn: Tell Finnan the lock has been picked at',
      mage: 'shop: Tell Wat a jar is marked wrong', ranger: 'shop: Tell Wat the hides by the door have gone bad',
      cleric: 'shrine: Tell Mel the lamp over the altar is smoking', monk: 'shrine: Tell Mel you can set that hip right' });
  }, 20000);
  // Told after the sale, it had taken a coin off prices already paid (careful-reader-v3-16, P105; OR-13427).
  it('is what a trader\'s talk opens on, before Trade and what they ask to be asked, while it would lower their prices',
    async () => {
      const asks = ['road', 'weather', 'mill', 'bridge'].map(x => `Topic about_${x} with k_shop "Ask Wat about the ${x}"
        when true { Says "'It stands.'". }`).join(' ');
      const shop = async (classId: string) => {
        const t = await Noticed.start(houses.replace('Goal false.', `${asks} Goal false.`), classId, 's0', ['roles', 'services', 'people']);
        await Noticed.go(t, 'shop');
        const asked = () => QuestionAsked.settle(t.session, { screen: t.screen, leaf: t.leaf } as Frame).talk!;
        asked(); await t.perform('talk_to(t__k_shop)');
        return { t, asked };
      };
      const { t, asked } = await shop('ranger');
      expect(asked().rows.slice(0, 3).map(r => r.label))
        .toEqual(['Tell Wat the hides by the door have gone bad', 'Ask about the road', 'Trade']);
      await t.perform(Noticed.act(t, 'show_wrong(')!.id);
      expect(Knowing.cheaper(t.session.campaign, 't__k_shop', asked().rows)).toEqual([]);
      expect((await shop('warrior')).asked().rows[0]!.label).toBe('Ask about the road');
    });
});
