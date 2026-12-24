import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Gold on through a site's rooms been to, toward the rest of it (OR-7363). With the first deep varied by seed, lives
// played on into its second levels, and there the gold went quiet. From the barrow's robbers' camp, a dead end, back
// in the forecourt every way on had been along, and the lead read the aim as here ("Nothing here bears on your aim
// now") while the long passage led on to the cross-chamber not yet been in: twelve acts with nothing gold. In the dead
// end itself the way back out was never gold, being the way the company came. Now, every way from here been along,
// the rest of the site (AimLeading.rest) is the lead's, its first step gold; and out of a dead end, the one way there
// is (no round: nothing beyond it to go back for). The snare's safe handling: test/features/world/gold-to-help, its
// snare.
// A hold off its door: its hall, a dead-end crack, a passage on to a store, and the aim's jar in a deep under it not
// yet found (as the jar of day lies in the halls below the barrow).
const hold = () => `
  Place moor "the moor" is room at 0, 0 outdoors.
  Place hold "the hold" is site at 1, 0.
  Place door "the door of the hold" is room within hold at 0, 0 outdoors.
  Place hall "the hall" is room within hold at 1, 0 indoors.
  Place crack "a spy-crack" is room within hold at 1, 1 indoors.
  Place passage "the passage" is room within hold at 2, 0 indoors.
  Place store "the store" is room within hold at 3, 0 indoors.
  Passage track "the moor track" is path between moor and door.
  Passage way_in "the way in" is door between door and hall.
  Passage cleft "a cleft in the wall" is path between hall and crack.
  Passage arch "an arch" is path between hall and passage.
  Passage low "a low way" is path between passage and store.
  Place deep "the deep under the hold" is site at 4, 0.
  Place vault "the vault" is room within deep at 0, 0 indoors.
  Passage stair "a stair down" is path between store and vault.
  Company party "You" of 1 at door.
  Thing jar "the jar of day" at vault { State kept "A jar stands sealed.". }
  Relation brought(entity).
  Objective jar when not brought(jar) toward jar "Find the jar of day, down under {hold}.".
  Goal false.`;
const golden = (t: Tiny) => t.gold.map(a => a.label);

describe('gold on through a site\'s rooms been to', () => {
  it('leads from a room whose every way has been along on toward a room not yet been to', async () => {
    const t = await Tiny.start(hold(), { horizon: ['probing'] });
    await t.follow('jar').play('To the hall', 'To the passage', 'To the hall', 'To a spy-crack', 'To the hall');
    expect(t.glance.continuance?.kind).toBe('gilded');
    expect(golden(t)).toEqual([expect.stringMatching(/passage/)]);
  });
  it('leads out of a dead end by the one way there is', async () => {
    const t = await Tiny.start(hold(), { horizon: ['probing'] });
    await t.follow('jar').play('To the hall', 'To the passage', 'To the hall', 'To a spy-crack');
    expect(golden(t)).toEqual([expect.stringMatching(/hall/)]);
  });
  // A mage of four hit points and her friend had been led on down to the bone hounds with two rooms of the barrow over
  // them unseen, and s4's warrior down the ore pass feet first to his death, the shaft beside it not yet looked at
  // (OR-11102, two led lives).
  it('leads on to the rest of the site before a way in among what could end the company', async () => {
    const bears = 'Person bears "the bears" at pit { Role "bears". Species bear. Numbers 3. Temperament territorial. Lair pit. }';
    const at = async (chute: string, more: string) => {
      const t = await Tiny.start(hold().replace('  Company party', `
  Place pit "the pit" is room within hold at 1, 2 underground.
  Passage chute "the chute" is shaft between crack and pit${chute}.
  ${more}
  Company party`), { horizon: ['probing', 'inhabitants'] });
      return t.follow('jar').play('To the hall', 'To a spy-crack');
    };
    for (const chute of ['', ' one way']) {
      expect(golden(await at(chute, bears))).toEqual([expect.stringMatching(/hall/)]);
      expect(golden(await at(chute, ''))).toEqual([expect.stringMatching(/pit/)]);
    }
  });
});
