import { describe, expect, it } from 'bun:test';
import { NoviceFights } from '../../scripts/novice-fights';
import { QuantityBudget } from '../../scripts/quantity/budget';
import type { Readings } from '../../scripts/quantity/measures';
import { Environment } from '../../src/campaign/environment';
import { Tiny } from '../support/tiny';

// The fight budget (measure 7's trivial bands) begins its life at the foot of the oubliette's stair, in the dark; every
// wolf and robber of the country had been fought there (OR-12230).
describe('a band read for what it costs', () => {
  it('is met where it stands, and not where the company does', async () => {
    const t = await Tiny.start(`
      Place cell "the cell" is room underground.
      Place yard "the yard" is room outdoors.
      Passage out "the stair" is stair between cell and yard.
      Place wood "the wood" is room outdoors.
      Passage track "the track" is path between yard and wood.
      Initially Assert unlit(cell).
      Person wolf "the wolf" at wood { Species wolf. Numbers 1. }
      Company party "You" of 1 at cell.
      Goal false.`, { horizon: ['inhabitants'] });
    const here = Environment.encounter(t.world, 'party', ['a'], 't__wolf');
    expect([here.ground, here.dark]).toEqual(['stair', ['a']]);
    const there = NoviceFights.placed(t.world, 'party', ['a'], 't__wolf');
    expect([there.ground, 'dark' in there]).toEqual([undefined, false]);
  });
  // The robbers' captain gathers one blow: turned, he costs nothing; let fall, it puts somebody down (OR-12301).
  it('is trivial only where it costs nothing however it is fought', () => {
    const cost = (share: number, plain: number) => ({ depth: 'barrow 1', calling: 'thief', share, plain });
    const read = { budget: [cost(0, 0.05), cost(0, 0.38), cost(0.05, 0.6), cost(0.4, 0.4)] } as unknown as Readings;
    expect(QuantityBudget.trivialShare(read).value).toBe(25);
    expect(QuantityBudget.turnedShare(read).value).toBe(75);
  });
});
