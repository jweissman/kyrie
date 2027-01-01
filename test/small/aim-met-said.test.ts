import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Pursuit } from '../../src/session/pursuit';
import { Undertakings } from '../../src/presentation/undertakings';
import { AimMet } from '../../src/presentation/aim-met';
import { PlayerView } from '../../src/presentation/player-view';

// An aim met is said to be met, and the aim that what it found opened is followed on into, its way gold (OR-10865). At
// the old air shaft the sister's cloak-pin was taken up, "She went down for the heart of the vein" was read on it, and
// the aim was gone with nothing said: another aim had arisen in the same press, so that neither was followed, and there
// was no gold for ten presses (impatient-presser-v3-4, P113).
const shaft = `
  Place lane "the lane" is room outdoors.
  Place top "the head of the shaft" is room outdoors.
  Place foot "the workings" is room underground.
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
// The same with no milestone, its aim denying two things and its author not saying which of them it is for.
const either = shaft.replace(/ {2}Milestone.*\n/, '').replace('gone when not carries(party, pin)',
  'gone when not carries(party, pin) and not raised(party)');

describe('an aim met', () => {
  it('is said to be met, with the aim it opened, which is followed, its way gold', async () => {
    const t = await taken();
    expect(Undertakings.followed(t.campaign)?.id).toBe('t__bring');
    expect(told(t)).toEqual(['Your aim to search the head of the shaft for any sign of her is met. '
      + 'Now bring the heart of the vein up out of the workings.']);
    expect(t.gold.map(a => a.command)).toEqual(['go(t__rungs,t__foot)']);
  });
  // By its first clause (the first hours' census, 25 December): the crown's aim had said the barrow, the beeches and
  // the bier under the pin's own four sentences, and the Book and the party's aside have it whole.
  it('says the aim it opened by its first clause', () => {
    expect(AimMet.of({ followed: 'pin', objectives: [] } as never, { followed: 'crown', objectives: [{ id: 'crown',
      text: 'Bring the crown up out of the barrow under the beeches, from the king’s bier.' }] } as never,
    () => [{ consequences: [{ kind: 'aim', aim: 'pin', ended: 'met', by: 'm_pin', handled: 'covered', witness: 'pin' }] }] as never))
      .toEqual({ met: { on: 'Bring the crown up out of the barrow under the beeches.' } });
  });
  // An errand taken is followed in place of the company's own, which it holds still (the blind returner of 27 December,
  // P76 and P77; OR-12608).
  it('says what is followed now where an errand taken has put it before an aim held still', () => {
    const map = { id: 'map', text: 'Search the fallen stones.' }, lamp = { id: 'lamp', text: 'Light the lamp.' };
    const said = (followed?: string) => AimMet.of({ followed: 'map', objectives: [map] } as never,
      { ...followed ? { followed } : {}, objectives: [map, lamp] } as never, () => []);
    expect([said('lamp'), said('map'), said()]).toEqual([{ turned: { on: 'Light the lamp.' } }, {}, {}]);
  });
  // "Your aim is met: now lay the dead carter to rest", at the cart where he lies: the same undertaking, and its next
  // part (the careful reader's P101, OR-12954).
  it('is not said to be met where what is followed now is the same undertaking\'s next part', () => {
    const cart = { id: 'cart', text: 'Lay the carter to rest. Senn has him at his cart.' };
    const penny = { id: 'penny', text: 'Lay the carter to rest: his penny goes in the king\'s mouth.' };
    const said = (next: { id: string; text: string }) => AimMet.of({ followed: 'cart', objectives: [cart] } as never,
      { followed: next.id, objectives: [next] } as never, () => [{ consequences: [{ kind: 'aim', aim: 'cart',
        ended: 'met', by: 'came', handled: 'covered', witness: 'cart' }] }] as never);
    expect([said(penny), said({ ...penny, text: 'Ask the priest.' })]).toEqual([{}, { met: { on: 'Ask the priest.',
      which: 'Lay the carter to rest' } }]);
  });
  // An aim whose first clause says how things stand is told with what it bids the player do (OR-11695: "Your aim now:
  // The Lull opens one day in seven.", and no word of the inn).
  it('says what the aim it opened bids, where its first clause only says how things stand', () => {
    const now = (text: string) => AimMet.lines(AimMet.of({ followed: 'pin', objectives: [] } as never,
      { followed: 'next', objectives: [{ id: 'next', text }] } as never, () => []))[0]!.text;
    expect(now('The valley opens one day in seven. Ask at the Woman, the inn at the ford, what it is like.'))
      .toBe('Your aim now: The valley opens one day in seven. Ask at the Woman.');
    // One that leans on the sentence before it is said after that, told whole (OR-12764: "Your aim now: You have the
    // bell." and no word of whom to take it to), and never without it.
    expect(now('You have the bell. Take it to Aiden, who holds the money.'))
      .toBe('Your aim now: You have the bell. Take it to Aiden.');
    expect(now('The valley opens at six, at the stone above the ford. Sit there until the road changes.'))
      .toBe('Your aim now: The valley opens at six.');
    // Met by the same act, the two are two sentences: the one has nothing to bid.
    expect(AimMet.lines({ met: { on: 'The valley opens at six.' } })[0]!.text)
      .toBe('Your aim is met. Your aim now: The valley opens at six.');
  });
  // A debt's aim was to ask the village's healer about the old woods: told of the stones in them, the life was led by
  // nothing, and the page said that no aim was followed (the gold walks of the village, 28 December).
  it('is followed on into what the answer told of, where it was to ask, another aim arising beside it', async () => {
    const t = await Tiny.start(`
      Place house "the healer's house" is room indoors.
      Place stones "the fallen stones" is room outdoors.
      Passage ride "the ride" is path between house and stones.
      Company party "You" of 1 at house.
      Person keeper "Finnan" at house { Role "the healer". Ancestry human. Peaceable. Pronouns he. }
      Entity known: fact "The old stones lie up the ride.".
      Relation asked(group).
      Topic woods with keeper "Ask Finnan about the woods" when true once { Says "'Stay on the ride,' says Finnan.".
        On discuss { Assert knows(party, known). Assert asked(party). } }
      Objective work when not knows(party, known) toward keeper "Ask Finnan about the woods.".
      Objective herbs when asked(party) and not at(party, stones) toward house "Fetch herbs for Finnan.".
      Objective go when knows(party, known) and not at(party, stones) toward stones "Go up to the fallen stones.".
      Goal false.`, { horizon: [], follow: 'work' });
    for (const name of ['Talk to Finnan', 'Ask Finnan about the woods']) {
      const row = PlayerView.choices(t.campaign).find(c => c.choice.name.startsWith(name));
      if (row) { await t.perform(row.choice.id); }
    }
    expect(Undertakings.followed(t.campaign)?.id).toBe('t__go');
    expect(told(t)).toEqual(['Your aim to ask Finnan about the woods is met. Now go up to the fallen stones.',
      'An aim to take up: Fetch herbs for Finnan.']);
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
  // taught her of, back down the barrow, and died there (OR-8125). Out of the town the aim it opened is followed still;
  // and in it too, where that aim is the way to an adventure itself (OR-13724: the light answered at the way in).
  it('is followed on into no other in the town, where its word to an adventure is held', async () => {
    const led = (within: string, opened: string) => `Module region "the country" {
      Place streamhold "Streamhold" is settlement.
      ${shaft.replace('the shaft" is room', `the shaft" is room${within}`).replace('Objective bring', `Objective ${opened}`)}
      Objective gate_lull_lead_asking when true toward lane "Ask on {lane} about the Lull.".
    }`;
    const after = async (within: string, opened = 'bring') => {
      const t = await Tiny.start(led(within, opened), { horizon: ['belongings'] });
      Pursuit.follow(t.campaign, 'region__gone');
      await t.perform('take_item(region__pin,region__member_party_1)');
      return Undertakings.followed(t.campaign)?.id;
    };
    expect([await after(' within streamhold'), await after('')]).toEqual([undefined, 'region__bring']);
    expect(await after(' within streamhold', 'gate_fen_lead_aim')).toBe('region__gate_fen_lead_aim');
  });
  // Said by which aim the act met, and why, on the act's own record (OR-11280, a review the owner passed on, 24
  // December): any aim gone in the same act as any milestone's experience had been said met.
  it('is kept on the record with the milestone it was met by, and one that lapses beside another\'s is not met', async () => {
    const met = (t: Tiny) => (t.campaign.history.at(-1)!.consequences ?? []).flatMap(c => c.kind === 'aim'
      ? [[c.aim, c.by]] : []);
    expect(met(await taken())).toEqual([['t__gone', 't__m_pin']]);
    // To ask after her on the lane is wanted no more once the pin's story is read, and was never done.
    const lapsed = await taken(shaft.replace('Objective gone when not carries(party, pin) toward top "Search {top} for any sign of her."',
      'Objective gone when not knows(party, story) toward lane "Ask on {lane} after her."'));
    expect([Undertakings.held(lapsed.campaign).some(o => o.id === 't__gone'), met(lapsed)]).toEqual([false, []]);
    expect(told(lapsed).filter(l => l.startsWith('Your aim is met'))).toEqual([]);
  });
  // And an aim met by arriving, which earns nothing (OR-11209; the gold follower of 24 December, P80, P126, P137: three
  // leads followed to the way into another country, the aim gone there and nothing said).
  it('is said to be met by the first coming to the place it was for, and by no other', async () => {
    const walk = async (when: string) => {
      const t = await Tiny.start(shaft.replace('not carries(party, pin) toward top', `${when} toward foot`),
        { horizon: ['belongings'] });
      t.follow('gone');
      await t.perform('go(t__rungs,t__foot)');
      return [(t.campaign.history.at(-1)!.consequences ?? []).filter(c => c.kind === 'aim'), told(t)];
    };
    expect(await walk('not been(party, foot)')).toEqual([[{ kind: 'aim', aim: 't__gone', ended: 'met', by: 't__foot',
      handled: 'covered', witness: 'at:t__foot' }], ['Your aim is met.']]);
    // By nothing on the record, it is said to be over (OR-13015).
    expect(await walk('at(party, top)')).toEqual([[], ['Your aim is over: search the head of the shaft for any sign of her.']]);
  });
  // Or by finding out what it was to find out, or meeting whom it was to meet, where it led (OR-11508; the observer, 25
  // December: "Ask at Finnan's house after the work" was asked, and the aim was on no page after, with no word of it).
  it('is said to be met by what is found out where it led, and lapses where the same is learned elsewhere', async () => {
    const read = async (toward: string): Promise<unknown[]> => {
      const t = await taken(shaft.replace('not carries(party, pin) toward top', `not knows(party, story) toward ${toward}`));
      return [(t.campaign.history.at(-1)!.consequences ?? []).filter(c => c.kind === 'aim'), told(t).map(l => / is met\./.test(l) ? 'met' : l.slice(0, 15))];
    };
    const met = [{ kind: 'aim', aim: 't__gone', ended: 'met', by: 't__story', handled: 'covered', witness: 'note:t__story' }];
    expect([await read('top'), await read('pin'), await read('lane')]).toEqual([[met, ['met']],
      [met, ['met']], [[], ['Your aim now: B']]]);
  });
  // Another put in its place by the story, and nothing seen through: what is followed now is said all the same
  // (OR-11664; the watched reading of 25 December: a ladder found behind a wheel, the aim another with no word of it).
  // Which of two things it denies it was for, nobody has said, so it is not said to be met (OR-13180).
  it('is said to be another where its story goes on to the next, and never said met', async () => {
    const t = await taken(either);
    expect(told(t)).toEqual(['Your aim now: Bring the heart of the vein up out of the workings.']);
  });
  // The story's own end leaves the last aim met, and nothing to go on to: the door knocked through at the Warm Wall was
  // told down to its last lamp, and then "Your aim now: The drove goes down in the morning." (OR-12045).
  it('says no aim to go on to once the story it is in has ended', async () => {
    const t = await taken(`${shaft}
      Ending found "What was left of her" when carries(party, pin) "You go no further.".`);
    expect([t.campaign.running, told(t)]).toEqual([false, ['Your aim is met.']]);
  });
  it('is not said where none was followed, nor of one that ends with nothing seen through', async () => {
    expect(told(await taken(shaft, false))).toEqual([]);
    expect(told(await taken(either)).filter(l => l.startsWith('Your aim is met'))).toEqual([]);
  });
});
