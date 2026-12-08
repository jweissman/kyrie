import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { AimSaid } from '../../src/presentation/aim-said';
import { HeldActs } from '../../src/presentation/held-acts';

// The row that takes an aim up is said by its act, never by the aim's statement (OR-6900), and never stands beside
// the way it leads by (OR-6901). On the lost sister's first page the four had read "Your sister went into the fallen
// stones" (the aim's first clause, how things stand) beside "To the fallen stones under the beeches" (the way there).
const world = (aim: string) => `
  Place yard "the yard" is room at 0, 0 outdoors.
  Place stones "the fallen stones" is room at 1, 0 outdoors.
  Passage gate "the gate" is path between yard and stones.
  Company party "You" of 1 at yard.
  Person wat "Wat" at yard { Role "a carter". Ancestry human. Peaceable. Pronouns he. }
  Objective gone when true toward stones "${aim}".
  Entity named: fact "Where she went". Initially Assert established(named). Initially Assert knows(party, named).
  Initially Assert leadsTo(named, stones).
  Goal false.`;

describe('the row that takes an aim up', () => {
  it('is said by what the aim bids, its "there" the place, and the way there is not beside it', async () => {
    const t = await Tiny.start(world('Your sister went into the fallen stones, and did not come out. '
      + 'Search there for any sign of her.'), { horizon: ['probing', 'inhabitants'] });
    const take = t.glance.acts.find(a => a.command === 'follow:t__gone');
    expect(take).toMatchObject({ label: 'Resolve to search the fallen stones', note: 'take it up as your aim' });
    // The way to the stones is the aim's gold once it is taken up; until then it is among the place's ways only.
    expect(t.glance.acts.filter(a => /stones/.test(a.label)).map(a => a.command)).toEqual(['follow:t__gone']);
    // Nor filled back into the four the page draws (Offers.scene).
    expect(t.glance.offer?.primary.filter(a => /stones/.test(a.label)).map(a => a.choice)).toEqual(['follow:t__gone']);
    await t.perform(take!.command!);
    expect(t.glance.acts.some(a => /stones/.test(a.label) && a.command !== 'follow:t__gone')).toBe(true);
  });
  it('is said by taking it up where the aim only says how things stand, its words beside it', async () => {
    const t = await Tiny.start(world('Fifty coin by market day, owed to Wat.'), { horizon: ['probing', 'inhabitants'] });
    const take = t.glance.acts.find(a => a.command === 'follow:t__gone');
    expect(take).toMatchObject({ label: HeldActs.taking, note: 'Fifty coin by market day' });
  });
  it('reads an act only from a verb that bids, never from a name or a statement', () => {
    expect(AimSaid.act('Look along the road between Mistshaw and Millholm for your father.')).toBe('Look for your father');
    expect(AimSaid.act('Linnet Pennard is in labour at the mill.')).toBeUndefined();
    expect(AimSaid.act('The dead man\'s map marks Ironkeep, with a cross at its door. Search there.', 'Ironkeep'))
      .toBe('Search Ironkeep');
    // A later sentence that leans on the one before is no act alone.
    expect(AimSaid.act('The brothers want the old writing. Find what is written there of it.')).toBeUndefined();
  });
});
