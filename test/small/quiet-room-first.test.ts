import { describe, expect, it } from 'bun:test';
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
const start = async (kyr: string) => (await Tiny.start(kyr, { horizon: ['needs', 'inhabitants', 'conflict'],
  party: ['Wenna', 'Thea'].map(name => ({ name, raceId: 'human' as const, classId: 'warrior' as const })) }))
  .follow('glass');

describe('the rooms of a site still to be seen', () => {
  it('are led to by the quiet ones first, before one past a fight the company should win', async () => {
    const t = await start(site('Person rat "the rat" at gallery { Role "a rat". Species rat. Numbers 1. Level 1. '
      + 'Temperament territorial. Lair gallery. }'));
    expect(golds(t)).toEqual(['To the wardens\' hall']);
    await t.play('To the wardens\' hall');
    expect(golds(t)).toEqual(['To the colonnade']);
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
    // And of a fight it should win, or a room that nobody is in, nothing is said.
    for (const by of ['', 'Person rat "the rat" at gallery { Role "a rat". Species rat. Numbers 1. Level 1. '
      + 'Temperament territorial. Lair gallery. }']) {
      expect((await start(site(by))).glance.need).toBeUndefined();
    }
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
