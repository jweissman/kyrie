import { describe, expect, it } from 'bun:test';
import { SiteLooked } from '../../src/presentation/site-looked';
import { Tiny } from '../support/tiny';

// The order the rooms of a site are gone to by a company that knows of none what its aim waits on (SiteRest, OR-13052).
// On pufopude the gold went by the pipe gallery, a lair, before the wardens' hall, as near and quiet, and turned back
// for the hall from the far side of the lair; and from the foot of a stair it went for the room beside, by twenty
// minutes of pipe, before the hall two rooms off, and came back past the foot for it (impatient-presser-v3-9, P41 to
// P56: twenty-four pages up and down one stair).
const site = (more: string, at = 'colonnade') => `
  Place works "the old cisterns" is site.
  Place colonnade "the colonnade" is room within works indoors.
  Place gallery "the pipe gallery" is room within works indoors.
  Place hall "the wardens' hall" is room within works indoors.
  Passage lead "the lead pipes" is path between colonnade and gallery taking 2 minutes.
  Passage arch "the arch" is path between colonnade and hall taking 3 minutes.
  ${more}
  Company party "You" of 2 at ${at}.
  Relation brought(group).
  Objective glass when not brought(party) toward works "Bring the reading-glass up out of {works}.".
  Goal false.`;
const golds = (t: Tiny) => t.gold.map(a => a.label);
// Whether the gold's row says that it goes only to look (SiteLooked, OR-13521).
const looks = (t: Tiny) => t.gold.map(a => a.note === SiteLooked.said);
const start = async (kyr: string) => (await Tiny.start(kyr, { horizon: ['needs', 'inhabitants', 'conflict'],
  party: ['Wenna', 'Thea'].map(name => ({ name, raceId: 'human' as const, classId: 'warrior' as const })) }))
  .follow('glass');

