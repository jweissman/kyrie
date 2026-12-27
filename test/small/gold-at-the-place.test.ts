import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: ['probing'], ...options });

// At the place the aim followed names, gold is on what brings about what the aim waits on, not on whatever has an act
// of its own there (M21's playability list, PL-05): a town's trouble set at the old place a debt was to be paid from,
// the cairn of offerings at Seolforfyrd, had taken the gold from the debt (and at Tenebraetumulo from the oxen), and
// mending it did nothing for either. The road the father went out by: ruts to follow, which a rule says lead to the
// cart (what the aim waits on), and a wayside cairn kicked over, which is someone else's story.
const road = `
  Place road "the old road" is wilderness.
  Place verge "the verge of the old road" is room within road outdoors.
  Company party "You" of 1 at verge.
  Entity found_cart: fact "Your father's cart went off the road in the night.".
  Thing ruts "the fresh ruts" at verge {
    State fresh "Fresh ruts run off the edge of the road here.".
    State followed "The ruts go over the edge of the road and down the bank.".
    Change follow "Follow the ruts over the edge" from fresh to followed.
  }
  Rule ruts_followed when state(ruts, followed) and not knows(party, found_cart) says "Below the road a cart lies on its side in the ditch." teaches found_cart { }
  Thing cairn "the wayside cairn" at verge {
    State fallen "A cairn of stones lies kicked over at the roadside.".
    State mended "The cairn has been built up again.".
    Change mend "Build the cairn up again" from fallen to mended.
  }
  Objective father when not knows(party, found_cart) toward road "Your father went out by {road} with the cart.".
  Goal false.`;
// The same road with the cart to be found only by searching it, and the cairn beside it.
const ditch = `
  Place road "the old road" is wilderness.
  Place verge "the verge of the old road" is room within road outdoors.
  Company party "You" of 1 at verge.
  Discovery found_cart "Your father's cart went off the road in the night." {
    Found by searching verge "Below the road a cart lies on its side in the ditch.".
  }
  Thing cairn "the wayside cairn" at verge {
    State fallen "A cairn of stones lies kicked over at the roadside.".
    State mended "The cairn has been built up again.".
    Change mend "Build the cairn up again" from fallen to mended.
  }
  Objective father when not knows(party, found_cart) toward road "Your father went out by {road} with the cart.".
  Goal false.`;
const golden = (t: Tiny) => t.gold.map(a => a.label);

