import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { AimSaid } from '../../src/presentation/aim-said';

// The row that takes an aim up is said by its act, never by the aim's statement (OR-6900), and never stands beside the
// way it leads by (OR-6901): the two are one row, which takes it up and goes (OR-13284). On the lost sister's first
// page the four had read "Your sister went into the fallen stones" (the aim's first clause, how things stand) beside
// "To the fallen stones under the beeches" (the way there).
const world = (aim: string, toward = 'stones') => `
  Place yard "the yard" is room outdoors.
  Place stones "the fallen stones" is room outdoors.
  Passage gate "the gate" is path between yard and stones.
  Company party "You" of 1 at yard.
  Person wat "Wat" at yard { Role "a carter". Ancestry human. Peaceable. Pronouns he. }
  Objective gone when true toward ${toward} "${aim}".
  Entity named: fact "Where she went". Initially Assert established(named). Initially Assert knows(party, named).
  Initially Assert leadsTo(named, stones).
  Goal false.`;

describe('the row that takes an aim up', () => {
  it('is said by what the aim bids, its "there" the place, and the way there is not beside it', async () => {
    const t = await Tiny.start(world('Your sister went into the fallen stones, and did not come out. '
      + 'Search there for any sign of her.'), { horizon: ['probing', 'inhabitants'] });
    const take = t.glance.acts.find(a => a.aim === 't__gone');
    expect(take).toMatchObject({ label: 'Set out to search the fallen stones', note: 'To the fallen stones' });
    expect(t.glance.acts.filter(a => /stones/.test(a.label))).toEqual([take!]);
    // Nor filled back into the four the page draws (Offers.scene).
    expect(t.glance.offer?.primary.filter(a => /stones/.test(a.label)).map(a => a.choice)).toEqual([take!.choice]);
    await t.perform(take!.command!);
    expect([t.where(), t.screen.aims?.find(a => a.followed)?.id]).toEqual(['t__stones', 't__gone']);
  });
  // A wager's words are a taunt, and bid nothing: its row had been the way to the green, no word on it of the wager,
  // and a life come on one had no aim to take up on its first page (OR-13528).
  it('is said by where the aim leads where its words bid nothing, and takes it up as it goes', async () => {
    const t = await Tiny.start(world('Twelve coin says you will not go down into the fallen stones.'),
      { horizon: ['probing', 'inhabitants'] });
    const take = t.glance.acts.find(a => a.aim === 't__gone');
    expect(take).toMatchObject({ label: 'Set out for the fallen stones', note: 'To the fallen stones', takes: true });
    await t.perform(take!.command!);
    expect([t.where(), t.screen.aims?.find(a => a.followed)?.id]).toEqual(['t__stones', 't__gone']);
  });
  // Bought a torch of Holgar with the rats' job in hand, a life had gone to the shrine by the market street, the first
  // way of the rats' as well, and followed the rats.
  it('takes nothing up by a journey elsewhere, whose first way out of here is the aim\'s', async () => {
    const town = `Place town "Holm" is settlement.
      ${['yard', 'lane', 'chapel', 'store'].map(x => `Place ${x} "the ${x}" is room within town outdoors.`).join('\n')}
      Passage gate "the gate" is path between yard and lane. Passage porch "the porch" is path between lane and chapel.
      Passage hatch "the hatch" is path between lane and store. Company party "You" of 1 at yard.
      Objective rats when not been(party, store) toward store "Go to {store}.". Goal false.`;
    const go = async (command: string) => {
      const t = await Tiny.start(town, { horizon: ['inhabitants'] });
      for (const way of ['gate,t__lane', 'porch,t__chapel', 'porch,t__lane', 'gate,t__yard']) {
        await t.perform(`go(t__${way})`); t.follow();
      }
      t.look();
      expect(t.glance.acts[0]).toMatchObject({ aim: 't__rats', command: 'go(t__gate,t__lane)', takes: true });
      await t.perform(command);
      return [t.where(), t.screen.aims?.find(a => a.followed)?.id];
    };
    expect(await go('travel:t__chapel')).toEqual(['t__chapel', undefined]);
    expect(await go('go(t__gate,t__lane)')).toEqual(['t__lane', 't__rats']);
  });
  // "Take up this aim" had stood lit on five pages of a blind run at 390 wide, where the words beside it are dropped,
  // and had not said which (OR-12065).
  it('is said by whom or what the aim is about where it only says how things stand, its words beside it', async () => {
    // With no way out of the yard: a way there is the row (HeldWay).
    const take = async (aim: string, toward?: string) => (await Tiny.start(world(aim, toward).replace(/Passage gate .*/, ''),
      { horizon: ['probing', 'inhabitants'] }))
      .glance.acts.find(a => a.command === 'follow:t__gone');
    expect(await take('Fifty coin by market day, owed to {wat}.', 'wat'))
      .toMatchObject({ label: 'Resolve to see about Wat', note: 'Fifty coin by market day' });
    expect(await take('Fifty coin by market day.'))
      .toMatchObject({ label: 'Resolve to see about the fallen stones', note: 'Fifty coin by market day' });
  });
  // Word of a boat brought to the one who waited for it, the row had been the first of every page of a life after it,
  // from the quay to the gallery, about a bear nobody there had named (OR-14399).
  it('leads where whoever it is about is, and is under More where nobody and nothing of it is', async () => {
    const owed = (at: string) => `
      Place yard "the yard" is room outdoors.
      Place lane "the lane" is room outdoors.
      Place loft "the loft" is room outdoors.
      Passage gate "the gate" is path between yard and lane.
      Company party "You" of 1 at yard.
      Person ann "Ann" at yard { Role "a smith". Ancestry human. Peaceable. Pronouns she. }
      Topic news with ann "Ask Ann what there is to mend" when true once { Says "'Nothing,' says Ann.". }
      Person wat "Wat" at ${at} { Role "a carter". Ancestry human. Peaceable. Pronouns he. }
      Objective gone when true toward wat "Fifty coin by market day, owed to {wat}.".
      Goal false.`;
    const rows = async (at: string) => {
      const { glance } = await Tiny.start(owed(at), { horizon: ['probing', 'inhabitants'] });
      const named = (all: readonly { label: string }[] = []) => all.map(a => a.label)
        .filter(l => l.includes('see about Wat'));
      return [named(glance.offer?.primary), named(glance.offer?.rest)];
    };
    expect(await rows('yard')).toEqual([['Resolve to see about Wat'], []]);
    expect(await rows('loft')).toEqual([[], ['Resolve to see about Wat']]);
  });
  it('reads an act only from a verb that bids, never from a name or a statement', () => {
    expect(AimSaid.act('Look along the road between Mistshaw and Millholm for your father.')).toBe('Look for your father');
    expect(AimSaid.act('Linnet Pennard is in labour at the mill.')).toBeUndefined();
    expect(AimSaid.act('The dead man\'s map marks Ironkeep, with a cross at its door. Search there.', 'Ironkeep'))
      .toBe('Search Ironkeep');
    // A later sentence that leans on the one before is no act alone.
    expect(AimSaid.act('The brothers want the old writing. Find what is written there of it.')).toBeUndefined();
    // The place with its own word before it: "Resolve to find what is written the stair under the fallen stones"
    // (OR-13405).
    const at = 'the long barn', says = (does: string) => AimSaid.act(`He is gone. ${does}.`, at);
    expect(['Read what is written there', 'Search there', 'Go there', 'Wait there until noon'].map(says)).toEqual([
      'Read what is written at the long barn', 'Search the long barn', 'Go to the long barn',
      'Wait at the long barn until noon']);
  });
});
