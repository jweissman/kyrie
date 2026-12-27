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
const rows = async (hp: number) => {
  const t = await Tiny.start(runs, { party: [{ name: 'Aud', raceId: 'human', classId: 'ranger' }] });
  Wounded.company(t.campaign, () => hp);
  return t.follow('down').glance.acts.map(a => a.label);
};

describe('a way that could end the one who plays', () => {
  it('is not the first of the four with another beside it', async () => {
    const culvert = 'To the old drain — risk the air in the culvert';
    expect([await rows(4), await rows(5)]).toEqual([['To the nest', culvert], [culvert]]);
  });
});
