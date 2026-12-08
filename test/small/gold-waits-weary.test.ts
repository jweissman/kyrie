import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { AimWaits } from '../../src/presentation/aim-waits';

// The gold never leads to an aim's place when what would further it is refused there now by its own requirement
// (OR-7986), and a weary company is led to a bed (OR-7537). On the cold round of 7 December, after the second job
// ("Nobody will take you on again until you have slept"), WEARY, "To Holgar's salt-house — your aim" was still gold,
// and the player followed it there four times to find nothing to do. The hire wants the company not weary and the day
// not dark (labour.kyr's hire_store); read of that requirement, the aim waits, says so, and the bed leads.
const town = `
  Place town "Holm" is settlement at 0, 0.
  Place yard "the yard" is room within town at 0, 0 outdoors.
  Place shop "the store" is room within town at 1, 0 indoors.
  Place inn "the inn" is room within town at 0, 1 indoors.
  Passage door "the store's door" is door between yard and shop.
  Passage inn_door "the inn's door" is door between yard and inn.
  Company party "You" of 1 at yard. Initially Set quantity(party, gold) to 5.
  Person keeper "Branwen" at inn { Profession priest. Peaceable. Offers lodging "a pallet by the fire" for 1 coin. }
  Measure wages(group).
  Action hire(actor: group, site: place) "Hire on at the store" {
    Requires able(actor) and at(actor, site) and at(actor, shop) and not dark() and not weary(actor).
    Time 8.
    On success { Increase wages(actor) by 3. }
    Result "You stack sacks.".
  }
  Objective living when wages(party) < 20 toward shop "Earn your living at the store.".
  Goal false.`;
const living = async () => (await Tiny.start(town, { horizon: ['services', 'needs'] })).follow('living');
const assert = (t: Tiny, name: string, ...args: string[]) => {
  t.campaign.commitWorld(t.campaign.world.apply([{ kind: 'assert', call: ModuleWriter.call(name, ...args) }]));
  return t.look();
};
describe('an aim whose every act is refused now', () => {
  it('is led to its place while the hire can be had', async () => {
    const t = await living();
    expect(t.gold.map(a => a.label)).toEqual(['To the store']);
  }, 30000);
  it('leads to a bed, weary, never to the store, and says it waits until the company has slept', async () => {
    const t = assert(await living(), 'weary', 'party');
    expect(t.gold.map(a => a.label)).toEqual(['To the inn']);
    expect(t.glance.acts.map(a => a.label)).not.toContain('To the store');
    expect(t.glance.need).toContain(AimWaits.slept);
    await t.play('To the inn');
    expect(t.gold.map(a => a.label)).toEqual(['Talk to Branwen']);
  }, 30000);
  it('says it waits for the light in the dark, and leads nothing toward the store', async () => {
    const t = assert(await living(), 'dark');
    expect(t.glance.continuance).toEqual({ kind: 'frontier', said: AimWaits.light, need: true });
    expect(t.gold).toEqual([]);
    expect(t.glance.need).toContain(AimWaits.light);
  }, 30000);
});
