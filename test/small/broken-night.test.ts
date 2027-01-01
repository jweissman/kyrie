import { expect, it } from 'bun:test';
import { HomeTown } from '../support/home-town';
import { Tiny } from '../support/tiny';
import { Interruption } from '../../src/campaign/interruption';
import { ToldContract } from '../support/told-contract';

// A night let is paid for and eaten as it is taken, and slept through after: one that somebody broke into was told as
// slept long all the same ("You … sleep long, under a roof. The man with the adze comes at you!": the experience
// gate's ranger, at the shrine; OR-11681). It is told as a rest broken, as a camp's is; a night nobody breaks, in its
// own words.
const inn = (comes: boolean) => `
  Place taproom "the taproom" is room indoors.
  Place yard "the yard" is room.
  Passage door "the yard door" is path between yard and taproom.
  Company party "You" of 1 at taproom. Initially Set quantity(party, gold) to 5.
  Person keeper "Branwen" at taproom { Profession priest. Peaceable. Offers lodging "a pallet by the fire" for 1 coin. }
  Person thief "a man with an adze" at yard { Species human. Peaceable. }
  ${comes ? `Rule breaks when watch(clock) >= 20 once { Retract peaceable(thief). Retract at(thief, yard).
    Assert at(thief, taproom). Assert assails(thief, party). }` : ''}
  Goal false.`;
const night = async (comes: boolean) => {
  const t = await Tiny.start(inn(comes), { horizon: ['services', 'inhabitants'], unread: true });
  await t.play('?^Turn to Branwen', '^Take a pallet by the fire');
  const event = t.campaign.history.find(e => e.action.includes('take_lodging'))!;
  return { event, broken: ToldContract.rested(t.campaign, event, [{ text: event.response ?? '' }] as never) };
};
it('a night in a bed, broken into, is told as a rest broken, and one that is not in its own words', async () => {
  const cut = await night(true), whole = await night(false);
  const told = cut.event.response ?? '';
  expect([!!cut.event.cut, told.startsWith(Interruption.unrested), cut.broken]).toEqual([true, true, []]);
  expect(told).not.toContain('sleep long');
  expect([!!whole.event.cut, whole.event.response]).toEqual([false,
    'You eat a hot supper and sleep long under a roof.']);
});

// Four nights of a hundred and twenty turns were each "You eat a hot supper and sleep long under a roof." (the
// repetition census, 28 December), whether it was one's own wounds that had brought the company home, a companion's,
// or none.
it('a night is told by whose wounds it mends', async () => {
  const t = await HomeTown.come(1), told: (string | undefined)[] = [];
  await t.play('^To the long house');
  for (const hurt of [[0], [0, 1], [1], []]) {
    for (const who of hurt) { HomeTown.hurt(t, 0.3, who); }
    await t.play('^Take a bed by the fire');
    told.push(t.campaign.history.findLast(e => e.action.includes('take_lodging'))!.response);
  }
  const own = 'Your wounds are washed and bound, and you sleep long.';
  expect(told).toEqual([own, own,
    "The company's wounds are washed and bound, and you sleep long.",
    'You eat a hot supper and sleep long under a roof.']);
});

// "Your rest is broken. ‘Two days,’ says Thamior", of a favour done the day before, and the six hours were to begin
// again (OR-12523). What asks nothing of a company asleep waits for the morning; what must be answered wakes it.
const green = (told: string) => `
  Place green "the green" is room outdoors. Initially Assert restful(green).
  Company party "You" of 1 at green. Initially Set quantity(party, rations) to 4.
  Person hob "Hob Ware" at green { Role "a drover". Species human. Peaceable. Pronouns he. }
  Rule told near hob when watch(clock) >= 12 once says ${told}
  Goal false.`;
const slept = async (told: string) => {
  const t = await Tiny.start(green(told), { horizon: ['care', 'inhabitants', 'bonds'], unread: true });
  await t.perform('rest(party,t__green)');
  const event = t.campaign.history.at(-1)!;
  return { cut: !!event.cut, watches: event.elapsed, told: (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ') };
};
it('a remark made in the night waits for the morning, and what must be answered breaks the rest', async () => {
  const remark = await slept(`"'Two days,' says {hob}, out of nothing." said by hob { Increase standingWith(hob, party) by 1. }`);
  expect([remark.cut, remark.watches]).toEqual([false, 36]);
  expect(remark.told).toMatch(/sleep for six hours[^]*Two days/);
  expect(remark.told).not.toContain(Interruption.unrested);
  const warned = await slept(`"'Off my grass by sunrise,' says {hob}." said by hob { Assert warned(hob, party). }`);
  expect([warned.cut, warned.watches]).toEqual([true, 12]);
  expect(warned.told).toMatch(/^Your rest is broken\. .Off my grass by sunrise/);
});
// A reading-room searched in front of the gate-fishers told only that they warned the company off, and they were taken
// for what the search had found (the blind wanderer of 1 January; OR-14243).
it('a search that somebody breaks off says that it was, before what broke it', async () => {
  const t = await Tiny.start(green(`"'Off my floor,' says {hob}." said by hob { Assert warned(hob, party). }`)
    .replace('room outdoors', 'room indoors').replace('>= 12', '>= 1'), { horizon: ['care', 'inhabitants', 'bonds', 'discovery'], unread: true });
  await t.perform('search(party,t__green)');
  expect(t.campaign.history.at(-1)!.cut).toBe(true);
  expect((t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ')).toMatch(/^Your search is broken off\. .Off my floor/);
});

// Giles asked for an hour at a wall, and five hours later had put down everything and gone, while the company slept: he
// had said nowhere that he would (impatient-presser-v3-11, P117 to P119; OR-13343). An hour before, he asks again and
// says it, and a rest is broken by it; his talk is then led to, wherever the company is.
it('one who will wait no longer says so an hour before, breaks a rest with it, and is led to', async () => {
  const t = await Tiny.start(`
  Place bones "the bone-house" is room indoors.
  Place green "the green" is room outdoors. Initially Assert restful(green).
  Passage door "the door" is path between bones and green taking 10 minutes.
  Company party "You" of 1 at green. Initially Set quantity(party, rations) to 4.
  Person hob "Hob Ware" at green { Role "a drover". Ancestry human. Peaceable. Pronouns he. }
  Initially Assert travelsWith(hob, party).
  Stage favour "a favour" of hares-in-the-wall at ?here when at(party, ?here) and at(party, bones)
    and travelsWith(?who, party) { asker bound to ?who. }
  Goal false.`, { horizon: ['bonds', 'conflict', 'inhabitants', 'belongings', 'care', 'probing'], unread: true });
  await t.play('To the bone-house', 'To the green');
  const led = () => t.glance.acts.map(a => a.label);
  expect(led()).not.toContain('Talk to Hob Ware');
  await t.perform('rest(party,t__green)');
  const event = t.campaign.history.at(-1)!;
  expect(event.response).toStartWith(`${Interruption.unrested} 'I am going to that wall within the hour,' says Hob Ware`);
  expect([led().includes('Talk to Hob Ware'), t.journey.holds('travelsWith', 'hob', 'party')]).toEqual([true, true]);
  await t.play('Wait an hour');
  expect(t.journey.holds('travelsWith', 'hob', 'party')).toBe(false);
});
