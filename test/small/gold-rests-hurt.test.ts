import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { GoldBreach } from '../support/gold-breach';
import { DeepSounds } from '../../src/world/deep/deep-sounds';
import { SiteRest } from '../../src/presentation/site-rest';
import { Homeward } from '../../src/presentation/homeward';
import { Outing } from '../../src/presentation/outing';
import type { Campaign } from '../../src/campaign/campaign';
import type { CreatureStore } from '../../src/creature-store';
import type { Screen } from '../../src/presentation/screen-types';

// The gold into somewhere not yet been at low health (OR-10194; the impatient presser's first cold run, P138: at five
// of sixteen, the gold "down the winze" led into a hollow-stalker and a bear at once, nothing on the row). What lies
// there is not known, so its row cannot say what it risks: under half, a bed to be had leads first, gold, and says
// why; whole again, the way on leads. The barrow's mouth is not yet been to; the inn has a pallet for a coin.
const town = `
  Place town "Holm" is settlement.
  Place yard "the yard" is room within town outdoors.
  Place inn "the inn" is room within town indoors.
  Place mound "the barrow's mouth" is room outdoors.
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
  static slay(t: Tiny, who: number): Tiny {
    const c = t.campaign, store = (c as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire([c.readout.partyIds[who]!]);
    try {
      const { state } = lease.creatures[0]!;
      state.hp = 0;
      state.conditions.push({ id: 'slain', remaining: 1, clock: 'until-removed' });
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
    expect(t.gold.map(a => a.label)).toEqual(['To the inn, for a bed']);
    expect(t.glance.need).toContain(Outing.hurt);
    expect(GoldBreach.of(t.campaign, t.glance, t.screen)).toBeUndefined();
    await t.play('To the inn');
    // Reaching the inn must keep the lead on the bed. The yard is already visited.
    expect(GoldBreach.of(t.campaign, t.glance, t.screen)).toBeUndefined();
    const bed = t.gold[0]?.command;
    expect(bed).toMatch(/^take_lodging\(/);
    await t.perform(bed!);
    expect(t.screen.party[0]!.hp).toBe(t.screen.party[0]!.maxHp);
    expect(t.gold.map(a => a.label)).toEqual(['To the yard']);
    await t.play('To the yard');
    expect(t.gold.map(a => a.label)).toEqual(["To the barrow's mouth"]);
  }, 30000);
  // Nor led off to a bed past the mending they have with them (OR-12445): pufopude's warrior, at five of twelve, was
  // led eight pages out of the workings to a pallet, "Let Tolman tend you: cast Cure Light Wounds" the third row of
  // each.
  it('leads to what mends them where they stand, before any walk to a bed', async () => {
    const tonic = town.replace('Goal false.', `Kind day_tonic "a day tonic" is consumable worth 3
      using "Heal (2d4) health to ally." described "A stoppered bottle of something warm.".
      Item tonic "a day tonic" is day_tonic at yard. Goal false.`);
    const t = (await Tiny.start(tonic, { horizon: ['services', 'needs'],
      party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }] })).follow('delve');
    await t.play('Take');
    Hurt.to(t, () => 2);
    expect(t.gold.map(a => a.label)).toEqual(['Tend yourself: use a day tonic']);
    expect(t.glance.need).toContain('You are hurt: see to it before you go on into what you have not seen.');
    expect(GoldBreach.of(t.campaign, t.glance, t.screen)).toBeUndefined();
    await t.perform(t.gold[0]!.command!);
    expect(t.screen.party[0]!.hp).toBeGreaterThan(2);
    expect(t.gold.map(a => a.label)).not.toContain('Tend yourself: use a day tonic');
  }, 30000);
  // Porthalen's warrior, hurt in the old drain with nothing known against the undercroft past it, was led three rooms
  // up to the corn-store's straw and down again, and the hour it took had the vault's keeper fall on her (OR-13412).
  it('leads on under a town, no longer way home put before the next place of it; and to a bed next door', async () => {
    const under = town.replace('Passage track "the track to the barrow" is path between yard and mound.', `
      Place cellar "the cellar" is room within town underground 1 down.
      Place drain "the old drain" is room within town underground 1 down.
      Passage hatch "the hatch" is stair between yard and cellar.
      Passage run "the run" is path between cellar and drain.
      Passage grate "the grate" is path between drain and mound.`)
      .replace('"the barrow\'s mouth" is room outdoors', '"the undercroft" is room within town underground 1 down');
    const t = (await Tiny.start(under, { horizon: ['services', 'needs'],
      party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }] })).follow('delve');
    for (const way of ['inn_door,t__inn', 'inn_door,t__yard', 'hatch,t__cellar', 'run,t__drain']) {
      await t.perform(`go(t__${way})`);
    }
    Hurt.to(t, most => Math.floor(most / 2) - 1);
    expect([t.glance.turn?.why, t.gold.map(a => a.label)]).toEqual(['hurt', ['To the undercroft']]);
  }, 30000);
  // An heir led straight from the healer back to the barrow, Hob at one of twelve beside her, fell with him in the hall
  // of the bones (OR-11106). A friend only wounded is no stop: one blow from falling, they are.
  it('leads to a bed first for a friend one blow from falling, and names them; not for one with a wound', async () => {
    const t = Hurt.to(await Hurt.delving('Hob'), () => 1, 1);
    expect(t.gold.map(a => a.label)).toEqual(['To the inn, for a bed']);
    expect(t.glance.need).toContain('Hob is hurt: rest before you go on into what you have not seen.');
    expect(GoldBreach.of(t.campaign, t.glance, t.screen)).toBeUndefined();
    const wounded = Hurt.to(await Hurt.delving('Hob'), most => Math.ceil(most * 3 / 4), 1);
    expect(wounded.gold.map(a => a.label)).toEqual(["To the barrow's mouth"]);
  }, 30000);
  // Read after 25 December's rule of under a quarter, a mage at one of four was led down again to what had felled her.
  // At four of fourteen and four of ten, two friends were led round five rooms of a second floor, told nothing
  // (OR-13730).
  it('counts a friend at a third, or at their last hit point, as one blow from falling', () => {
    const low = (hp: number, maxHp: number) => !!Outing.who('you', { place: {}, path: [], party: [
      { id: 'you', name: 'Ilse', hp: 9, maxHp: 9, conditions: [] },
      { id: 'mage', name: 'Bex', hp, maxHp, conditions: [] }] } as unknown as Screen);
    expect([low(1, 4), low(1, 3), low(4, 14), low(4, 12), low(4, 10), low(2, 4), low(1, 1)])
      .toEqual([true, true, true, true, false, false, false]);
  });
});

// What is left of a site past a fight the one who plays could fall in, and she not whole: a rest first, room by room
// out of it, and not back in from the next (s0's monk at six of nine, led on down to the foot of the stair, where she
// fell: the first hour, 24 December). Whole, the way at a risk is said, and hers to take.
const den = town.replace('  Company party', `
  Place isle "the isle" is room outdoors.
  Place dig "the old workings" is site.
  Place mouth "the mouth of the workings" is room within dig underground.
  Place hall "the long hall" is room within dig underground.
  Place pit "the pit" is room within dig underground.
  Passage adit "the adit" is path between mound and mouth.
  Passage drift "the drift" is path between mouth and hall.
  Passage gap "the gap" is path between hall and pit.
  Person goblins "the goblins" at pit { Role "a band". Species goblin. Numbers 2. Level 1. Temperament territorial. Lair pit. }
  Initially Assert drawable(goblins).
  ${DeepSounds.beside({ id: 'goblins', room: 'pit', temperament: 'territorial' }, ['hall']).join('\n')}
  Company party`).replace('toward mound "Go down into the barrow."', 'toward dig "Find what is in the old workings."');
describe('the gold hurt, what is left of a site past a fight that could fell the one who plays', () => {
  const walked = async (hp: (most: number) => number, more = '') => {
    const t = (await Tiny.start(den.replace('of 1 at yard', 'of 2 at yard').replace('Goal false.', `${more} Goal false.`), { horizon: ['services', 'inhabitants', 'probing'],
      party: [{ name: 'Sib', raceId: 'human', classId: 'mage' }, { name: 'Car', raceId: 'human', classId: 'warrior' }] }))
      .follow('delve');
    for (const to of ['track,t__mound', 'adit,t__mouth', 'drift,t__hall']) { await t.perform(`go(t__${to})`); }
    return Hurt.to(t, hp);
  };
  // Below, a hurt begins at half (OR-13282): less than that is no reason to turn back, and the way at a risk is said.
  it('leads to a rest first under half, out of the site and not back in, and says why; not for less, below', async () => {
    expect((await walked(most => Math.ceil(most * 3 / 4) - 1)).glance.need).not.toContain(Outing.hurt);
    const t = await walked(most => Math.ceil(most / 2) - 1), led: string[] = [];
    const whole = () => t.screen.party[0]!.hp === t.screen.party[0]!.maxHp;
    for (let n = 0; n < 6 && !whole(); n++) {
      expect(t.glance.need).toContain(Outing.hurt);
      expect(GoldBreach.of(t.campaign, t.glance, t.screen)).toBeUndefined();
      led.push(t.gold[0]!.label);
      await t.perform(t.gold[0]!.command!);
    }
    expect(led).toEqual(["Out to the barrow's mouth, toward a bed",
      'Make camp and sleep']);
    expect(t.gold.map(a => a.label)).toEqual(['Into the old workings']);
  }, 30000);
  // By day, at the inn: her host's bed was no need of hers above half, so the page led her out to the workings again.
  it('leads to the bed where she stands, and once whole on again', async () => {
    const t = await walked(most => Math.ceil(most * 3 / 4) - 1);
    for (const to of ['drift,t__mouth', 'adit,t__mound', 'track,t__yard', 'inn_door,t__inn']) { await t.perform(`go(t__${to})`); }
    expect(t.glance.need).toContain(Outing.hurt);
    expect(t.gold[0]?.command).toMatch(/^take_lodging\(/);
    expect(GoldBreach.of(t.campaign, t.glance, t.screen)).toBeUndefined();
    await t.perform(t.gold[0]!.command!);
    expect(t.glance.need ?? []).not.toContain(Outing.hurt);
  }, 30000);
  // Out in the town, nothing known to bear on another aim: the workings, set aside for their fight, were taken up again
  // over a room not yet seen, and led back to the same fight (OR-12375: two hours' road, fowigono's warrior).
  it('is no other work to take up while the page leads on to somewhere new', async () => {
    const more = `Place smithy "the smithy" is room within town indoors. Passage smithy_door "the smithy door" is door between yard and smithy.
      Entity slain: fact "The dragon is slain.". Objective dragon when true until knows(party, slain) "Slay it, beyond the march.".`;
    const t = await walked(most => most, more);
    for (const to of ['drift,t__mouth', 'adit,t__mound', 'track,t__yard']) { await t.perform(`go(t__${to})`); }
    const rows = () => t.look().glance.acts.map(x => x.choice);
    t.follow('dragon');
    expect(rows()).toContain('exit:t__smithy');
    expect(rows()).not.toContain('follow:t__delve');
  }, 30000);
  it('says the way at a risk whole, and leads out of the site for no hurt', async () => {
    const t = await walked(most => most);
    expect(t.gold).toEqual([]);
    expect(t.glance.continuance?.said).toMatch(/^Your aim's way on is to the pit, at a risk\.$/);
    // Read the same from where no known way joins the site: the monk, led to the shrine in the town, had been led
    // straight back in, unhealed.
    for (const from of ['t__hall', 't__yard', 't__isle']) {
      expect(SiteRest.risked(t, from, 't__dig')).toBe(true);
    }
  }, 30000);
});

// With no aim followed (OR-10542, 28 December): s4's gold-follower at four of fourteen came out of the workings to the
// stair, whose two ways, both gone by, led in the order they are listed, the way in first, and went out, in, and
// stopped. Hurt so, the way toward the bed leads, and at the bed whoever gives it; whole, the ways lead as before.
// Plain, never gold: gold is an aim's alone.
const workings = `
  Place town "Holm" is settlement.
  Place inn "the inn" is room within town indoors.
  Place store "the store" is room within town indoors.
  Place yard "the yard" is room within town outdoors.
  Place stair "the stair under the stones" is room within town underground 1 down.
  Place dig "the old workings" is site within town.
  Place mouth "the mouth of the workings" is room within dig underground 1 down.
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
    expect(led(t)[0]).toBe('Up to the yard, toward a bed');
    expect(t.gold).toEqual([]);
  }, 30000);
  // Whole, it had been led in again, the first of two ways both gone by; it is the way toward the town since OR-11106
  // (AimContinuity.unaimed), with nothing said of a hurt.
  it('is led toward the town too, whole, and told of no hurt', async () => {
    const t = await walked(...about, 'go(t__adit,t__stair)');
    expect(led(t)[0]).toBe('Up to the yard');
    expect(t.glance.need ?? []).not.toContain(Outing.hurt);
  }, 30000);
  it('is led at the bed to whoever gives it, before the shops not yet seen', async () => {
    const t = Hurt.to(await walked('go(t__inn_door,t__inn)'), low);
    expect(led(t)[0]).toBe('Take a pallet by the fire · 1 coin');
  }, 30000);
  // The dead are not hurt, and no bed mends them (OR-11696): a thief of s22, whole, her friend dead beside her, was led
  // to the same bed nine times running, by day and by night, and nothing came of any.
  it('is led to no bed by day for one of them who is dead', async () => {
    const t = await Tiny.start(workings.replace('of 1 at yard', 'of 2 at yard'), { horizon: ['services', 'needs', 'discovery'],
      party: ['Tam', 'Hob'].map(name => ({ name, raceId: 'human' as const, classId: 'warrior' as const })) });
    await t.perform('go(t__inn_door,t__inn)');
    expect(led(Hurt.to(t, () => 1, 1))[0]).toBe('Take a pallet by the fire · 1 coin');
    Hurt.slay(t, 1);
    expect(t.screen.party[1]!.conditions).toContain('Dead');
    expect(led(t)).not.toContain('Take a pallet by the fire · 1 coin');
  }, 30000);
});

