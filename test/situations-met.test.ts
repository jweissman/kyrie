import { describe, expect, it } from 'bun:test';
import type { Life } from '../scripts/census/met';
import { MetNight } from '../scripts/census/met-night';
import { SituationsMet, type Reached } from '../scripts/census/situations-met';
import { GraveTable } from './support/grave-table';

// How far a life comes with each situation of the library (OR-13850). The census had kept the row the page led with
// and no other, so that a story taken up by the second row was not counted, and one the page only led past was as good
// as one that never was.
const stage = `Stage u "what waits under the church" of came-after at v_crypt_vault {
  floor bound to v_crypt. neighbour bound to v_smith. }`;
// A life played by its rows' words, read as the census reads one: what it came to, by the last row of each move.
const lived = async (...rows: string[]): Promise<Reached> => {
  const t = await GraveTable.start(stage), met = new SituationsMet(t.campaign);
  for (const [n, row] of rows.entries()) {
    const from = t.campaign.history.length;
    met.page(n, t);
    await t.play(row);
    met.moved(n, t.campaign.history.slice(from));
  }
  met.page(rows.length, t);
  return met.reached;
};
const life = (name: string, situations: Reached) => ({ life: name, moves: 9, foes: [], things: [], places: 1, back: 0,
  sites: [], deeds: {}, known: [], field: [], cast: [], fieldCast: [], asked: {}, crossed: {}, trail: [], unled: {},
  aimless: 0, situations }) satisfies Life;

describe('what a life has to do with the library\'s situations', () => {
  it('counts one acted in by a row the page did not lead with, and not one gone by', async () => {
    const down = [...GraveTable.down], sat = await lived(...down, 'Sit down by', 'Stay with');
    const passed = await lived(...down, 'ledge', 'vault');
    expect([SituationsMet.stories(sat), SituationsMet.stories(passed)]).toEqual([['came-after'], []]);
    // Told of him, with a row for him, and gone by: where it was lost is said.
    expect(passed['came-after']).toMatchObject({ here: 0, said: 4, shown: 5 });
    expect(passed['came-after']!.done).toBeUndefined();
    // A night on which lives go by what they had acted in falls short, and says of what.
    const kept = MetNight.read([life('sat', sat)]), now = MetNight.read([life('passed', passed)]);
    expect(MetNight.short(now, kept)).toEqual(['situations: 0, kept 1', 'stories: 0, kept 1', 'stories all: 0, kept 1']);
  });
  it('knows every situation of the library by a title of its own, and a favour from a story', () => {
    const library = SituationsMet.library(), titles = library.map(s => s.title);
    expect(new Set(titles).size).toBe(titles.length);
    expect(library.length).toBeGreaterThan(70);
    expect(['tin-bird', 'hay-barn', 'came-after', 'toll-dish'].map(id => SituationsMet.favours.has(id)))
      .toEqual([true, true, false, false]);
  });
});
