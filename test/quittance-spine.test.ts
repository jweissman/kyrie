import { describe, expect, it } from 'bun:test';
import { City, Paths } from './support/quittance';

// The spine's people: Miss Pettifer, Ottoline and Prewitt, and the last Hearthkeeper.
describe('Quittance: the Tables Room', () => {

  it('shows her curves to a scholar who sits down and counts with her, and tells her to go away if they cannot', async () => {
    const seen: boolean[] = [];
    for (const seed of ['count-1', 'count-2', 'count-3', 'count-4', 'count-5', 'count-6']) {
      const j = await City.start(seed);
      await j.play(...Paths.toTables, '?Sit down and check her figures');
      seen.push(City.knows(j, 'd_tables_paradox'));
    }
    expect(seen).toContain(true);
  }, 240000);

});