// The aim's way held by what is beyond the company, the ways into what is not yet seen are still led, as for whoever
// has no aim: s0's warrior, at six of fourteen at the foot of the stair, was led on into the hall of the bones, and all
// three fell.
describe('a company badly hurt, its aim held off', () => {
  const held = workings.replace('  Company party', `
  Place hall "the troll's hall" is room within dig underground 1 down.
  Place vault "the vault" is room within dig underground 1 down.
  Place stope "the stope" is room within dig underground 1 down.
  Passage arch "the arch" is path between mouth and hall.
  Passage grille "the grille" is path between hall and vault.
  Passage drift "the drift" is path between mouth and stope.
  Person troll "the troll" at hall { Role "a troll". Species troll. Level 6. Temperament territorial. Lair hall. }
  Objective come when not been(party, vault) toward vault "Come to {vault}.".
  Company party`).replace('of 1 at yard', 'of 2 at yard');
  it('is led back toward the bed, not on into what it has not seen', async () => {
    const t = (await Tiny.start(held, { horizon: ['services', 'needs', 'inhabitants', 'probing'],
      party: ['Tam', 'Hob'].map(name => ({ name, raceId: 'human' as const, classId: 'warrior' as const })) })).follow('come');
    for (const to of ['steps,t__stair', 'adit,t__mouth', 'arch,t__hall', 'arch,t__mouth']) { await t.perform(`go(t__${to})`); }
    const led = () => t.glance.acts.map(a => a.label);
    expect(t.glance.need?.join()).toContain('the troll is there, and beyond the company as it is');
    expect(led()).toEqual(['To the stope']);
    Hurt.to(t, most => Math.floor(most / 2) - 1);
    // Gold, for it is the aim's next step now, and told why (OR-13331); the ways further in are among the place's.
    expect(led()).toEqual(['Out to the yard, toward a bed']);
    expect([t.gold.length, t.glance.need]).toEqual([1, expect.arrayContaining([Outing.hurt])]);
  }, 30000);
});

