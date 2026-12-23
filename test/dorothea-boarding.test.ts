import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';

// The Kestrel's night call (the-dorothea/crew.kyr): Jago Pendry's coin, the casks put back or not, the three hands on
// the
// deck and the four things a company can do about them (pay them, have Rune speak, fight them, or lose the casks).
const campaign = 'data/campaigns/the-dorothea.campaign.json';
const k = (id: string) => `dorothea__${id}`;
const gold = (j: Journey) => j.measure('quantity', 'party', 'gold');
const cargo = (j: Journey) => j.measure(k('cargo'), k('hull'));
const aboardAtHail = async (seed = 's1') => {
  const j = await Journey.start(campaign, seed, { pages: 'read' });
  j.assert(k('seaQuiet'), k('hull'));
  await j.play('^To Tolleth quay', 'Ask Captain Bascom for passage', 'Pay Captain Bascom six', "^To the Dorothea's waist", '=until at(dorothea__jago, dorothea__deck)');
  expect(j.holds(k('hailed'), k('hull'))).toBe(true);
  return j;
};
const looked = async (j: Journey) => {
  j.roll('pass');
  await j.play('Watch what passes at the after hatch');
  j.roll();
  expect(j.holds(k('looked'), 'party')).toBe(true);
};
// Shamed Rune, then failed to make Pendry put the casks back: his hands are on the deck.
const handsOnDeck = async (seed = 's1') => {
  const j = await aboardAtHail(seed);
  await looked(j);
  await j.play('Take Rune aside and say what you saw');
  j.roll('fail');
  await j.play('Make Rune and Jago Pendry put the casks back');
  j.roll();
  expect(j.holds('at', k('kestrel_hands'), k('deck'))).toBe(true);
  return j;
};

