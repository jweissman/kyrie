import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Runner } from '../../src/cli/runner';

// Each turn of a fight chosen through the runner is a turn of its own: the turn number had stood still through a whole
// fight, every fight turn and the outcome after it said as the turn the fight began on (cold play 2, CL-11).
// Rats that hold (territorial): of a wary pair, the second runs at the first's fall more often than not (OR-1396). And
// two of the four things that put a fight on a page (DR-547): they are two, and a warrior could drive them off.
const cellar = `
  Place cellar "the cellar" is room indoors.
  Person rats "the rats" at cellar { Role "rats, fat and bold". Species rat. Numbers 2. Level 1. Lair cellar.
    Temperament territorial. }
  Initially Assert bandSort(rats, sort_beast).
  Company party "You" of 1 at cellar.`;
const started = () => Tiny.start(cellar, { party: [{ name: 'Aud', raceId: 'human', classId: 'warrior' }] });
describe('a fight\'s turns through the runner', () => {
  it('counts each turn chosen in the fight, and the outcome after it', async () => {
    const r = new Runner((await started()).session), turns: number[] = [];
    let out = await r.ask(JSON.stringify({ act: 'attack(t__rats)' }));
    while (!('error' in out)) {
      turns.push(out.turn);
      if (out.moment !== 'fight') { break; }
      out = await r.ask(JSON.stringify({ act: out.offer.primary[0]!.id }));
    }
    expect(turns.length).toBeGreaterThan(2);
    expect(turns).toEqual(turns.map((_, i) => turns[0]! + i));
  });
});