// Out of a site for a hurt, and on (OR-12462): from the forecourt of a barrow thorn's warrior was led out to the stair,
// and from the stair, the forecourt being a room she had seen, straight in again, twice round, nothing said there.
describe('the gold led out of a site for a hurt', () => {
  const deep = workings.replace('  Company party', `
  Place vault "the vault" is room within dig underground 1 down.
  Passage arch "the arch" is path between mouth and vault.
  Objective come when not been(party, vault) toward vault "Come to {vault}.".
  Company party`);
  const walked = async (...ways: string[]) => {
    const t = (await Tiny.start(deep, { horizon: ['services', 'needs'],
      party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }] })).follow('come');
    for (const way of ['inn_door,t__inn', 'inn_door,t__yard', 'steps,t__stair', 'adit,t__mouth', ...ways]) {
      await t.perform(`go(t__${way})`);
    }
    return t;
  };
  const low = (most: number) => Math.floor(most / 2) - 1;
  it('leads out of its first room, and says why', async () => {
    const t = Hurt.to(await walked(), low);
    expect(t.gold.map(a => a.label)).toEqual(['Out to the yard, toward a bed']);
    expect(t.glance.need).toContain(Outing.hurt);
  }, 30000);
  it('goes on to the bed from the page outside, saying why, and in again once mended', async () => {
    const t = await walked('adit,t__stair'), led: string[] = [];
    expect(t.gold.map(a => a.label)).toEqual(['Into the old workings']);
    Hurt.to(t, low);
    for (let n = 0; n < 6 && t.screen.party[0]!.hp < t.screen.party[0]!.maxHp; n++) {
      expect(t.glance.need).toContain(Outing.hurt);
      expect(GoldBreach.of(t.campaign, t.glance, t.screen)).toBeUndefined();
      led.push(t.gold[0]!.label);
      await t.perform(t.gold[0]!.for ?? t.gold[0]!.command!);
    }
    expect(led).toEqual(['Up to the yard, toward a bed', 'To the inn, for a bed', 'Take a pallet by the fire · 1 coin']);
    await t.play('To the yard');
    expect(t.gold.map(a => a.label)).toEqual(['Set out for the old workings']);
  }, 30000);
});

