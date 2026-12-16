import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ModuleWriter } from 'kyr-lang';

// A fact the aim waits on, seen only in what the company cannot read, leads to one who would teach it (OR-8840): two
// page-lead lives, a dwarf warrior and a thief, stood 82 and 75 turns in the first town with the frontier said every
// turn, the road-grant in the press wanting lore, while the steward would read it aloud ("Ask her to read the
// parchment in the press"). Where no one would, the frontier is said as before.
const hall = `
  Place town "Hythe" is settlement.
  Place hall "the hall" is room within town at 0, 0 indoors.
  Place muniments "the muniment room" is room within town at 1, 0 indoors.
  Passage door "the press-door" is door between hall and muniments.
  Company party "You" of 1 at hall.
  Person steward "the steward" at hall {
    Role "the Hall's steward". Ancestry human. Pronouns she. Level 1. Temperament tame.
  }
  Entity grant: fact "The road is the road's, fifty paces either side.".
  Thing deed "the road-grant" at muniments {
    State folded "A parchment folded in thirds, in the old script.".
    State read "The grant of the road.".
    Change read "Read the grant" from folded to read needing lore.
  }
  Observe deed_learned at muniments of deed as reading when state(deed, read) "It is older than the Hall." teaches grant.
  Topic reads with steward "Ask the steward to read the parchment" when not knows(party, grant) once {
    Says "She reads it aloud, going grey.".
    On discuss { Assert knows(actor, grant). }
  }
  Objective find when not knows(party, grant) toward muniments "Find the paper that says whose the road-wood is.".
  Goal false.`;
const party = [{ name: 'Brann', raceId: 'dwarf' as const, classId: 'warrior' as const }];
const on = ['inhabitants', 'probing'];
// The gold followed from where it is, the talk's question pressed inside it, until nothing is gold.
async function followed(t: Tiny, moves: number): Promise<string[]> {
  const said: string[] = [];
  for (let n = 0; n < moves && !t.campaign.world.test(ModuleWriter.call('knows', 'party', 't__grant')); n++) {
    t.follow('find');
    const gold = t.glance.acts.find(a => a.continues);
    said.push(gold ? gold.choice : `frontier: ${t.glance.continuance?.said ?? ''}`);
    if (!gold) { break; }
    await t.perform(gold.for ?? gold.command!);
  }
  return said;
}
describe('a fact seen only in what the company cannot read', () => {
  it('leads to the one who would read it, not a frontier at the press', async () => {
    const t = await Tiny.start(hall, { party, horizon: on });
    // Gone into the muniment room by hand, as the dwarf warrior had.
    await t.play('>t__muniments');
    expect(await followed(t, 6)).toEqual(['exit:t__hall', 't__steward#talk']);
    expect(t.campaign.world.test(ModuleWriter.call('knows', 'party', 't__grant'))).toBe(true);
  });
  it('is said a frontier still where no one would read it', async () => {
    const t = await Tiny.start(hall.replace(/ {2}Topic reads[^]*?\n {2}\}\n/, ''), { party, horizon: on });
    await t.play('>t__muniments');
    expect(await followed(t, 2)).toEqual(['frontier: The road-grant: it wants lore, and the company has none of it.']);
  });
});
