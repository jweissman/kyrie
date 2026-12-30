import { describe, expect, it, spyOn } from 'bun:test';
// The world first: Kyr's entry (packages/kyr-lang/src/index) cannot be the first of the language loaded, which the
// light's parts, reading through the knowledge door, would make it (OR-952).
import { Tiny } from '../support/tiny';
import { CompanyLight } from '../../src/presentation/company-light';
import { Lights } from '../../src/process';
import { QuestionAsked } from '../../src/frame/question-asked';
import { ChoicePrice } from '../../src/presentation/choice-price';
import { Played } from '../support/played';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: ['belongings', 'services'], ...options });

// A lantern sold with nothing to burn in it says so (CL-62, S3-0: one bought at Mabel's before the gate-well was never
// offered as a light, the provisions saying "1 torch, 2 candles to spare"): the sale, the pack and the provisions
// say it wants oil; with a flask of oil it is filled and lit in the dark, first.
const shop = `
  Place shop "the shop" is room.
  Place cellar "the cellar" is room underground.
  Passage stair "the stair" is passage between shop and cellar.
  Initially Assert unlit(cellar).
  Person mabel "Mabel" at shop { Role "a chandler". Ancestry human. Peaceable. Pronouns she.
    Sells lantern for 7 coin from 2. Sells lamp_oil for 1 coin from 6. Sells dagger for 2 coin from 2. }
  Company party "You" of 1 at shop.
  Goal false.`;
class Lantern {
  // Or by one in her own clothes, no kit: no torch or candle in her pack, as in Ilse's on the weir route, nor a
  // spell of light ready, which would be one to hand (Lights.wanted).
  static async bought(own = false): Promise<Tiny> {
    const t = await start(shop, own ? { party: [{ name: 'Ilse', raceId: 'elf', classId: 'thief', outfit: 'own' }] } : {});
    t.journey.coin(20);
    return t.look();
  }
  // What stands beside it on the counter, before it is bought.
  static async beside(t: Tiny): Promise<string | undefined> {
    for (const press of ['focus:talk:t__mabel', 'focus:trade:on']) { await Played.perform(t.session, press); }
    const { question } = QuestionAsked.drawn(t.session, { screen: t.look().screen, leaf: t.leaf });
    await Played.perform(t.session, 'focus:place');
    return ChoicePrice.beside(question.talk!.rows.find(r => /lantern/.test(r.label))!);
  }
  static note(t: Tiny): string | undefined { return t.screen.items.find(i => i.kind === 'lantern')?.kept; }
}

describe('a lantern bought', () => {
  it('without oil, says so at the sale, in the pack and in the provisions', async () => {
    const t = await Lantern.bought();
    // Seven coin had bought one, and then that nobody had oil for it was told (impatient-presser-v3-11, P30).
    expect(await Lantern.beside(t)).toBe('a light; it burns lamp oil · you have no oil');
    await t.play('Buy › A lantern');
    expect(t.journey.latest).toContain('It burns oil, and none of you carries any.');
    expect(t.journey.latest).not.toContain('goes into the pack');
    expect(Lantern.note(t)).toBe('for light · burns lamp oil, none to spare');
    // What can be worn or held is not put on by being bought, and the sale says so: two hundred coin had gone on a pair
    // of boots, found in the pack ten presses later (impatient-presser-v3-13, P52 to P64; OR-13639).
    await t.play('Buy › A dagger');
    expect(t.journey.latest).toContain('It goes into the pack, not yet worn or in hand.');
    await t.perform('go(t__stair,t__cellar)');
    expect(t.screen.expedition.light).toContain('a lamp, and no oil for it');
    expect(t.journey.choices().some(c => /^Fill a lantern/.test(c.label))).toBe(false);
  });
  it('with a flask of oil, is told plainly, and is filled and lit in the dark', async () => {
    const t = await Lantern.bought();
    await t.play('Buy › A flask of lamp oil');
    expect(await Lantern.beside(t)).toBe('a light; it burns lamp oil');
    await t.play('Buy › A lantern');
    expect(t.journey.latest).not.toContain('none of you carries any');
    expect(Lantern.note(t)).toBeUndefined();
    await t.perform('go(t__stair,t__cellar)');
    expect(t.screen.expedition.light).not.toContain('no oil');
    expect(t.journey.choices().some(c => /^Fill a lantern/.test(c.label))).toBe(true);
  });
  // The lantern in one pack and its oil in another (OR-685, cold plays 1, 3 and 4: the buy rows had handed the lantern
  // to Hugh and the oil to Orryn, and it was never offered to be lit): it is filled from the other's flask and lit.
  it('in one pack, its oil in another\'s, is filled from it and lit', async () => {
    const t = await start(shop.replace('of 1 at shop', 'of 2 at shop'), { party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' },
      { name: 'Bek', raceId: 'dwarf', classId: 'cleric' }] });
    t.journey.coin(20); t.look();
    await t.play('Buy › A flask of lamp oil', 'Buy › A lantern');
    const owner = (kind: string) => t.world.related('ownedItem').find(r => t.world.one('itemKind', r.args[0]!) === kind)?.args[1];
    const oil = t.world.related('ownedItem').find(r => t.world.one('itemKind', r.args[0]!) === 'lamp_oil')!.args[0]!;
    const other = owner('lantern') === 't__member_party_1' ? 't__member_party_2' : 't__member_party_1';
    if (owner('lamp_oil') !== other) { await t.perform(`transfer_item(${oil},${other})`); }
    expect([owner('lantern'), owner('lamp_oil')]).not.toContain(undefined);
    expect(owner('lantern')).not.toBe(owner('lamp_oil'));
    await t.perform('go(t__stair,t__cellar)');
    expect(t.screen.expedition.light).not.toContain('no oil');
    const fill = t.journey.choices().find(c => /^Fill a lantern\b/.test(c.label));
    expect(fill).toBeDefined();
    await t.perform(fill!.command);
    expect(owner('lamp_oil')).toBeUndefined();
    expect(t.screen.expedition.light).toContain('lantern');
  });
  // With the lantern and its oil in the pack, the company has a light to hand, as with a torch: the dark ahead sends
  // it to no one to buy one (the weir route: Ilse led up from the gate-well to the guest-hall for a light, and back).
  it('with its oil, is a light to hand: nothing sends the company to buy one', async () => {
    const t = await Lantern.bought(true);
    await t.play('Buy › A lantern');
    const reads = spyOn(Lights as unknown as { carried(): boolean }, 'carried');
    try {
      expect(CompanyLight.of(t.campaign, t.screen).unlit).toBeDefined();
      const before = reads.mock.calls.length;
      await t.perform('wait');
      expect(CompanyLight.of(t.campaign, t.screen).unlit).toBeDefined();
      expect(reads.mock.calls.length).toBe(before);
      await t.play('Buy › A flask of lamp oil');
      expect(CompanyLight.of(t.campaign, t.screen)).toEqual({});
      expect(reads.mock.calls.length).toBeGreaterThan(before);
    } finally { reads.mockRestore(); }
  });
});