// Come home hurt to one's own bed, it is the step there: the same warrior was led out of his loft again, twice over, by
// the way he had come up.
describe('the hurt in their own room', () => {
  const cands = [{ choice: 'exit:inn', kind: 'way', whys: ['advance'], exit: 'inn' },
    { choice: 'company/0:Sleep in your own room', command: 'sleep_own_room(party,loft,loft)', kind: 'other',
      does: 'sleep_own_room', whys: ['night', 'home'], label: 'Sleep in your own room', marks: [] }];
  const led = Homeward.mend(undefined as never, { people: [] } as never, cands as never, { who: 'party', dying: false });
  it('are led to sleep there before they are led out by the way they came', () => {
    expect(led?.choice).toBe('company/0:Sleep in your own room');
  });
});

// Told of a man at Brookwatch who might come along, a debtor of kahitude, whole, was led for him into Silverford's inn,
// the nearer bed (OR-13411). What the way home is wanted for is asked with it.
describe('the way home, a bed on the road nearer than the town', () => {
  const road = `
    Place holm "Holm" is settlement.
    Place yard "the yard" is room within holm outdoors.
    Place ford "the ford" is room outdoors.
    Place wayside "the wayside inn" is room indoors.
    Passage lane "the lane" is path between yard and ford.
    Passage door "the door" is door between ford and wayside.
    Person keeper "Branwen" at wayside { Profession innkeeper. Peaceable. Offers lodging "a pallet by the fire" for 1 coin. }
    Company party "You" of 1 at yard. Initially Set quantity(party, gold) to 5.
    Goal false.`;
  it('goes to the bed for a bed, and to the town for the town', async () => {
    const t = await Tiny.start(road, { horizon: ['services', 'needs'],
      party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }] });
    for (const way of ['lane,t__ford', 'door,t__wayside', 'door,t__ford']) { await t.perform(`go(t__${way})`); }
    const to = new Map(t.screen.exits.map(e => [e.id, e.destination.id]));
    const ways = t.screen.exits.map(e => ({ choice: e.id, kind: 'way', exit: e.id, whys: [], label: e.id, marks: [] }));
    const goes = (want: 'bed' | 'town') =>
      to.get(Homeward.way(t.campaign, t.screen, ways as never, want).bed?.exit ?? '');
    expect([goes('bed'), goes('town')]).toEqual(['t__wayside', 't__yard']);
  }, 30000);
});
