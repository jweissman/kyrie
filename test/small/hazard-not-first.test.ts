import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Wounded } from '../support/wounded';

// In the runs under a town, four hit points left him, a1's ranger had the culvert, whose bad air does one to four, for
// the first of his four rows, two open ways after it; he pressed it, and died of it (OR-12516). A way whose worst could
// end the one who plays as they stand is not the first of the four with another row beside it; one they would live
// through stands where it did.
const runs = `
  Place runs "the runs" is room.
  Place drain "the old drain" is room.
  Place nest "the nest" is room.
  Passage culvert "the culvert" is crawl between runs and drain.
  Passage hole "the hole" is path between runs and nest.
  Company party "You" of 1 at runs.
  Hazard foul_air "Foul air" means "Deal (1d4) poison damage to ally unless constitution save against (11).".
  Thing air "the air in the culvert" on culvert {
    State foul dangerous "The culvert breathes out a stink of old water.".
    State clear "The air in the culvert is clean.".
    Hurts with foul_air when foul then foul.
  }
  Relation stood(group). Objective down when not stood(party) toward drain "Go down to {drain}.".
  Goal false.`;
const page = async (hp: number, kyr = runs) => {
  const t = await Tiny.start(kyr, { horizon: ['conflict', 'probing', 'belongings'],
    party: [{ name: 'Aud', raceId: 'human', classId: 'ranger' }] });
  Wounded.company(t.campaign, () => hp);
  return t.follow('down');
};
const rows = async (hp: number) => (await page(hp)).glance.acts.map(a => a.label);

describe('a way that could end the one who plays', () => {
  it('is not the first of the four with another beside it', async () => {
    const culvert = 'To the old drain — risk the air in the culvert';
    expect([await rows(4), await rows(5)]).toEqual([['To the nest', culvert], [culvert]]);
  });
  // What is done at a snare to be rid of it goes over nothing: it is led, gold and first, as it was. Put after another
  // way, the page had led by a row it drew in no gold (sixteen led lives: test/gold-rounds).
  it('leaves what is safely done at the snare on it where it stood', async () => {
    const set = 'Push the switch in with the pole\'s end, standing clear';
    const t = await page(4, runs.replace(/Thing air [\s\S]*?\n {2}}/, `Thing switch "the hidden switch" on culvert is scenery {
    State set dangerous "A boss is set in the wall where a hand would find it.".
    State sprung "The switch has gone off, on nothing.".
    Hurts with foul_air when set then sprung.
    Change push "${set}" from set to sprung.
  }
  Initially Assert state(switch, set).`));
    expect([t.gold.map(a => a.label), t.glance.acts[0]?.label]).toEqual([[set], set]);
  });
});
