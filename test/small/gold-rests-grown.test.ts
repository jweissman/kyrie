import { describe, expect, it } from 'bun:test';
import { LevelEarned } from '../support/level-earned';
import { Tiny } from '../support/tiny';
import { GoldBreach } from '../support/gold-breach';
import { AimGrown } from '../../src/presentation/aim-grown';
import { LedAgain } from '../../src/presentation/led-again';
import { LedPages } from '../../src/presentation/led-pages';

// A level earned is taken at the next night under a roof, and nothing had led to one (OR-11141): kite's warrior had the
// second level's experience by her thirty-third move, went by the inn twice, and stood before what was beyond her,
// told "more seasoning, first", till the page led nowhere. Now the bed leads before the company sets out, and says why;
// a step of the aim's about the town stands; and what is beyond the company says what it wants, that night.
const town = `
  Place town "Holm" is settlement.
  Place yard "the yard" is room within town outdoors.
  Place inn "the inn" is room within town indoors.
  Place smithy "the smithy" is room within town indoors.
  Place barrow "the barrow" is site.
  Place mouth "the barrow's mouth" is room within barrow outdoors.
  Place hall "the hall of bones" is room within barrow indoors.
  Passage inn_door "the inn's door" is door between yard and inn.
  Passage smithy_door "the smithy door" is door between yard and smithy.
  Passage track "the track to the barrow" is path between yard and mouth.
  Passage stair "the stair" is path between mouth and hall.
  Company party "You" of 1 at yard. Initially Set quantity(party, gold) to 5.
  Person keeper "Branwen" at inn { Profession priest. Peaceable. Offers lodging "a pallet by the fire" for 1 coin. }
  Person smith "Osric" at smithy { Peaceable. }
  Relation delved(group). Relation heard(group).
  Objective delve when not delved(party) toward mouth "Go down into the barrow.".
  Objective ask when not heard(party) toward smithy "Ask at {smithy}.".
  Goal false.`;
