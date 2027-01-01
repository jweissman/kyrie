import { describe, expect, it } from 'bun:test';
import { Travel, type Journeyed } from '../../src/session/travel';
import type { CampaignEvent } from '../../src/record/command-event';
import { Played } from '../support/played';
import { Tiny } from '../support/tiny';

// What the world said on a leg passed is said with where it was said (GR-07): the pedlar seen far off on the woodland
// south of Reedbridge, passed on the way to the landing, is told at the landing as at that place; what the last leg
// brought is its own telling's, unless its own telling does not tell it.
describe('a journey told', () => {
  it('says what a leg passed said with that place, and the last leg\'s as its own', () => {
    const event = {} as CampaignEvent;
    const done: Journeyed = { arrived: true, legs: [
      { command: 'go(a,b)', said: 'To the woodland', event, told: [{ text: 'A pedlar is coming the other way.', own: true,
        at: 'woodland south of Reedbridge' }, { text: 'He waves.', own: true, at: 'woodland south of Reedbridge' }] },
      { command: 'go(b,c)', said: 'To the landing', event, told: [{ text: 'The tide is out.', own: true, at: 'the landing' },
        { text: 'Your torch burns out.' }] }] } as Journeyed;
    expect(Travel.way(done).map(w => w.text)).toEqual(['At woodland south of Reedbridge, a pedlar is coming the other way.',
      'He waves.',
      'Your torch burns out.']);
  });
});

// Giles asked for an hour at a wall as the company came through the bone-house on its way out: the journey went on two
// legs and told nothing of it, and he left five hours later (impatient-presser-v3-11, P28 and P119; OR-13341).
describe('a journey on which one of the company asks something of it', () => {
  it('stops where they ask, and says who does', async () => {
    const t = await Tiny.start(`Place vault "the vault" is room. Place bones "the bone-house" is room.
      Place porch "the porch" is room.
      Passage slab "the slab" is path between vault and bones taking 10 minutes.
      Passage stair "the stair" is path between bones and porch taking 10 minutes.
      Person hob "Hob Ware" at porch { Role "a drover". Ancestry human. Peaceable. Pronouns he. }
      Company party "You" of 1 at porch. Initially Assert travelsWith(hob, party).
      Stage favour "a favour" of hares-in-the-wall at ?here when at(party, ?here) and been(party, vault)
        and at(party, bones) and travelsWith(?who, party) { asker bound to ?who. }`,
    { horizon: ['bonds', 'conflict', 'inhabitants', 'belongings', 'care', 'probing'], unread: true });
    await t.play('To the bone-house', 'To the vault');
    const out = () => Travel.go({ campaign: t.campaign, perform: (c: string) => Played.leg(t.session, c) }, 't__porch');
    const [first, second] = [await out(), await out()];
    expect([first.arrived, first.legs.length, first.stopped]).toEqual([false, 1, 'Hob Ware asks something of you']);
    // Asked once, it stops no other.
    expect([second.arrived, second.stopped]).toEqual([true, undefined]);
  });
});
