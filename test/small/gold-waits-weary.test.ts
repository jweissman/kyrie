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
  Place town "Holm" is settlement.
  Place yard "the yard" is room within town outdoors.
  Place shop "the store" is room within town indoors.
  Place inn "the inn" is room within town indoors.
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
const living = async () => await Tiny.start(town, { horizon: ['services', 'needs'], follow: 'living' });
const assert = (t: Tiny, name: string, ...args: string[]) => {
  t.campaign.commitWorld(t.campaign.world.apply([{ kind: 'assert', call: ModuleWriter.call(name, ...args) }]));
  return t.look();
};
// With a bed to be had in the same room, "Wait until first light" had passed the night and left the company weary,
// with no word that waiting is not sleeping (OR-7991).
describe('a night waited out, weary, where there is a bed', () => {
  it('says that it was no sleep, and leads with the bed still; rested before it, it says nothing of sleep', async () => {
    const told = (t: Tiny) => t.leaf.exchange!.lines.map(l => l.text).join(' ');
    const said = 'You have waited, and not slept, and are weary still.';
    const wait = (t: Tiny) => t.perform(t.journey.choices().find(c => c.label.startsWith('Wait until first light'))!.command);
    const t = await living();
    await t.play('To the inn', '=23:00');
    assert(t, 'weary', 'party');
    expect(t.glance.acts.map(a => a.label)).toContainEqual(expect.stringMatching(/pallet by the fire/));
    await wait(t);
    expect(told(t)).toContain(said);
    expect(t.glance.acts.slice(0, 4).map(a => a.label)).toContainEqual(expect.stringMatching(/pallet by the fire/));
    const fresh = await living();
    await fresh.play('To the inn', '=23:00');
    await wait(fresh);
    expect(told(fresh)).not.toContain('slept');
  }, 30000);
});
describe('an aim whose every act is refused now', () => {
  it('is led to its place while the hire can be had', async () => {
    const t = await living();
    expect(t.gold.map(a => a.label)).toEqual(['To the store']);
  }, 30000);
  it('leads to a bed, weary, never to the store, and says it waits until the company has slept', async () => {
    const t = assert(await living(), 'weary', 'party');
    expect(t.gold.map(a => a.label)).toEqual(['To the inn, for a bed']);
    expect(t.glance.acts.map(a => a.label)).not.toContain('To the store');
    expect(t.glance.need).toContain(AimWaits.slept);
    await t.play('To the inn');
    expect(t.gold.map(a => a.label)).toEqual(['Take a pallet by the fire · 1 coin']);
  }, 30000);
  // To a bed, the night slept through till the hire can be had again (OR-10378; before, the reason was said and
  // nothing led to what would meet it).
  it('says it waits for the light in the dark, and leads to a bed till then, never to the store', async () => {
    const t = assert(await living(), 'dark');
    expect(t.glance.continuance).toMatchObject({ kind: 'gilded', said: AimWaits.light, need: true });
    expect(t.gold.map(a => a.label)).toEqual(['To the inn, for a bed']);
    expect(t.glance.need).toContain(AimWaits.light);
  }, 30000);
  // Two acts would further it and one can be had: the wood is split at the house while the store's hire is refused,
  // where the gold had gone to the store and to nothing (OR-13940).
  it('leads to the other act that furthers it, where that one can be done now', async () => {
    const wood = town.replace('Goal false.', `Place house "the house" is room within town indoors.
      Passage house_door "the house's door" is door between yard and house.
      Action split(actor: group, site: place) "Split wood" {
        Requires able(actor) and at(actor, site) and at(actor, house). Time 2. On success { Increase wages(actor) by 1. } Result "It is stacked.". }
      Goal false.`);
    const t = assert(await Tiny.start(wood, { horizon: ['services', 'needs'], follow: 'living' }), 'dark');
    expect(t.gold.map(a => a.label)).toEqual(['To the house']);
    await t.play('To the house');
    expect(t.gold.map(a => a.label)).toEqual(['Split wood']);
  }, 30000);
// What would further it is done where only somebody brings the company, and they do it by day alone: the aim waits for
// the light, as if the act were barred itself (OR-11317; Wrayford's hanged men, cut down on the leads the sergeant
// walks a mourner up to). Its place had led, and round it everything not yet seen.
const leads = town.replace('Objective living when wages(party) < 20 toward shop "Earn your living at the store.".', `
  Place gate "the gate" is building within town.
  Place roof "the leads" is room within gate outdoors.
  Place arch "the arch" is room within town outdoors.
  Place sill "the river sill" is room within town outdoors.
  Passage under "the arch way" is path between yard and arch. Passage out "the sill way" is path between arch and sill.
  Person sergeant "Gault" at arch { Peaceable. }
  Relation down(group).
  Action ask_up(actor: group, site: place) "Ask Gault to let you up on the leads" {
    Requires able(actor) and at(actor, site) and at(actor, arch) and not dark().
    Time 2 minutes.
    On success { Retract at(actor, arch). Assert at(actor, roof). }
    Result "He unlocks the door.".
  }
  Action cut(actor: group, site: place) "Cut them down" {
    Requires able(actor) and at(actor, site) and at(actor, roof).
    Time 2 minutes.
    On success { Assert down(actor). }
    Result "They come down.".
  }
  Objective bury when not down(party) toward gate "Bury the dead.".`);
describe('an aim done only where somebody brings the company', () => {
  it('leads to them by day, and in the dark waits for the light, a bed led to and never the ways round about', async () => {
    const t = await await Tiny.start(leads, { horizon: ['services', 'needs'], follow: 'bury' });
    await t.play('To the arch');
    expect(t.gold.map(a => a.label)).toEqual(['Ask Gault to let you up on the leads']);
    assert(t, 'dark');
    expect(t.glance.continuance).toMatchObject({ kind: 'gilded', said: AimWaits.light });
    expect(t.gold.map(a => a.label)).toEqual(['To the inn, for a bed']);
  }, 30000);
});
// So too where a rule tells of any thing's state (probing.kyr's opened_by_art, of whatever lock is opened by a spell):
// every act of the world that changes the state of anything had passed for a step of the aim, to be done now, and at
// Wrayford after dark the aim led by the chapel to the starling, back to the gate and on to the burned toll-house, and
// waited for nothing (OR-12845).
const rail = leads.replace('Relation down(group).', `Entity rail: entity "the rail".
  Entity hanging: condition "hanging". Entity cut_free: condition "cut down". Initially Assert state(rail, hanging).`)
  .replace('Assert down(actor)', 'Assert state(rail, cut_free)')
  .replace('when not down(party)', 'when state(rail, hanging)');
describe('an aim on the state of a thing, done only where somebody brings the company', () => {
  it('waits for the light in the dark, though a rule opens any lock by art', async () => {
    const t = await await Tiny.start(rail, { horizon: ['services', 'needs', 'probing'], follow: 'bury' });
    await t.play('To the arch');
    expect(t.gold.map(a => a.label)).toEqual(['Ask Gault to let you up on the leads']);
    assert(t, 'dark');
    expect(t.glance.continuance).toMatchObject({ kind: 'gilded', said: AimWaits.light });
    expect(t.gold.map(a => a.label)).toEqual(['To the inn, for a bed']);
  }, 30000);
});
// An aim weariness does not bar (OR-7537: at Finnan's, weary, the gold led on to the debt's expedition and passed the
// shrine's pallet by). The review of 9 December: a blocking bodily need outranks an aim whose acts are still possible
// but unwise now. Weary, with a bed to be had, the bed leads before the way out to the barrow, and says why; rested,
// the way out leads as ever. A company only ready to spend a development is not weary, and is not led to bed.
const barrow = town.replace('Objective living when wages(party) < 20 toward shop "Earn your living at the store.".',
  `Place mound "the barrow's mouth" is room outdoors.
  Passage track "the track to the barrow" is path between yard and mound.
  Relation delved(group).
  Objective delve when not delved(party) toward mound "Go down into the barrow.".`);
const delving = async () => await Tiny.start(barrow, { horizon: ['services', 'needs'], follow: 'delve' });
describe('an aim weariness does not bar', () => {
  it('leads to the barrow while the company is rested', async () => {
    const t = await delving();
    expect(t.gold.map(a => a.label)).toEqual(['To the barrow\'s mouth']);
  }, 30000);
  it('leads to a bed, weary, before the way out, and says to rest first', async () => {
    const t = assert(await delving(), 'weary', 'party');
    expect(t.gold.map(a => a.label)).toEqual(['To the inn, for a bed']);
    expect(t.glance.continuance).toMatchObject({ kind: 'gilded', said: AimWaits.rest });
  }, 30000);
  // For the bed itself: the repetition census's gold-follower had put eight questions to the priest first (OR-10347).
  it('leads to the bed let, never to what else there is to ask its keeper', async () => {
    const t = assert(await await Tiny.start(barrow.replace('  Goal false.', `
      Entity news: fact "The ford is up.".
      Topic asked with keeper "Ask Branwen for news" when true once {
        Says "'The ford is up,' says Branwen.". On discuss { Assert knows(actor, news). }
      }
      Goal false.`), { horizon: ['services', 'needs'], follow: 'delve' }), 'weary', 'party');
    await t.play('To the inn');
    expect(t.gold.map(a => a.command)).toEqual([expect.stringMatching(/^take_lodging\(/)]);
  }, 30000);
});
// The gold round the owner met (OR-8094; a commoner's life walked on a fresh seed): the day's hire, done once, had
// counted as done at the store, so the store led nothing for the aim; the page led away, the aim led back, and round
// four times, a torch bought at every turn. A hire the living counts on is its step again and again (AimActing).
describe('an act the aim counts on doing again', () => {
  it('is led again at the store once done, toward the twenty wages', async () => {
    const t = await living();
    await t.play('To the store', 'Hire on at the store');
    expect(t.campaign.history.at(-1)?.action).toMatch(/hire/);
    await t.play('To the yard', 'To the store');
    expect(t.gold.map(a => a.label)).toEqual(['Hire on at the store']);
  }, 30000);
});
});
