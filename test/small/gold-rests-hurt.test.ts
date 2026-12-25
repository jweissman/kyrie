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
  static async delving(...who: string[]): Promise<Tiny> {
    const company = town.replace('of 1 at yard', `of ${1 + who.length} at yard`);
    return (await Tiny.start(company, { horizon: ['services', 'needs'], party: ['Tam', ...who].map(name => ({ name,
      raceId: 'human' as const, classId: 'warrior' as const })) })).follow('delve');
  }
  // who: which of the company, the one who plays first.
  static to(t: Tiny, hp: (most: number) => number, who = 0): Tiny {
    const c = t.campaign, store = (c as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire([c.readout.partyIds[who]!]);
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
  // An heir led straight from the healer back to the barrow, Hob at one of twelve beside her, fell with him in the hall
  // of the bones (OR-11106). A friend only wounded is no stop: one blow from falling, they are.
  it('leads to a bed first for a friend one blow from falling, and names them; not for one with a wound', async () => {
    const t = Hurt.to(await Hurt.delving('Hob'), () => 1, 1);
    expect(t.gold.map(a => a.label)).toEqual(['To the inn']);
    expect(t.glance.need).toContain('Hob is hurt: rest before you go on into what you have not seen.');
    expect(GoldBreach.of(t.campaign, t.glance, t.screen)).toBeUndefined();
    const wounded = Hurt.to(await Hurt.delving('Hob'), most => Math.ceil(most / 2), 1);
    expect(wounded.gold.map(a => a.label)).toEqual(["To the barrow's mouth"]);
  }, 30000);
});

// With no aim followed (OR-10542, 28 December): s4's gold-follower at four of fourteen came out of the workings to the
// stair, whose two ways, both gone by, led in the order they are listed, the way in first, and went out, in, and
// stopped. Hurt so, the way toward the bed leads, and at the bed whoever gives it; whole, the ways lead as before.
// Plain, never gold: gold is an aim's alone.
const workings = `
  Place town "Holm" is settlement at 0, 0.
  Place inn "the inn" is room within town at 0, 0 indoors.
  Place store "the store" is room within town at 1, 1 indoors.
  Place yard "the yard" is room within town at 0, 1 outdoors.
  Place stair "the stair under the stones" is room within town at 0, 2 underground 1 down.
  Place dig "the old workings" is site within town at 0, 3.
  Place mouth "the mouth of the workings" is room within dig at 0, 3 underground 1 down.
  Passage inn_door "the inn's door" is door between inn and yard.
  Passage store_door "the store's door" is door between yard and store.
  Passage adit "the way in" is path between stair and mouth.
  Passage steps "the steps" is stair between yard and stair.
  Company party "You" of 1 at yard. Initially Set quantity(party, gold) to 5.
  Person keeper "Branwen" at inn { Profession priest. Peaceable. Offers lodging "a pallet by the fire" for 1 coin. }
  Goal false.`;
describe('a company badly hurt, with no aim followed', () => {
  const walked = async (...steps: string[]) => {
    const t = await Tiny.start(workings, { horizon: ['services', 'needs', 'discovery'], party: [{ name: 'Tam', raceId: 'human',
      classId: 'warrior' }] });
    for (const step of steps) { await t.perform(step); }
    return t;
  };
  const low = (most: number) => Math.floor(most / 2) - 1;
  const led = (t: Tiny) => t.glance.acts.map(a => a.label);
  const about = ['go(t__inn_door,t__inn)', 'go(t__inn_door,t__yard)', 'go(t__store_door,t__store)',
    'go(t__store_door,t__yard)', 'go(t__steps,t__stair)', 'go(t__adit,t__mouth)', 'search(t__mouth)'];
  it('is led from the stair up toward the bed, not in again, and plain', async () => {
    const t = Hurt.to(await walked(...about), low);
    await t.perform('go(t__adit,t__stair)');
    expect(led(t)[0]).toBe('Up to the yard');
    expect(t.gold).toEqual([]);
  }, 30000);
  // Whole, it had been led in again, the first of two ways both gone by; it is the way toward the town since OR-11106
  // (AimContinuity.unaimed), with nothing said of a hurt.
  it('is led toward the town too, whole, and told of no hurt', async () => {
    const t = await walked(...about, 'go(t__adit,t__stair)');
    expect(led(t)[0]).toBe('Up to the yard');
    expect(t.glance.need ?? []).not.toContain(AimHurt.said);
  }, 30000);
  it('is led at the bed to whoever gives it, before the shops not yet seen', async () => {
    const t = Hurt.to(await walked('go(t__inn_door,t__inn)'), low);
    expect(led(t)[0]).toBe('Talk to Branwen');
  }, 30000);
});
