import { describe, expect, it } from 'bun:test';
import { Alone } from '../support/alone';
import type { Journey } from '../../src/session/journey';

// Gosse's hat is where the world holds it (NP-19, OR-743's said vs held): the players' takings and Gosse's own hat
// (GOSSE inside the band), gone off with Lem to the lime-kiln. Until it comes home Gosse has none to take off when the
// reckoning is paid, and the wagon leaves with him bareheaded; brought home after the reckoning is paid, it is only his
// hat again, and the chain, off already, does not come off a second time. The players' going-on alone on a host of a
// few lines (see Alone; test/small/players-leave). Gone west without it, the country over the march knows it
// (hat_gone, which Pentrice's rep_wood reads: his hat over his ear in the wood only where he has one).
const host = `
  Place town "Hythe" is settlement.
  Place green "the green" is room within town at 0, 0 outdoors.
  Place shrine "the shrine" is room within town at 0, 1.
  Person keeper "Mag" at green { Role "who keeps the inn". Ancestry human. Peaceable. Pronouns she. }
  Person priest "Father Ned" at shrine { Role "the priest". Ancestry human. Peaceable. Pronouns he. }
  Person trader "Wat" at shrine { Role "a merchant". Ancestry human. Peaceable. Pronouns he. }
  Company party "You" of 1 at green.`;
const start = async (): Promise<Journey> => {
  const a = await Alone.start({ id: 'players', bundle: '../../data/goings-on/players/module.json', host,
    exports: ['town', 'green', 'keeper', 'priest', 'trader'],
    imports: { town: 'town', green: 'green', edge: 'green', keeper: 'keeper', priest: 'priest', trader: 'trader' } });
  a.journey.assert('knows', 'party', 'on_green');
  a.journey.coin(20);
  return a.journey;
};
const pay = (j: Journey) => j.perform('players__pay_reckoning');

describe("Gosse's hat", () => {
  it('is not taken off while Lem has it, and the wagon goes with Gosse bareheaded', async () => {
    const j = await start();
    expect(j.holds('at', 'hat', 'kiln')).toBe(true);
    const paid = await pay(j);
    expect(paid).toContain('having no hat to take off');
    expect(paid).not.toContain('takes off his hat');
    const went = await j.play('Wait › Until dark', 'Wait › Until first light');
    expect(went).toContain('Gosse bareheaded on the tail-board');
    expect(went).not.toContain('his hat raised');
    // And the country over the march reads it (Pentrice's rep_wood: no hat over his ear in the wood).
    expect(j.holds('knows', 'party', 'hat_gone')).toBe(true);
  });
  it('brought home after the reckoning is paid, is his hat again, and the chain is not taken off twice', async () => {
    const j = await start();
    await pay(j);
    j.give('hat');
    const home = await j.perform('give(players__hat,players__gosse)');
    expect(home).toContain('puts the hat on his head');
    expect(home).not.toContain('the chain comes off');
    expect(j.holds('hatHome', 'gosse')).toBe(true);
    expect(await j.play('Wait › Until dark', 'Wait › Until first light')).toContain('his hat raised to the houses');
    expect(j.holds('knows', 'party', 'hat_gone')).toBe(false);
  });
  it('brought home before it is paid, pays the reckoning with what is in it', async () => {
    const j = await start();
    j.give('hat');
    const home = await j.perform('give(players__hat,players__gosse)');
    expect(home).toContain('the chain comes off the wheel');
    expect(j.holds('reckoned', 'gosse')).toBe(true);
  });
});
