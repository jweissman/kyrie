import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Sent home from a bar for what would open it, the company stays led on that errand, each row saying what it is for, on
// every page until that is had, though what the aim goes to lies past the bar and by no way it knows (OR-12987: s1's
// cleric, sent from a pivot-door for a crowbar, was led at the landing back in to it and out again, twice, 54 coin in
// hand).
describe('an errand for what opens the way', () => {
  const works = `
  Place town "Vine" is settlement.
  Place store "Nan's store" is room within town indoors.
  Place green "the Green" is room within town outdoors.
  Place wood "the wood's edge" is room outdoors.
  Place works "the old halls" is site.
  ${[['mouth', 'the mouth'], ['gallery', 'the gallery'], ['head', 'the stair head'], ['foot', 'the stair foot'],
    ['heart', 'the still heart']].map(([id, name]) => `Place ${id} "${name}" is room within works underground.`).join('\n  ')}
  Passage shop "the shop door" is door between green and store.
  Passage track "the track" is path between green and wood.
  Passage way_in "the way in" is doorway between wood and mouth.
  Passage arch "the arch" is passage between mouth and gallery.
  Passage crack "the crack" is passage between gallery and head.
  Passage stair "the stair" is stair between head and foot.
  Passage last "the low way" is passage between foot and heart.
  Thing door "a pivot-door" on stair is scenery {
    State shut blocking "A door of stone stands across the stair.". State open "It stands open.".
    Change lever "Lever it round" from shut to open needing crowbar.
  }
  Thing cairn "a cairn" at wood { State rough "Half down.". State neat "A cairn.". Change build "Build the cairn up" from rough to neat. }
  Person nan "Nan" at store { Role "a pedlar". Peaceable. Sells crowbar for 2 coin from 3. }
  Initially Set quantity(party, gold) to 5.
  Objective her when not been(party, heart) toward heart "Find your sister, down in {works}.".
  Company party "You" of 1 at store.
  Goal been(party, heart).`;
  const begun = async (kyr: string) =>
    (await Tiny.start(kyr, { horizon: ['inhabitants', 'probing', 'belongings', 'services'] })).follow('her');
  const inside = ['Into the old halls', 'To the gallery', 'To the stair head'];
  const gold = (t: Tiny) => t.gold.map(a => a.label);

  it('is led from the bar to the shop, by whatever is done on the way, each row saying what for, and back', async () => {
    const t = await begun(works), way: string[] = [];
    await t.play('To the Green', "To the wood's edge", ...inside);
    for (const step of ['To the gallery', 'To the mouth', "To the wood's edge", 'Build the cairn up', 'To the Green',
      "To Nan's store"]) {
      way.push(...gold(t));
      expect(t.glance.lead).toMatchObject({ source: 'means', next: ['t__nan'], bar: { thing: 't__door', at: 't__head' } });
      await t.play(step);
    }
    expect(way.every(row => row.endsWith(', for a crowbar'))).toBe(true);
    expect(way.length).toBe(6);
    // And there the thing itself, at its price, bought at that press (Served, OR-13283).
    expect(gold(t)).toEqual(['Buy a crowbar from Nan · 2 coin']);
    await t.perform(t.gold[0]!.command!);
    way.length = 0;
    for (const step of ['To the Green', "To the wood's edge", ...inside]) { way.push(...gold(t)); await t.play(step); }
    expect([...way, ...gold(t)].filter(row => row.includes('crowbar'))).toEqual([]);
    expect(way.length).toBe(5);
    expect(gold(t)).toEqual(['Lever it round']);
  });
  // With too little coin for it, the page leads to no shop, nor back in to the door: what bars it, and who sells what
  // it wants, is said from outside too.
  it('is not led where there is not the coin for it, and the bar is said, with no gold in and out again', async () => {
    const t = await begun(works.replace('gold) to 5', 'gold) to 1'));
    await t.play('To the Green', "To the wood's edge", ...inside, 'To the gallery', 'To the mouth');
    const said = 'A pivot-door still bars the way at the old halls: it wants a crowbar, and the company has none; '
      + 'Nan, a pedlar, sells a crowbar.';
    for (const step of ["To the wood's edge", 'Build the cairn up', 'To the Green']) {
      await t.play(step);
      expect([step, gold(t), t.glance.continuance?.said]).toEqual([step, [], said]);
    }
  });
  // Past a snare no hand of theirs can make safe, a room is no way on: a door it has a crowbar for comes first, and the
  // crowbar is gone for, whatever the snare shuts off (OR-13728: with an ore pass behind a pressure plate, a cleric was
  // sent for a crowbar on every page of the workings and on none outside them, and never bought one).
  const plate = works.replace('  Passage shop', `  Place side "a side cell" is room within works underground.
  Passage cleft "a cleft" is passage between gallery and side.
  Hazard dart "A dart" means "Deal (1) physical damage to ally unless dexterity save against (11).".
  Thing plate "the pressure plate" on cleft {
    State waiting dangerous "A flag in the floor stands proud.". State sprung "The flag is down.".
    Hurts with dart when waiting then sprung.
  }
$&`);
  it('goes on though a room is left past a snare the page would only risk', async () => {
    const t = await begun(plate);
    await t.play('To the Green', "To the wood's edge", ...inside);
    const way = [...gold(t)];
    for (const step of ['To the gallery', 'To the mouth', "To the wood's edge"]) { await t.play(step); way.push(...gold(t)); }
    expect(way.map(row => row.endsWith(', for a crowbar'))).toEqual([true, true, true, true]);
  });
  // With another room of the halls still to be seen, that first: nothing is bought for a door while there is a way on.
  it('waits while there is another room to be gone to', async () => {
    const t = await begun(works.replace('  Passage shop', '  Place side "a side cell" is room within works underground.\n'
      + '  Passage cleft "a cleft" is passage between gallery and side.\n$&'));
    await t.play('To the Green', "To the wood's edge", ...inside, 'To the gallery', 'To the mouth', "To the wood's edge");
    expect([t.glance.lead?.source, gold(t)]).toEqual(['beyond', ['Into the old halls']]);
  });
  // Old workings with a fall of rock at one end that wants a shovel, and a lift cage to be wound up a room back from
  // it: the shaft is the way on, and nothing is bought for the fall (s12's cleric, sent out to buy a shovel with a
  // crowbar in hand for the wheel, and at the way out led in again to it).
  const pits = `
  Place town "Vine" is settlement.
  Place store "Nan's store" is room within town indoors.
  Place green "the Green" is room within town outdoors.
  Place field "the field" is room outdoors.
  Place keep "Stonekeep" is room outdoors.
  Place works "the old workings" is site.
  ${[['adit', 'the adit'], ['head', 'the lift-head'], ['fall', 'the fallen gallery'], ['vein', 'the vein'],
    ['foot', 'the shaft foot'], ['end', 'the last gallery']].map(([id, name]) => `Place ${id} "${name}" is room within works underground.
  Initially Assert unlit(${id}).`).join('\n  ')}
  Passage shop "the shop door" is door between green and store.
  Passage track "the track" is path between green and field.
  Passage heath "the heath" is path between field and keep.
  Passage way_in "the adit mouth" is drift between keep and adit.
  Passage rails "the rails" is passage between adit and head.
  Passage side "the side gallery" is passage between head and fall.
  Passage shaft "the shaft" is shaft between head and foot.
  Passage gap "the gap" is crawl between fall and vein.
  Passage last "the low gallery" is passage between foot and end.
  Thing rubble "a fall of rock" on gap is scenery {
    State fallen blocking "Rock fills the gallery.". State dug "There is a gap.".
    Change dig "Dig through the fall" from fallen to dug needing shovel.
  }
  Thing cage "the lift cage" on shaft is scenery {
    State down blocking "The cage is down.". State up "The cage is up.".
    Change wind "Wind the lift cage up" from down to up.
  }
  Person nan "Nan" at store { Role "a pedlar". Peaceable. Sells shovel for 2 coin from 3. Sells candle for 1 coin from 9. }
  Initially Set quantity(party, gold) to 9.
  Objective down when not been(party, end) "Follow the old workings of {keep} down.".`;
  const kept = (kyr: string, party: { name: string; raceId: string; classId: string }[]) =>
    Tiny.start(kyr, { horizon: ['services', 'exploring', 'probing', 'care'], party: party.map(p => ({ ...p, outfit: 'own' as const })) });
  const warrior = { name: 'Wenna', raceId: 'human', classId: 'warrior' };
  const lit = pits.replace(/ {2}Initially Assert unlit.*\n/g, '');
  it('is not begun where another way on is open to the company as it is', async () => {
    const t = await kept(`${lit} Company party "You" of 1 at store. Goal false.`, [warrior]);
    t.follow('down');
    await t.play('To the Green', 'To the field', 'To Stonekeep', 'Into the old workings', 'To the lift-head', 'To the fallen gallery');
    expect([t.glance.lead?.next, gold(t)]).toEqual([['t__head'], ['To the lift-head']]);
    await t.play('To the lift-head');
    expect(gold(t)).toEqual(['Wind the lift cage up']);
  });
  // A light is an errand too: the aim led by stages, first to the keep and from there down, it is still gone for from
  // the field between.
  it('for a light is held to a field off, the dark lying past the next place the aim leads to', async () => {
    const t = await kept(`${pits} Company party "You" of 1 at store. Goal false.`, [warrior]);
    t.follow('down');
    await t.play('To the Green', 'To the field', 'To Stonekeep', 'Into the old workings', 'Out to Stonekeep');
    expect([gold(t), t.glance.need]).toEqual([['Set out for Vine'], ['No light']]);
    const way: string[] = [];
    for (const step of ['To the field', 'To the Green', "To Nan's store"]) { await t.play(step); way.push(...gold(t)); }
    expect(way).toEqual(['Set out for Vine', "To Nan's store, for a light", 'Buy three candles from Nan · 3 coin']);
  });
});
