import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { GoldBreach } from '../support/gold-breach';
import { AimAside } from '../../src/presentation/aim-aside';
import { SiteRest } from '../../src/presentation/site-rest';
import { AimSaid } from '../../src/presentation/aim-said';
import { Notebook } from '../../src/frame/notebook';
import { AimWaits } from '../../src/presentation/aim-waits';

// An aim that cannot lead says the reason its stand gives, and leads to what would meet it (OR-10378). Counted over
// twenty lives and three seeds followed by the page's leads (scripts/aim-census.ts), 351 turns of 1706 had said that
// what the aim waits on was still to be found, though the world held a reason each time. A class each here.
const gold = (t: Tiny) => t.gold.map(a => a.label);
const change = (t: Tiny, kind: 'assert' | 'retract', name: string, ...args: string[]) => {
  t.campaign.commitWorld(t.campaign.world.apply([{ kind, call: ModuleWriter.call(name, ...args) }]));
  return t.look();
};
const breach = (t: Tiny) => GoldBreach.of(t.campaign, t.glance, t.screen);

// The commoner's living, in small (data/standing/labour): the store hires by day, the house wants wood split at any
// hour. From the green after dark the gold had led into the store, and in the store there was nothing for the aim.
const town = `
  Place town "Holm" is settlement.
  Place yard "the yard" is room within town outdoors.
  Place shop "the store" is room within town indoors.
  Place inn "the inn" is room within town indoors.
  Passage door "the store's door" is door between yard and shop.
  Passage inn_door "the inn's door" is door between yard and inn.
  Company party "You" of 1 at yard. Initially Set quantity(party, gold) to 5.
  Person keeper "Branwen" at inn { Profession priest. Peaceable. Offers lodging "a pallet by the fire" for 1 coin. }
  Person levan "Levan" at shop { Role "the storekeeper". Ancestry human. Peaceable. Pronouns he. }
  Measure wages(group). Relation stacked(group).
  Action hire(actor: group, site: place) "Hire on at the store" {
    Requires able(actor) and at(actor, site) and at(actor, shop) and at(levan, shop) and not dark() and not weary(actor).
    On success { Increase wages(actor) by 3. } }
  Action split(actor: group, site: place) "Split wood" {
    Requires able(actor) and at(actor, site) and at(actor, inn) and not weary(actor) and not stacked(actor).
    On success { Increase wages(actor) by 2. } }
  Objective living when wages(party) < 20 toward shop "Earn your living: hire on at the store, or split wood at the inn.".
  Goal false.`;
const living = async () => await Tiny.start(town, { horizon: ['services', 'needs'], follow: 'living' });
describe('work to be had at certain hours', () => {
  it('leads to the store by day, and after dark to the wood at the house, from the green and from the store', async () => {
    const t = await living();
    expect(gold(t)).toEqual(['To the store']);
    change(t, 'assert', 'dark');
    expect(gold(t)).toEqual(['To the inn']);
    change(t, 'retract', 'dark');
    await t.play('To the store');
    change(t, 'assert', 'dark');
    expect(gold(t)).toEqual([expect.stringMatching(/yard|inn/)]);
    await t.play('To the yard', 'To the inn');
    expect(gold(t)).toEqual([expect.stringMatching(/Split wood|Branwen/)]);
    expect(breach(t)).toBeUndefined();
    // The aim's place known, where nothing leads there now its line says how far it is and by where.
    expect(AimAside.frontier(t.campaign, 't__inn', { aim: 't__living', source: 'toward', next: ['t__shop'] }, false))
      .toBe('The store is a few minutes from here, by the yard.');
  }, 30000);
  it('waits for the light where no work is to be had till then, and leads to a bed, never to the store', async () => {
    const t = change(await living(), 'assert', 't__stacked', 'party');
    change(t, 'assert', 'dark');
    expect(gold(t)).toEqual(['To the inn, for a bed']);
    expect(t.glance.need).toContain(AimWaits.light);
  }, 30000);
  // At 5 of 20 nothing had told the player whether it was done (OR-8040).
  it('says how far along it is, where it ends at a number, in the corner and in the Notes', async () => {
    const until = town.replace('when wages(party) < 20 toward', 'when able(party) until wages(party) >= 20 toward');
    for (const source of [town, until]) {
      const t = await Tiny.start(source, { horizon: ['services', 'needs'], follow: 'living' });
      expect(AimSaid.resting(t.screen)).toBe('Earn your living · 0 of 20');
      await t.play('To the store', 'Hire on at the store');
      expect(AimSaid.resting(t.screen)).toBe('Earn your living · 3 of 20');
      expect(Notebook.of(t.screen).groups.flatMap(g => g.notes.flatMap(n => n.facts.map(f => f.text)))).toContain('So far, 3 of 20.');
    }
  }, 30000);
  it('says who it waits for, where they are not there', async () => {
    const t = await living();
    await t.play('To the store');
    change(t, 'assert', 't__stacked', 'party'); change(t, 'retract', 'at', 't__levan', 't__shop');
    expect(t.glance.continuance).toMatchObject({ kind: 'frontier', said: 'Your aim waits for Levan, who is not here now.' });
    expect(breach(t)).toBeUndefined();
  }, 30000);
});

