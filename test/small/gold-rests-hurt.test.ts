import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { GoldBreach } from '../support/gold-breach';
import { AimHurt } from '../../src/presentation/aim-hurt';
import type { Campaign } from '../../src/campaign/campaign';
import type { CreatureStore } from '../../src/creature-store';

// The gold into somewhere not yet been at low health (OR-10194; the impatient presser's first cold run, P138: at five
// of sixteen, the gold "down the winze" led into a hollow-stalker and a bear at once, nothing on the row). What lies
// there is not known, so its row cannot say what it risks: under half, a bed to be had leads first, gold, and says
// why; whole again, the way on leads. The barrow's mouth is not yet been to; the inn has a pallet for a coin.
const town = `
  Place town "Holm" is settlement at 0, 0.
  Place yard "the yard" is room within town at 0, 0 outdoors.
  Place inn "the inn" is room within town at 0, 1 indoors.
  Place mound "the barrow's mouth" is room at 2, 0 outdoors.
  Passage inn_door "the inn's door" is door between yard and inn.
  Passage track "the track to the barrow" is path between yard and mound.
  Company party "You" of 1 at yard. Initially Set quantity(party, gold) to 5.
  Person keeper "Branwen" at inn { Profession priest. Peaceable. Offers lodging "a pallet by the fire" for 1 coin. }
  Relation delved(group).
  Objective delve when not delved(party) toward mound "Go down into the barrow.".
  Goal false.`;
class Hurt {
  static async delving(): Promise<Tiny> {
    return (await Tiny.start(town, { horizon: ['services', 'needs'], party: [{ name: 'Tam', raceId: 'human',
      classId: 'warrior' }] })).follow('delve');
  }
  static to(t: Tiny, hp: (most: number) => number): Tiny {
    const c = t.campaign, store = (c as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire([c.readout.partyIds[0]!]);
    try {
      const me = lease.creatures[0]!;
      me.state.hp = hp(c.readout.creatures.find(x => x.id === me.id)!.state.hp);
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    return this.look(t, c);
  }
  private static look(t: Tiny, c: Campaign): Tiny { c.refreshProjection(); return t.look(true); }
}
describe('the gold at low health, the way on into somewhere not yet been', () => {
  it('leads on, whole', async () => {
    const t = await Hurt.delving();
    expect(t.gold.map(a => a.label)).toEqual(['To the barrow\'s mouth']);
  }, 30000);
  it('leads to a bed first under half, says why, and keeps its contract', async () => {
    const t = Hurt.to(await Hurt.delving(), most => Math.floor(most / 2) - 1);
    expect(t.gold.map(a => a.label)).toEqual(['To the inn']);
    expect(t.glance.need).toContain(AimHurt.said);
    expect(GoldBreach.of(t.campaign, t.glance, t.screen)).toBeUndefined();
    await t.play('To the inn');
    // Reaching the inn must keep the lead on the bed. The yard is already visited.
    expect(GoldBreach.of(t.campaign, t.glance, t.screen)).toBeUndefined();
    expect(t.gold[0]?.choice).toBe('t__keeper#talk');
    const bed = t.gold[0]?.for;
    expect(bed).toMatch(/^take_lodging\(/);
    await t.perform(bed!);
    expect(t.screen.party[0]!.hp).toBe(t.screen.party[0]!.maxHp);
    expect(t.gold.map(a => a.label)).toEqual(['To the yard']);
    await t.play('To the yard');
    expect(t.gold.map(a => a.label)).toEqual(["To the barrow's mouth"]);
  }, 30000);
});
