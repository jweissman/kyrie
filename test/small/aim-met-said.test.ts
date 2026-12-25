import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Pursuit } from '../../src/session/pursuit';
import { Undertakings } from '../../src/presentation/undertakings';
import { AimMet } from '../../src/presentation/aim-met';

// An aim met is said to be met, and the aim that what it found opened is followed on into, its way gold (OR-10865). At
// the old air shaft the sister's cloak-pin was taken up, "She went down for the heart of the vein" was read on it, and
// the aim was gone with nothing said: another aim had arisen in the same press, so that neither was followed, and there
// was no gold for ten presses (impatient-presser-v3-4, P113).
const shaft = `
  Place lane "the lane" is room at 0, 1 outdoors.
  Place top "the head of the shaft" is room at 0, 0 outdoors.
  Place foot "the workings" is room at 1, 0 underground.
  Passage path "the path" is path between lane and top.
  Passage rungs "the rungs" is path between top and foot.
  Entity story: fact "What she went down for".
  Item pin "your sister's cloak-pin" is cloak_pin at top.
  Rule pin_story when carries(party, pin) and not knows(party, story) says "She went down for the heart of the vein." teaches story { }
  Relation raised(group).
  Objective gone when not carries(party, pin) toward top "Search {top} for any sign of her.".
  Objective bring when knows(party, story) and not raised(party) toward foot "Bring the heart of the vein up out of {foot}.".
  Objective tell when carries(party, pin) toward lane "Take the pin down to {lane}.".
  Milestone m_pin "found your sister's cloak-pin" worth 100 when carries(party, pin).
  Company party "You" of 1 at top.
  Goal raised(party).`;
const taken = async (kyr = shaft, follow = true) => {
  const t = await Tiny.start(kyr, { horizon: ['belongings'] });
  if (follow) { t.follow('gone'); }
  return t.perform('take_item(t__pin,t__member_party_1)');
};
const told = (t: Tiny) => (t.leaf.exchange?.lines ?? []).map(l => l.text).filter(l => /aim/i.test(l));

describe('an aim met', () => {
  it('is said to be met, with the aim it opened, which is followed, its way gold', async () => {
    const t = await taken();
    expect(Undertakings.followed(t.campaign)?.id).toBe('t__bring');
    expect(told(t)).toEqual(['Your aim is met. Your aim now: Bring the heart of the vein up out of the workings.']);
    expect(t.gold.map(a => a.command)).toEqual(['go(t__rungs,t__foot)']);
  });
  // By its first clause (the first hours' census, 25 December): the crown's aim had said the barrow, the beeches and
  // the bier under the pin's own four sentences, and the Book and the party's aside have it whole.
  it('says the aim it opened by its first clause', () => {
    expect(AimMet.of({ followed: 'pin', objectives: [] } as never, { followed: 'crown', objectives: [{ id: 'crown',
      text: 'Bring the crown up out of the barrow under the beeches, from the king’s bier.' }] } as never,
    { combat: [{ type: 'gain', milestone: true }] } as never))
      .toEqual({ met: { on: 'Bring the crown up out of the barrow under the beeches.' } });
  });
  it('is said to be met alone where it opened none, and no other is followed for the player', async () => {
    const t = await taken(shaft.replace(/ {2}Rule pin_story.*\n/, '').replace('knows(party, story) and not raised', 'carries(party, pin) and not raised'));
    expect(Undertakings.followed(t.campaign)).toBeUndefined();
    expect(told(t)).toEqual(['Your aim is met.']);
    // And nothing is gold, which the page says (OR-9649: nothing gold and nothing said, the old stones' aim held).
    expect([t.gold, t.glance.continuance]).toEqual([[], { kind: 'frontier', said: expect.stringMatching(/^No aim is followed/) }]);
  });
  // The town's word to an adventure held, and the company in the town: which of the two comes next is the player's, and
  // the page offers the word. A mage of four hit points, home with her errand done, had been sent on for the aim it
  // taught her of, back down the barrow, and died there (OR-8125). Out of the town the aim it opened is followed still.
  it('is followed on into no other in the town, where its word to an adventure is held', async () => {
    const led = (within: string) => `Module region "the country" {
      Place streamhold "Streamhold" is settlement at 2, 0.
      ${shaft.replace('is room at 0, 0 outdoors', `is room${within} at 0, 0 outdoors`)}
      Objective gate_lull_lead_asking when true toward lane "Ask on {lane} about the Lull.".
    }`;
    const after = async (within: string) => {
      const t = await Tiny.start(led(within), { horizon: ['belongings'] });
      Pursuit.follow(t.campaign, 'region__gone');
      await t.perform('take_item(region__pin,region__member_party_1)');
      return Undertakings.followed(t.campaign)?.id;
    };
    expect([await after(' within streamhold'), await after('')]).toEqual([undefined, 'region__bring']);
  });
  it('is not said where none was followed, nor of one that ends with nothing seen through', async () => {
    expect(told(await taken(shaft, false))).toEqual([]);
    expect(told(await taken(shaft.replace(/ {2}Milestone.*\n/, ''))).filter(l => l.startsWith('Your aim is met'))).toEqual([]);
  });
});
