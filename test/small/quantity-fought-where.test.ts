import { describe, expect, it } from 'bun:test';
import { QuantityPlaces } from '../../scripts/quantity/places';
import { QuantityPurse } from '../../scripts/quantity/purse';
import type { CampaignEvent } from '../../src/record/command-event';
import type { Change } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// The world gate reads combats a game day off the first dungeon. A band met some rooms down into it is the dungeon's,
// though the turn began in the cellar above; one that drives the company out was fought where it stood. Read from the
// steps the engine records, as they are written.
const under = `
  Place cellar "the cellar" is room indoors.
  Place drain "the drain" is room indoors.
  Place nest "the nest" is room indoors.
  Passage stair "the stair" is path between cellar and drain.
  Passage shelf "the shelf" is path between drain and nest.
  Company party "You" of 1 at cellar.
  Goal false.`;
const fight = [{ type: 'initiative' }] as unknown as CampaignEvent['combat'];

describe('a turn\'s fights', () => {
  it('are each of the place the company had come to', async () => {
    const t = await Tiny.start(under, { horizon: [], unread: true });
    await t.perform('go(t__stair,t__drain)');
    await t.perform('go(t__shelf,t__nest)');
    const [down, on] = t.campaign.history.slice(-2) as [CampaignEvent, CampaignEvent];
    const met = { action: 'attack(party,crawler,t__nest)', changes: [], combat: fight };
    expect(QuantityPlaces.fought('t__cellar', [down, on, met])).toEqual(['t__nest']);
    // Met as the step ends, told with the step.
    expect(QuantityPlaces.fought('t__cellar', [down, { ...on, combat: fight }])).toEqual(['t__nest']);
    expect(QuantityPlaces.fought('t__cellar', [down, on])).toEqual([]);
    // Fled from the nest to the drain, and fought again there.
    const fled = { ...met, changes: down.changes };
    expect(QuantityPlaces.fought('t__nest', [fled, met])).toEqual(['t__nest', 't__drain']);
  });
});

// A hurt company led to sleep in the cellar under a town spent 11 of its 18 hours below asleep there (OR-12497).
describe('the hours at a combat place', () => {
  it('are those the company was awake', () => {
    expect(QuantityPlaces.slept([{ action: 'rest(party,t__cellar)' }])).toBe(true);
    expect(QuantityPlaces.slept([{ action: 'camp(party,t__nest)' }])).toBe(true);
    expect(QuantityPlaces.slept([{ action: 'go(t__stair,t__drain)' }, { action: 'wait(party)' }])).toBe(false);
  });
});

// The nights a1's and thorn's gold-followers slept in the town for the fights below it had been hours off the first
// dungeon, and those fights the dungeon's (OR-12097).
describe('a night slept in the town', () => {
  const bed = [{ action: 'take_lodging(party,keeper,bed,taproom)' }], walk = [{ action: 'go(party,door,green)' }];
  const nights = (...turns: Partial<Parameters<typeof QuantityPlaces.night>[1]>[]) => {
    const below = { minutes: 0, fights: 0, nights: 0 };
    for (const t of turns) {
      QuantityPlaces.night(below, { town: true, abroad: false, fought: false, minutes: 480, events: walk, ...t });
    }
    return below.nights;
  };
  const fought = { fought: true, town: false }, slept = { events: bed };
  it('is the first dungeon\'s where the company fought there and has not slept since, by whatever bed', () => {
    expect(nights(fought, {}, slept)).toBe(480);
    expect(nights(fought, { events: [{ action: 'rest(party,store)' }], minutes: 360 }, fought, slept)).toBe(840);
    expect(nights(fought, { events: [{ action: 'sleep_own_room(party,room,taproom)' }] })).toBe(480);
  });
  it('is a day\'s own else: with no fight below, a second night after one, or once a road is taken', () => {
    expect(nights(slept)).toBe(0);
    expect(nights(fought, slept, slept)).toBe(480);
    expect(nights(fought, { abroad: true }, slept)).toBe(0);
    expect(nights(fought, { town: false, events: [{ action: 'camp(party,cellar)' }] }, slept)).toBe(0);
  });
});

// A town's buyer who has set the price of a find aside is paid by nobody but the company's own find (OR-12233).
describe('what a day\'s job pays', () => {
  it('is what comes into the company\'s own purse, never what fills a buyer\'s', async () => {
    const t = await Tiny.start(`
      Place shop "the shop" is room indoors.
      Person mabel "Mabel" at shop { Role "a chandler". Peaceable. }
      Topic paid with mabel "Take your pay" when true once { Says "'Ten coin.'". On discuss { Increase quantity(actor, gold) by 10. } }
      Topic shown with mabel "Show Mabel the dagger" when true once {
        Says "'Three hundred, if you'll part with it.'". On discuss { Increase quantity(mabel, gold) by 300. } }
      Rule found when at(party, shop) { Increase quantity(party, gold) by 2. }
      Company party "You" of 1 at shop.
      Goal false.`, { horizon: ['belongings'] });
    const gives = (xs: readonly Change[]) => xs.reduce((n, x) => n + QuantityPurse.gives(x), 0);
    const of = (id: string) => gives(t.campaign.module.actions.find(a => a.id === `t__${id}`)!.success);
    expect([of('paid'), of('shown')]).toEqual([10, 0]);
    expect(gives(t.campaign.module.rules!.find(r => r.id === 't__found')!.effects)).toBe(2);
  });
});