describe('the rooms of a site still to be seen', () => {
  it('are led to by the quiet ones first, before one past a fight the company should win', async () => {
    const t = await start(site('Person rat "the rat" at gallery { Role "a rat". Species rat. Numbers 1. Level 1. '
      + 'Temperament territorial. Lair gallery. }'));
    expect([golds(t), looks(t), t.glance.need]).toEqual([['To the wardens\' hall'], [true], undefined]);
    await t.play('To the wardens\' hall');
    // Back for it: what the row answers of why it is gold names the room.
    expect([golds(t), looks(t)]).toEqual([['To the colonnade'], [false]]);
    expect(Object.values(t.glance.grounds!).flatMap(of => of.flatMap(g => g.signs ?? [])))
      .toEqual(['You have not seen the pipe gallery yet.']);
    await t.play('To the colonnade');
    expect(golds(t)).toEqual(['To the pipe gallery']);
  });
  // A choir's stone hummed the louder toward the tuning-room, and the gold went to the school, back, and to the
  // cantors' rooms, with no word there of why the tuning-room was not the way (OR-13442; impatient-presser-v3-11, P65
  // to P78).
  it('are led to with the reason said, where one beside this holds a fight the company could fall in', async () => {
    const t = await start(site('Person bears "the bears" at gallery { Role "bears". Species bear. Numbers 3. '
      + 'Temperament territorial. Lair gallery. }'));
    expect(golds(t)).toEqual(['To the wardens\' hall']);
    expect(t.glance.need).toEqual(['In the pipe gallery is a fight you could fall in. Not yet seen: the wardens\' hall.']);
  });
  // At the head of a stair not yet gone down, a returner was led back two rooms for the master sluice, frogs in it that
  // she should beat, the way down after her sister one press off (OR-13521; rt-18, 29 December, P188 to P203).
  it('are led to down a stair the company stands at the head of, before one behind it', async () => {
    const t = await start(site(`Place deep "the lower cistern" is level within works.
      Place floor "the cistern floor" is room within deep indoors.
      Passage winze "the winze" is path between hall and floor taking 1 minutes.
      Person rat "the rat" at gallery { Role "a rat". Species rat. Numbers 1. Level 1. Temperament territorial.
        Lair gallery. }`));
    await t.play('To the wardens\' hall');
    expect(golds(t)).toEqual(['Into the lower cistern']);
  });
  // At the shaft head and the head of the winze, somebody at the foot of each, s4's thief was led from the one to the
  // other on three trips, and down neither (OR-13540).
  it('are led to down either of two stairs, from the head of it, with a fight at the foot of both', async () => {
    const rat = (at: string) => `Person rat_${at} "the rat of the ${at}" at ${at} { Role "a rat". Species rat. Numbers 1.
      Level 1. Temperament territorial. Lair ${at}. }`;
    const t = await start(site(`Place deep "the lower cistern" is level within works.
      Place floor "the cistern floor" is room within deep indoors.
      Place sump "the sump" is room within deep indoors.
      Passage winze "the winze" is path between hall and floor taking 1 minutes.
      Passage shaft "the shaft" is path between gallery and sump taking 1 minutes.
      ${rat('floor')} ${rat('sump')}`));
    await t.play('To the pipe gallery', 'To the colonnade', 'To the wardens\' hall');
    expect(golds(t)).toEqual(['Into the lower cistern by the winze']);
    await t.play('To the colonnade', 'To the pipe gallery');
    expect(golds(t)).toEqual(['Into the lower cistern by the shaft']);
  });
  // The gold went to a dead end, a room's row beside it saying "the way deeper" (impatient-presser-v3-12, P30).
  it('are led to by the way the makers\' signs show, before a nearer one', async () => {
    const t = await start(site('Initially Assert leadsDeeper(colonnade, hall).'));
    expect([golds(t), looks(t)]).toEqual([['To the wardens\' hall'], [false]]);
  });
  // At an adit's crossing the first room was behind a barricade, and the page led by the old stope beside it, past
  // goblins, and turned back there for what lay behind the barricade: a mage went out and in until she fell (OR-13142).
  it('are led to by the bar across the way to the first of them, where it can be worked at here', async () => {
    const t = await start(site(`Thing heap "the barricade" on arch is scenery {
        State stood blocking "Barrels and a door stand heaped across the arch.". State down "The barrels lie about.".
        Change drag "Drag the barricade apart" from stood to down.
      }
      Person rat "the rat" at gallery { Role "a rat". Species rat. Numbers 1. Level 1. Temperament territorial.
        Lair gallery. }`));
    expect(golds(t)).toEqual(['Drag the barricade apart']);
    await t.play('Drag the barricade apart');
    expect(golds(t)).toEqual(['To the wardens\' hall']);
  });
  // In the old workings under s4's beeches a commoner of four hit points was led off a level, a room of it left past
  // goblins his three should beat, for the quiet foot of a winze, and what goes about the level under it killed him.
  it('are led to by those of the company\'s own level, before a quiet one of the next', async () => {
    const t = await start(site(`Place deep "the lower cistern" is level within works.
      Place floor "the cistern floor" is room within deep indoors.
      Place sump "the sump" is room within deep indoors.
      Passage winze "the winze" is path between colonnade and floor taking 1 minutes.
      Passage drain "the drain" is path between floor and sump taking 1 minutes.
      Person rat "the rat" at gallery { Role "a rat". Species rat. Numbers 1. Level 1. Temperament territorial.
        Lair gallery. }`));
    await t.play('To the wardens\' hall', 'To the colonnade');
    expect(golds(t)).toEqual(['To the pipe gallery']);
    // And once gone down, those of the level come to, before the one left above.
    await t.play('Into the lower cistern');
    expect(golds(t)).toEqual(['To the sump']);
  });
  // From an old stope the gold went to the ore pass, by the shaft head and its dwellers; at the shaft head it went
  // back, for a smithy four rooms off; and in the stope to the ore pass again, three times round (OR-13861; sisunitu).
  it('are led to alike from either side of somebody, and no open one beside is turned from', async () => {
    const rat = (at: string) => `Person rat_${at} "the rat of the ${at}" at ${at} { Role "a rat". Species rat. Numbers 1.
      Level 1. Temperament territorial. Lair ${at}. }`;
    const t = await start(site(`Place pass "the ore pass" is room within works indoors.
      Place yard "the yard" is room within works indoors.
      Place smithy "the smithy" is room within works indoors.
      Place deep "the lower cistern" is level within works.
      Place floor "the cistern floor" is room within deep indoors.
      Passage chute "the chute" is path between gallery and pass taking 2 minutes.
      Passage steps "the steps" is path between colonnade and yard taking 5 minutes.
      Passage porch "the porch" is path between yard and smithy taking 5 minutes.
      Passage shaft "the shaft" is path between gallery and floor taking 1 minutes.
      Thing wheel "the wheel" on shaft is scenery {
        State stood blocking "A wheel stands over the shaft.". State turned "The wheel is turned.".
        Change turn "Turn the wheel" from stood to turned.
      }
      ${rat('gallery')} ${rat('smithy')}`));
    await t.play('To the wardens\' hall', 'To the colonnade', 'To the yard', 'To the colonnade');
    const gone: string[] = [];
    for (let n = 0; n < 5; n++) { gone.push(golds(t)[0]!); await t.play(gone.at(-1)!); }
    expect(gone).toEqual(['To the pipe gallery', 'To the ore pass', 'To the pipe gallery', 'Turn the wheel',
      'Into the lower cistern']);
  });
  it('are led to by the nearest first, before one beside this room by a longer way', async () => {
    const t = await start(site(`Place foot "the foot of the stair" is room within works indoors.
      Place conduit "the conduit" is room within works indoors.
      Passage stair "the stair" is path between colonnade and foot taking 2 minutes.
      Passage pipe "the pipe" is path between foot and conduit taking 25 minutes.`, 'foot'));
    await t.play('To the colonnade', 'To the pipe gallery', 'To the colonnade', 'To the foot of the stair');
    expect(golds(t)).toEqual(['To the colonnade']);
    await t.play('To the colonnade', 'To the wardens\' hall', 'To the colonnade', 'To the foot of the stair');
    expect(golds(t)).toEqual(['To the conduit']);
  });
});