describe('The Kestrel, Jago Pendry and the casks', () => {
  it('can turn a ship-to-ship standoff cleanly across the Kestrel.s bow, or bring the hands aboard', async () => {
    const clean = await aboardAtHail('kestrel-turn-clean');
    const hold = cargo(clean);
    clean.roll('pass');
    await clean.play('Put the Dorothea across the Kestrel.s bow');
    clean.roll();
    expect(clean.holds(k('kestrelEvaded'), k('hull'))).toBe(true);
    expect(clean.holds(k('sold'), k('hull'))).toBe(true);
    expect(clean.holds(k('troubled'), k('hull'))).toBe(false);
    expect(cargo(clean)).toBe(hold);

    const boarded = await aboardAtHail('kestrel-turn-boarded');
    boarded.roll('fail');
    await boarded.play('Put the Dorothea across the Kestrel.s bow');
    boarded.roll();
    expect(boarded.holds(k('kestrelBoarding'), k('hull'))).toBe(true);
    expect(boarded.holds(k('troubled'), k('hull'))).toBe(true);
    expect(boarded.holds('at', k('kestrel_hands'), k('deck'))).toBe(true);
  }, 400000);

  it('turns the shipboard conversations into a warning shot and a way to send the hands back', async () => {
    const warned = await aboardAtHail('kestrel-warning-shot');
    const hold = cargo(warned);
    await warned.play('Ask Nipper about the gun');
    expect(warned.holds('knows', 'party', k('kestrel_signal'))).toBe(true);
    await warned.play('Fire the Dorothea.s swivel gun across the Kestrel.s bow as a warning');
    expect(warned.holds(k('gunFired'), k('hull'))).toBe(true);
    expect(warned.holds(k('kestrelEvaded'), k('hull'))).toBe(true);
    expect(cargo(warned)).toBe(hold);

    const spoken = await aboardAtHail('rune-debt-told');
    await spoken.play('Ask Rune how the Dorothea does for money');
    spoken.put(k('kestrel_hands'), k('deck'));
    expect(spoken.holds(k('indebted'), k('rune'), 'party')).toBe(false);
    await spoken.play('Have Rune speak to the Kestrel.s hands');
    expect(spoken.holds(k('handsSent'), 'party')).toBe(true);
  }, 400000);

  it('lets the company take Jago\'s eight coin: the casks go, the company is bribed, nobody is told', async () => {
    const j = await aboardAtHail();
    const before = gold(j), hold = cargo(j);
    await looked(j);
    await j.play('Ask Jago Pendry what he buys');
    expect(j.holds(k('offered'), k('jago'))).toBe(true);
    await j.play('Take Jago Pendry.s eight coin');
    expect(gold(j)).toBe(before + 8);
    expect(j.holds(k('bribed'), 'party')).toBe(true);
    expect(j.holds('at', k('jago'), k('deck'))).toBe(false);
    expect(cargo(j)).toBe(hold - 4);
    // Taken, it cannot also be refused, reported or shamed.
    expect(j.matches('Tell Captain Bascom what you saw').length).toBe(0);
    expect(j.matches('Take Rune aside').length).toBe(0);
  }, 400000);

  it('has Pendry leave with his two casks when nobody does anything, and the hold is lighter by four', async () => {
    const j = await aboardAtHail();
    const hold = cargo(j);
    await j.play('=+30');
    expect(j.holds(k('sold'), k('hull'))).toBe(true);
    expect(cargo(j)).toBe(hold - 4);
    expect(j.holds('at', k('jago'), k('deck'))).toBe(false);
  }, 400000);

  it('makes Pendry put the casks back when Rune has been shamed into it and the company is hard enough', async () => {
    const j = await aboardAtHail();
    const hold = cargo(j);
    await looked(j);
    await j.play('Take Rune aside and say what you saw');
    expect(j.holds(k('indebted'), k('rune'), 'party')).toBe(true);
    j.roll('pass');
    await j.play('Make Rune and Jago Pendry put the casks back');
    j.roll();
    expect(j.holds(k('sold'), k('hull'))).toBe(true);
    expect(j.holds('at', k('jago'), k('deck'))).toBe(false);
    expect(j.holds('at', k('kestrel_hands'), k('deck'))).toBe(false);
    expect(cargo(j)).toBe(hold);
  }, 400000);

  it('brings the hands over the rail on a failed push, and eight coin sends them back', async () => {
    const j = await handsOnDeck();
    const before = gold(j), hold = cargo(j);
    expect(j.matches('Pay the Kestrel.s hands eight coin').length).toBe(1);
    await j.play('Pay the Kestrel.s hands eight coin');
    expect(gold(j)).toBe(before - 8);
    expect(j.holds(k('handsPaid'), 'party')).toBe(true);
    expect(j.holds('at', k('kestrel_hands'), k('deck'))).toBe(false);
    expect(j.holds('at', k('jago'), k('deck'))).toBe(false);
    expect(cargo(j)).toBe(hold - 4);
  }, 400000);

  it('offers no purse to a company that has not eight coin, and still has the other ways', async () => {
    const j = await handsOnDeck();
    j.coin(3);
    expect(j.matches('Pay the Kestrel.s hands eight coin').length).toBe(0);
    expect(j.matches('Have Rune speak to the Kestrel.s hands').length).toBe(1);
    expect(j.matches('Attack').length).toBeGreaterThanOrEqual(1);
  }, 400000);

  it('lets Rune, shamed and indebted, speak to the men he drank with, and they go without a blow', async () => {
    const j = await handsOnDeck();
    const before = gold(j), hold = cargo(j);
    await j.play('Have Rune speak to the Kestrel.s hands');
    expect(j.holds(k('handsSent'), 'party')).toBe(true);
    expect(j.holds('at', k('kestrel_hands'), k('deck'))).toBe(false);
    expect(j.holds('at', k('jago'), k('deck'))).toBe(false);
    expect(gold(j)).toBe(before);
    // The casks he had already sold are gone, the rest are not touched by this answer.
    expect(cargo(j)).toBe(hold);
  }, 400000);

  // Over six seeds, not one: on the SRD's first-level bodies (OR-1396, OR-10654, OR-10655; 28 December) three thieves
  // of the second level beat this first-level company 15 nights in 24 (8 before), so the three are of its own level
  // now, and it beats them 23 in 24, 22 of them with two standing, hurt.
  it('lets a company that is armed and has Tam at the front beat the three, and keeps the casks', async () => {
    // Lost, the casks go.
    let won = 0, two = 0;
    for (const seed of ['s1', 's2', 's3', 's4', 's5', 's6']) {
      const j = await handsOnDeck(seed);
      const hold = cargo(j);
      await j.play('Attack');
      if (!j.holds(k('handsBeaten'), 'party')) { continue; }
      won++;
      expect(j.holds('at', k('jago'), k('deck'))).toBe(false);
      expect(j.holds(k('sold'), k('hull'))).toBe(true);
      expect(cargo(j)).toBe(hold);
      // Hale, Mirel and Tam, the preset company with its own kit.
      if (j.campaign.readout.creatures.filter(c => ['Hale', 'Mirel', 'Tam'].includes(c.name) && c.state.hp > 0).length >= 2) { two++; }
    }
    // Most nights it is won, and at least two still stand in most of those.
    expect(won).toBeGreaterThanOrEqual(4);
    expect(two).toBeGreaterThan(won / 2);
  }, 400000);
});