// "The way toward the sea-bank at {region__s4} is known, but nothing here goes on along it now" (a first walk of
// iscoed) told nothing of the way, and its place by no name.
const bank = (more = '') => `Place holm "Holm" is settlement. Place green "the green" is room within holm outdoors.
  Place lane "the drove lane" is room outdoors. Place bank "the sea-bank at {holm}" is room outdoors.
  Passage out "the lane" is path between green and lane taking 20 minutes.
  Passage down "the bank path" is path between lane and bank taking 30 minutes. ${more}
  Company party "You" of 1 at green.
  Objective see when at(party, green) toward bank "Look at the sea-bank.". Goal false.`;
describe('an aim whose place is known, and nothing here leads there', () => {
  const walked = async (more?: string, last: string[] = [], place = 'the sea-bank') => {
    const t = await Tiny.start(bank(more).replace('the sea-bank', place), { horizon: ['services', 'probing'] });
    const steps = ['go(t__out,t__lane)', 'go(t__down,t__bank)', 'go(t__down,t__lane)', ...last, 'go(t__out,t__green)'];
    await t.through(...steps);
    return t;
  };
  const said = (t: Tiny) => AimAside.frontier(t.campaign, 't__green', { aim: 't__see', source: 'toward', next: ['t__bank'] }, false);
  it('says how far it is and by where, its place by its whole name', async () => {
    expect(said(await walked())).toBe('The sea-bank at Holm is 50 minutes from here, by the drove lane.');
    // "The rat-runs is a few minutes from here" (OR-12918).
    expect(said(await walked(undefined, [], 'the sea-walls'))).toBe('The sea-walls at Holm are 50 minutes from here, by the drove lane.');
  });
  // At the ore pass, two rooms from the miner it had found, the page knew "no way there from here" (OR-11798).
  it('says so of someone too, by where the company knows them to be', async () => {
    const t = await walked('Person levan "Levan" at bank { Role "the bank-reeve". Ancestry human. Peaceable. Pronouns he. }');
    expect(AimAside.frontier(t.campaign, 't__green', { aim: 't__see', source: 'toward', next: ['t__levan'] }, false))
      .toBe('Levan is 50 minutes from here, by the drove lane.');
    // And is one, where the name ends as several do: "Arannis are 10 minutes from here".
    const healer = await walked('Person arannis "Arannis" at bank { Role "the healer". Ancestry human. Peaceable. Pronouns she. }');
    expect(AimAside.frontier(healer.campaign, 't__green', { aim: 't__see', source: 'toward', next: ['t__arannis'] }, false))
      .toBe('Arannis is 50 minutes from here, by the drove lane.');
  });
  it('says what bars the way, where no other is known', async () => {
    const t = await walked(`Thing gate "the bank gate" on down { State open "Open.". State locked blocking "It is locked.".
      Change shut_it "Shut the bank gate" from open to locked. }`, ['change_thing(t__gate_shut_it)']);
    expect(said(t)).toBe('The way toward the sea-bank at Holm is shut now. It is locked.');
  });
});