class Grown {
  static async at(aim: string, world = town, ...who: string[]): Promise<Tiny> {
    const company = world.replace('of 1 at yard', `of ${1 + who.length} at yard`);
    return (await Tiny.start(company, { horizon: ['services', 'needs', 'inhabitants'], party: ['Tam', ...who].map(name =>
      ({ name, raceId: 'human' as const, classId: 'warrior' as const })) })).follow(aim);
  }
  // who: which of the company has the second level's experience, the one who plays first.
  static earned(t: Tiny, who = 0): Tiny {
    LevelEarned.by(t.campaign, who);
    return t.look(true);
  }
}
describe('a level earned and not yet taken', () => {
  it('leads to a bed before the company sets out, says why, and once it is taken the way on leads', async () => {
    const t = await Grown.at('delve');
    expect(t.gold.map(a => a.label)).toEqual(['To the barrow\'s mouth']);
    Grown.earned(t);
    expect(t.gold.map(a => a.label)).toEqual(['To the inn, for a bed']);
    expect(t.glance.need).toContain('You are ready for level 2: a night under a roof before you set out.');
    expect(GoldBreach.of(t.campaign, t.glance, t.screen)).toBeUndefined();
    await t.play('To the inn');
    expect(GoldBreach.of(t.campaign, t.glance, t.screen)).toBeUndefined();
    expect(t.gold[0]?.command).toMatch(/^take_lodging\(/);
    await t.perform(t.gold[0]!.command!);
    expect(t.screen.party[0]!.toward).toMatchObject({ level: 3, ready: false });
    await t.play('To the yard');
    expect(t.gold.map(a => a.label)).toEqual(['To the barrow\'s mouth']);
    expect(t.glance.need ?? []).toEqual([]);
  }, 30000);
  // The dead take a level and leave what was earned for it: he had it already, and no night gives it back (LevelDrain).
  // S0's warrior was led to the church's pallet thirty nights running, her friend drained in the barrow and "Ready for
  // level 2" at every waking (28 December).
  it('is none of a level that he holds, and the dead have taken from him', async () => {
    const t = Grown.earned(await Grown.at('delve', town, 'Hob'), 1);
    await t.play('To the inn');
    await t.perform(t.gold[0]!.command!);
    const holds = LevelEarned.drained(t.campaign, 1), { level, toward } = t.look(true).screen.party[1]!;
    expect([holds, level, toward?.level, toward?.ready]).toEqual([2, 1, 3, false]);
    expect(t.glance.acts.map(a => a.label)).not.toContainEqual(expect.stringMatching(/bed|pallet/));
  }, 30000);
  // From the woods to the shrine for the night, and at the shrine back to the woods, twice over: the stair the aim goes
  // to is the town's own, and the one way to it goes out of the town (gold-rounds, s0's thief; OR-13096).
  it('leads to a bed in the town before a place of the town that is come to only from outside it', async () => {
    const t = await Grown.at('vault', town.replace('"the barrow" is site', '"the barrow" is site within town')
      .replace('  Company party', `
  Place vault "the vault" is room within town underground.
  Passage lych "the lych way" is stair between mouth and vault.
  Objective vault when not been(party, vault) toward vault "Go down to {vault}.".
  Company party`));
    await t.play('To the inn', 'To the yard');
    Grown.earned(t);
    // Read the same from the town's own ground, from the site beside it (s0's fallen stones, OR-11545), and
    // from beside the bed, which it is led to take.
    const gold = () => [t.where(), ...t.gold.map(a => a.label)], led = [gold()];
    await t.play('Into the barrow'); led.push(gold());
    await t.perform(t.gold[0]!.command!); led.push(gold());
    expect(led).toEqual([['t__yard', 'To the inn, for a bed'], ['t__mouth', 'To the inn, for a bed'],
      ['t__inn', 'Take a pallet by the fire · 1 coin']]);
  }, 30000);
  it('names a friend whose level it is, and leads to no bed the company cannot pay for', async () => {
    const t = Grown.earned(await Grown.at('delve', town, 'Hob'), 1);
    expect(t.gold.map(a => a.label)).toEqual(['To the inn, for a bed']);
    expect(t.glance.need).toContain('Hob is ready for level 2: a night under a roof before you set out.');
    const poor = Grown.earned(await Grown.at('delve', town.replace('to 5.', 'to 0.')));
    expect(poor.gold.map(a => a.label)).toEqual(['To the barrow\'s mouth']);
  }, 30000);
  it('leaves the aim\'s step about the town, from the green and from beside the bed', async () => {
    const t = Grown.earned(await Grown.at('ask'));
    expect(t.gold.map(a => a.label)).toEqual(['To the smithy']);
    await t.play('To the inn');
    expect(t.gold.map(a => a.label)).toEqual(['To the smithy']);
  }, 30000);
  it('is what the company is told it wants before what is beyond it, in place of more seasoning', async () => {
    const held = town.replace('Goal false.', `Person dead "the restless dead" at hall {
      Role "bones, and awake". Species wolf. Numbers 4. Level 4. Lair hall. } Goal false.`)
      .replace('toward mouth', 'toward hall');
    const t = await Grown.at('delve', held);
    await t.play('To the barrow\'s mouth');
    const wants = () => t.glance.need?.find(n => /beyond|more than you can/.test(n));
    expect(wants()).toContain(AimGrown.more);
    Grown.earned(t);
    expect(wants()).toEndWith('a night under a roof first, for you are ready for level 2.');
    // And from that page on the gold goes to the night, what was said still said, till the level is taken (OR-11106).
    const gold = () => t.gold.map(a => a.label), said = 'a night under a roof first, for you are ready for level 2.';
    expect([gold(), t.glance.continuance?.said?.endsWith(said)]).toEqual([['Enter Holm, toward a bed'], true]);
    await t.play('To the yard');
    expect(gold()).toEqual(['To the inn, for a bed']);
    await t.play('To the inn');
    await t.perform(t.gold[0]!.command!);
    expect(t.screen.party[0]!.toward).toMatchObject({ level: 3, ready: false });
    expect(wants() ?? AimGrown.more).toContain(AimGrown.more);
  }, 30000);
  // A step of the aim's own in the room stood in is done before the way home; and no way home goes in among a band that
  // could end the company.
  const beyond = town.replace('Goal false.', `Person dead "the restless dead" at hall { Role "bones, and awake".
      Species wolf. Numbers 4. Level 4. Lair hall. }
    Relation rolled(group).
    Action roll(actor: group, to: place) "Roll a stone down into {to}" {
      Requires able(actor) and at(actor, mouth) and not rolled(actor) and at(dead, to). On success { Assert rolled(actor). } }
    Goal false.`).replace('toward mouth', 'toward hall');
  // s0's monk, five times between the back-stone and the stair's foot under it: the foot, where his aim stopped, led up
  // toward his bed, and the back-stone down again for what was still to be seen past the foot.
  it('is led home from a room whose way comes to such a stop too, and not on in for more of the site', async () => {
    const deep = town.replace('Goal false.', `Place porch "the porch" is room within barrow outdoors.
      Place cell "the side cell" is room within barrow indoors. Passage slab "the slab" is path between mouth and porch.
      Passage slit "the slit" is path between porch and cell. Goal false.`)
      .replace('between mouth and hall', 'between porch and hall').replace('toward mouth', 'toward hall');
    const from = async (earned: boolean) => {
      const t = await Grown.at('delve', deep);
      await t.play('To the barrow\'s mouth', 'To the porch');
      if (earned) { Grown.earned(t); }
      LedPages.keep(t.campaign, { again: LedAgain.page(t.page, [], [], { said: 'More hands first.', held: true, hands: 'more' }) });
      await t.perform('go(t__slab,t__mouth)');
      return [t.gold.map(a => a.label), t.glance.continuance?.said];
    };
    expect(await from(false)).toEqual([['To the porch'], 'More hands first. There is more of the barrow to be seen first.']);
    expect(await from(true)).toEqual([['Enter Holm, toward a bed'], 'More hands first.']);
  }, 30000);
  // Talirawe's warrior, a level won in the adit of the old workings (OR-12922): on to the crossing for the old stope,
  // and the crossing, the haulage way's dwellers past it, straight back toward a bed. Two rooms off, too.
  it('is led home from a room it would go back through to such a stop, and not on to it and straight back', async () => {
    const rooms = town.replace('Goal false.', `Place nave "the nave" is room within barrow indoors.
      Place cross "the crossing" is room within barrow indoors. Place pit "the pit" is room within barrow indoors.
      Place cell "the side cell" is room within barrow indoors. Passage arch "the arch" is path between nave and cross.
      Passage slit "the slit" is path between cross and cell. Passage drop "the drop" is path between hall and pit.
      Passage aisle "the aisle" is path between cross and hall. Initially Assert been(party, hall).
      Person dead "the restless dead" at hall { Role "bones, and awake". Species wolf. Numbers 4. Level 4. Lair hall. }
      Objective pit_seen when not been(party, pit) "Come to the bottom of the barrow.". Goal false.`)
      .replace('between mouth and hall', 'between mouth and nave');
    const t = await Grown.at('pit_seen', rooms), led = () => [t.where(), t.gold.map(a => a.label)];
    await t.play('To the barrow\'s mouth', 'To the nave', 'To the crossing', 'To the nave');
    expect(led()).toEqual(['t__nave', ['To the crossing']]);
    Grown.earned(t);
    expect(led()).toEqual(['t__nave', ['Out to the yard, toward a bed']]);
    expect(t.glance.need?.join(' ')).toEndWith('a night under a roof first, for you are ready for level 2.');
    await t.play('To the barrow\'s mouth');
    expect(led()).toEqual(['t__mouth', ['Enter Holm, toward a bed']]);
  }, 30000);
  it('leaves a step of the aim in the room first, and is led home once it is done', async () => {
    const t = Grown.earned(await Grown.at('delve', beyond));
    await t.play('>t__mouth');
    expect(t.gold).toEqual([]);
    expect(t.glance.acts.map(a => a.label)).toContain('Roll a stone down into the hall of bones');
    await t.play('Roll a stone down into the hall of bones');
    expect(t.gold.map(a => a.label)).toEqual(['Enter Holm, toward a bed']);
  }, 30000);
  it('is never led home in among a band that could end the company', async () => {
    const t = Grown.earned(await Grown.at('delve', beyond.replace('Relation rolled', `Person rook "Captain Rook" at yard {
      Role "a sell-sword". Ancestry human. Calling warrior. Level 8. Temperament territorial. Lair yard. }
      Relation rolled`).replace('of 1 at yard', 'of 1 at mouth')));
    expect(t.gold.map(a => a.label)).toEqual([]);
  }, 30000);
  // Nor is calling that band out a step of the aim's: at the foot of a barrow's stair a field marshal's one act upon
  // the gallery beyond her had kept the way up to a bed from being gold for six pages (OR-11781, s0's cleric).
  it('is led home though the band that is beyond the company can be roused from there', async () => {
    const world = town.replace('Goal false.', `Person dead "the restless dead" at hall { Role "bones, and awake".
      Species wolf. Numbers 4. Level 4. Temperament savage. Lair hall. } Goal false.`)
      .replace('toward mouth', 'toward hall');
    const t = Grown.earned((await Tiny.start(world, { horizon: ['services', 'needs', 'inhabitants', 'roles', 'conflict'],
      party: [{ name: 'Tam', raceId: 'human', classId: 'warrior', role: 'fieldmarshal' }] })).follow('delve'));
    await t.play('>t__mouth');
    expect(t.journey.choices().map(c => c.command?.split('(')[0])).toContain('rouse');
    expect(t.gold.map(a => a.label)).toEqual(['Enter Holm, toward a bed']);
  }, 30000);
  // Nor a look down the drop into it: over a great pipe "more hands first" was said for five pages, nobody named and
  // nothing gold, where a room off the page had led to whoever would come along (OR-12831, impatient-presser-v3-8).
  it('is led home though there is a look to be had down the drop to what is beyond it', async () => {
    const world = town.replace('Goal false.', `Person dead "the restless dead" at hall { Role "bones, and awake".
      Species wolf. Numbers 4. Level 4. Lair hall. } Goal false.`).replace('toward mouth', 'toward hall')
      .replace('"the stair" is path between mouth and hall', '"the great pipe" is shaft between mouth and hall one way');
    const t = Grown.earned((await Tiny.start(world, { horizon: ['services', 'needs', 'inhabitants', 'probing'],
      party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }] })).follow('delve'));
    await t.play('>t__mouth');
    expect(t.journey.choices().map(c => c.command?.split('(')[0])).toContain('look_down');
    expect(t.gold.map(a => a.label)).toEqual(['Enter Holm, toward a bed']);
  }, 30000);
  it('is not led to a night it has no coin for', async () => {
    const t = Grown.earned(await Grown.at('delve', beyond.replace('to 5.', 'to 0.')));
    await t.play('>t__mouth', 'Roll a stone down into the hall of bones');
    expect(t.gold.map(a => a.label)).toEqual([]);
  }, 30000);
});