describe('gold at the place the aim names', () => {
  it('is on the act that brings about what the aim waits on, never on another story there', async () => {
    const t = await start(road);
    t.follow('father');
    expect(golden(t)).toEqual([expect.stringMatching(/ruts/i)]);
    await t.play('Build the cairn up again');
    expect(golden(t)).toEqual([expect.stringMatching(/ruts/i)]);
  });
  // A debt to be paid from what the old place holds: nothing at the cairn pays it, nothing is hidden there to be found,
  // and nothing there is gold, the search neither (PL-08: Seolforfyrd's "Search" gold, and "nothing is hidden here").
  it('is not on another story, nor a search, where an aim short of coin is to be paid from', async () => {
    const t = await start(road.replace('outdoors', 'indoors').replace(/Objective father[^\n]*/,
      'Objective debt when quantity(party, gold) < 50 toward verge "You owe fifty coin: what is at {verge} could pay it.".'));
    expect(t.journey.choices().some(c => /^Search/.test(c.label))).toBe(true);
    t.follow('debt');
    expect(golden(t)).toEqual([]);
    await t.play('Build the cairn up again');
    expect(golden(t)).toEqual([]);
  });
  // Where what the aim waits on is hidden here, the search is its next step, whatever else is led (the dead man's box
  // under Seolforfyrd's door-stone: a search's typed advance had been dropped from what may be led, and the gold went
  // room by room through the toll-house and was lost).
  it('is on the search where what the aim waits on is hidden', async () => {
    const t = await start(ditch);
    t.follow('father');
    expect(golden(t)).toEqual([expect.stringMatching(/^Search/)]);
    await t.perform(t.gold[0]!.command!);
    expect(t.world.test({ kind: 'call', name: 'knows', args: [t.campaign.playerActor!, 't__found_cart'] })).toBe(true);
  });
  // A way hidden until something no search teaches is known: the search is offered, and is no step of the aim
  // (OR-2325).
  it('is not on the search where nothing searching finds would open the way', async () => {
    const t = await start(`
  Place under "the undercroft" is room indoors.
  Place far "the far vault" is room indoors.
  Company party "You" of 1 at under.
  Entity told: fact "There is an arch behind the wall.".
  Passage arch "the arch" is passage between under and far hidden until told.
  Objective beyond when not been(party, far) toward far "Get into {far}.".
  Goal false.`);
    t.follow('beyond');
    expect(t.journey.choices().some(c => /^Search/.test(c.label))).toBe(true);
    expect(golden(t)).toEqual([]);
  });
  // The way down open at last, what would shut it again is no step along it (OR-10540: toward the heart of the vein the
  // gold had led to wall the stair up, and then to break the wall down again).
  it('is never on what would bar the way it leads by', async () => {
    const t = await start(`
  Place road "the old workings" is site.
  Place head "the stairhead" is room within road indoors.
  Place foot "the foot of the stair" is room within road indoors.
  Place vault "the vault" is room within road indoors.
  Company party "You" of 1 at head.
  Passage stair "the stair" is stair between head and foot taking 1 minutes.
  Passage shaft "the shaft" is climb between foot and vault taking 1 minutes needing rope.
  Thing wall "the wall across the stair" on stair {
    State broken "The wall lies in pieces on the steps.".
    State standing blocking "A wall stands across the stair.".
    Change rebuild "Build the wall back up" from broken to standing at head.
    Change tear "Break the wall down" from standing to broken.
  }
  Objective down when not been(party, vault) toward vault "Go down to {vault}.".
  Goal false.`);
    t.follow('down');
    expect(t.journey.choices().some(c => /build the wall back up$/i.test(c.label))).toBe(true);
    // Down the stair and up again, the shaft past it beyond the company: the way led, and led no more.
    for (let i = 0; i < 3; i++) {
      expect(t.glance.acts.filter(a => /wall/i.test(a.label)).map(a => a.label)).toEqual([]);
      await t.play('To the foot of the stair$');
      await t.play('To the stairhead');
    }
    expect(t.glance.acts.filter(a => /wall/i.test(a.label)).map(a => a.label)).toEqual([]);
  });
  // And what is done first of two to open a way is a step along it, though the way is shut still when it is done
  // (OR-12566: the pawl of the Calx Gate, oiled, turns, and then the wheel is turned; the oil fetched for it, s7's
  // commoner stood before the gate with nothing led but an ear to it). To bolt a door shut already is none.
  it('is on the first of two things that open a way, and never on what shuts it further', async () => {
    const t = await start(`
  Place road "the old workings" is site.
  Place near "the hither end" is room within road indoors.
  Place far "the gate-house" is room within road indoors.
  Company party "You" of 1 at near.
  Passage gateway "the gate" is gate between near and far.
  Thing gate "the portcullis" on gateway {
    State rusted blocking "The wheel's pawl is a lump of rust.".
    State freed blocking "The pawl is black with oil.".
    State wedged blocking "A wedge is driven under the wheel.".
    State raised "It has gone up into its slot.".
    Change wedge "Drive a wedge under the wheel" from rusted to wedged.
    Change draw "Draw the wedge out" from wedged to rusted.
    Change oil "Free the pawl" from rusted to freed.
    Change turn "Turn the wheel" from freed to raised.
  }
  Objective through when not been(party, far) toward far "Get to {far}.".
  Goal false.`);
    t.follow('through');
    expect(t.journey.choices().some(c => /drive a wedge/i.test(c.label))).toBe(true);
    for (const step of ['Free the pawl', 'Turn the wheel', 'To the gate-house']) {
      expect([golden(t), t.glance.acts.filter(a => /wedge/i.test(a.label))]).toEqual([[step], []]);
      await t.perform(t.gold[0]!.for ?? t.gold[0]!.command!);
    }
  });
  // But what the aim itself is to have shut is its step, though the way stands open: the bound howe's last aim, to shut
  // the door behind the company, said at its door that nothing to further it could be done there (OR-12490).
  it('is on the shutting of an open way, where that is what the aim waits on', async () => {
    const t = await start(`
  Place howe "the howe" is site.
  Place court "the forecourt" is room within howe outdoors.
  Place gallery "the gallery" is room within howe indoors.
  Company party "You" of 1 at gallery.
  Relation kept(group).
  Passage door "the door" is passage between court and gallery taking 1 minutes.
  Thing stone "the great stone" on door {
    State rolled "The stone stands rolled aside in its groove.".
    State set blocking "The stone stands in its groove.".
    Change shut "Heave the stone back into its groove" from rolled to set at court.
  }
  Rule keeping when state(stone, set) and not kept(party) says "The stone settles into its groove." { Assert kept(party). }
  Objective close when not kept(party) toward court "Shut the door behind you.".
  Goal false.`);
    t.follow('close');
    await t.play('To the forecourt$');
    expect(golden(t)).toEqual([expect.stringMatching(/heave the stone back/i)]);
    await t.play('heave the stone back');
    expect(t.world.test({ kind: 'call', name: 't__kept', args: ['party'] })).toBe(true);
  });
});