// Work taken in a room of the barrow under the woods, the stair to it never been down, and hidden till the stones over
// it are seen: five lives of twenty had stood about the town, some forty turns each, told that nothing bore on it.
const woods = (hidden = '', aim = 'Objective aim when not been(party, back) toward back "Clear the beetles out of the back-stone.".') => `
  Place green "the green" is room outdoors.
  Place edge "the edge of the woods" is room outdoors.
  Place stones "the fallen stones" is room outdoors.
  Place stair "the stair under the stones" is room underground 1 down.
  Place barrow "the barrow" is site.
  Place mouth "the forecourt" is room within barrow underground 1 down.
  Place back "the back-stone" is room within barrow underground 1 down.
  Passage path "the path" is path between green and edge.
  Passage ride "the old ride" is path between edge and stones.
  Passage steps "the steps between the stones" is stair between stones and stair hidden until door.
  Passage way_in "the way in" is door between stair and mouth.
  Passage through "the low way" is path between mouth and back.
  Entity door: fact "Steps go down between the stones.".
  ${hidden || 'Observe seen at stones when true "Between two stones, steps go down into the dark." teaches door.'}
  Company party "You" of 1 at green.
  ${aim}
  Goal false.`;
const goes = async (kyr: string, most = 8) => {
  const t = await Tiny.start(kyr, { horizon: ['probing'], follow: 'aim' }), out: string[] = [];
  while (out.length < most && t.gold[0]?.command && /^go\(/.test(t.gold[0].command)) {
    expect(breach(t)).toBeUndefined();
    await t.perform(t.gold[0].command);
    out.push(t.where()!.slice(3));
  }
  return { t, out };
};
describe('an aim in a place no known way comes to', () => {
  it('leads there a step at a time, as each is come to', async () => {
    expect((await goes(woods())).out).toEqual(['edge', 'stones', 'stair', 'mouth', 'back']);
  }, 30000);
  it('leads so where the aim waits on the company to have been there, its words naming no such place', async () => {
    const deed = `Relation proven(group). Rule done when been(party, stair) and not proven(party) { Assert proven(party). }
      Objective aim when not proven(party) "Do a deed below the green.".`;
    expect((await goes(woods('', deed))).out).toEqual(['edge', 'stones', 'stair']);
  }, 30000);
  // Down a chute into a cellar, the way told of begins at the green, and no way known goes back to it: the way out of
  // the cellar is the step, where there is one alone (OR-11798: Wrayford's guild cellar, and the aim lost there).
  const cellar = (more = '') => woods().replace('Company party', `
    Place cellar "the cellar" is room indoors. Place lane "the back lane" is room outdoors.
    Place well "the well-room" is room indoors.
    Passage chute "the chute" is shaft between green and cellar one way.
    Passage out "the cellar steps" is stair between cellar and lane.
    Passage round "the lane" is path between lane and green. ${more}
    Company party`);
  const dropped = async (more?: string) => {
    const t = await Tiny.start(cellar(more), { horizon: ['probing'], unread: true });
    await t.perform('go(t__chute,t__cellar)');
    return gold(t.follow('aim'));
  };
  it('leads by the one way out of where no way known goes back', async () => {
    expect(await dropped()).toEqual(['To the back lane']);
    expect(await dropped('Passage niche "the niche" is doorway between cellar and well.')).toEqual([]);
  }, 30000);
  // A way only a skill would find is no way whoever told of the place told of.
  it('says the way is not known where it lies hidden, and leads to nothing found out for the company', async () => {
    const { t, out } = await goes(woods('Observe seen at stones as sign noticed by lore when true "A draught comes up from somewhere." teaches door.'));
    expect(out).toEqual([]);
    expect(t.glance.need).toContain('You do not know the way to the back-stone yet.');
    expect(breach(t)).toBeUndefined();
  }, 30000);
});

// The heir's debt: no act meets it, only the day and the coin in the purse then.
describe('an aim that ends on a day', () => {
  const debt = (coin: number) => `Place yard "the yard" is room outdoors.
    Company party "You" of 1 at yard. Initially Set quantity(party, gold) to ${coin}.
    Relation called(group).
    Event met when watch(clock) >= 576 and not called(party) and quantity(party, gold) >= 100 "He is paid." then {
      Assert called(party). Decrease quantity(party, gold) by 100. }
    Event unmet when watch(clock) >= 576 and not called(party) and quantity(party, gold) < 100 "He is not." then {
      Assert called(party). }
    Objective aim when not called(party) "Keep 100 coin for your house's creditor.".
    Goal false.`;
  it('says the day, and the coin it wants then', async () => {
    const said = async (coin: number) => (await Tiny.start(debt(coin), { horizon: ['belongings'], follow: 'aim' })).glance.need;
    expect(await said(100)).toContain('Your aim waits for its day, in 4 days. You have the 100 coin it wants.');
    expect(await said(40)).toContain('Your aim wants 100 coin in 4 days. You have 40.');
  }, 30000);
});

// A thing to be mended before a day is no wait for that day: the sea-gate of Iscoed, before the spring tide.
it('says no day to wait for where something else would end the aim', async () => {
  const t = await Tiny.start(`Place yard "the yard" is room outdoors. Place gate "the sea-gate" is room outdoors.
    Company party "You" of 1 at yard. Relation mended(group). Relation flooded(group).
    Action mend(actor: group, site: place) "Mend the gate" {
      Requires able(actor) and at(actor, site) and at(actor, gate). On success { Assert mended(actor). } }
    Rule floods when watch(clock) >= 864 and not flooded(party) { Assert flooded(party). }
    Objective aim when not mended(party) and not flooded(party) "Mend the sea-gate before the spring tide.".
    Goal false.`, { horizon: ['belongings'], follow: 'aim' });
  expect(t.glance.need ?? []).not.toContainEqual(expect.stringMatching(/its day/));
}, 30000);

// What is left of the site the aim names held by dwellers beyond the company: said at the room before them, and from a
// dead end of it, where the page had said the site was still to be explored, or nothing at all.
describe('an aim in a site whose way on is held', () => {
  const hold = `
    Place moor "the moor" is room outdoors.
    Place hold "the old hold" is site.
    Place hall "the hall" is room within hold indoors.
    Place recess "the recess" is room within hold indoors.
    Place den "the den" is room within hold indoors.
    Passage arch "the arch" is door between moor and hall.
    Passage niche "the niche" is doorway between hall and recess.
    Passage gap "the gap" is doorway between hall and den.
    Person brutes "the brutes of the den" at den { Role "brutes". Species ogre. Numbers 4. Level 6.
      Temperament savage. Lair den. }
    Company party "You" of 1 at moor.
    Relation found(group). Objective aim when not found(party) "Find what is lost in {hold}.".
    Goal false.`;
  it('says so, in the room before them and in a dead end', async () => {
    const t = await Tiny.start(hold, { horizon: ['inhabitants', 'canon'],
      party: [{ name: 'Odile', raceId: 'human', classId: 'warrior' }], follow: 'aim', unread: true });
    await t.play('>t__hall', '>t__recess');
    expect(t.glance.need).toContain(SiteRest.past('the old hold', { alone: true }));
    await t.play('>t__hall');
    expect(t.glance.need).toContain(SiteRest.past('the old hold', { alone: true }));
    expect(gold(t)).toEqual([]);
  }, 30000);
});

// The contract that holds each class wherever it is walked (GoldRounds: the twenty lives).
describe('the gold\'s contract, of reasons', () => {
  it('is broken by the generic line where the aim names a place, and by gold into a place that denies the aim', async () => {
    const t = await Tiny.start(woods(), { horizon: ['probing'], follow: 'aim' }), g = t.glance;
    const plain = g.acts.map(a => ({ ...a, continues: undefined }));
    const said = (x: string) => ({ ...g, acts: plain, need: [x], continuance: { kind: 'frontier' as const, said: x } });
    expect(GoldBreach.of(t.campaign, said(AimAside.unfound), t.screen)).toMatch(/names t__back/);
    expect(GoldBreach.of(t.campaign, said('You do not know the way to the back-stone yet.'), t.screen)).toBeUndefined();
    const led = GoldBreach.led(t.campaign, g);
    expect(led).toMatchObject({ gold: 'To the edge of the woods', at: 't__green' });
    await t.play('To the edge of the woods');
    expect(GoldBreach.denied(t.campaign, led, said(AimAside.unmapped))).toMatch(/^gold on .* from t__green/);
    expect(GoldBreach.denied(t.campaign, led, t.glance)).toBeUndefined();
  }, 30000);
});
