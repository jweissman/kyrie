import { describe, expect, it } from 'bun:test';
import { ClauseLoad } from '../../src/presentation/clause-load';
import { ClauseCensus } from '../../scripts/clause-census';
import kept from '../../ratchets.json';

// What a sentence makes the reader carry (the owner, 14 November: empty words are an obstacle, and the long compound
// sentence is the engine's tic, which a count of sentences does not see). And a ratchet: the prose every first hour
// meets (origins, the town and its undertown, the region's generated places, the voice tables) may grow lighter and
// never heavier; lower `held` as it is edited.
describe('the clause load', () => {
  it('counts an authored source once, not its generated installation projection', () => {
    expect(ClauseCensus.authored('data/generation/tables/creatures.generated.json')).toBe(false);
    expect(ClauseCensus.authored('data/generation/tables/creatures.json')).toBe(true);
  });
  it('finds the sentence that chains clause on clause, and passes the one that says one thing', () => {
    expect(ClauseLoad.heavy('The causeway runs on its piles across the last of the fen, and at the end of it is '
      + 'Misthythe: low roofs against the sky, masts at the landing, eel-traps stacked against the walls.')).toBe(true);
    expect(ClauseLoad.heavy('Haze\'s dart kills the first rat.')).toBe(false);
    expect(ClauseLoad.heavy('Between you and the horse, the cart comes out of the ditch.')).toBe(false);
  });
  it('is no heavier in what every first hour meets than it was', () => {
    const heavy = ClauseCensus.count(true).reduce((n, c) => n + c.heavy.length, 0);
    expect(heavy).toBeLessThanOrEqual(kept['clause-load.heavy'].value);
  });
  // And by the page (the owner, 29 November: "penalize pages not just with long sentences but too many clauses"): an
  // authored string past a screen's ten clauses (ScreenCensus.bounds) is a screen crowded by itself. Lower `held` as
  // they are cut; `bun -e` ClauseCensus.pages(10) lists them.
  it('crowds no more screens by one page than it did', () => {
    expect(ClauseCensus.pages(10).length).toBeLessThanOrEqual(kept['clause-load.pages'].value);
  });
  // A chapter opens over the place it opens at, and beside the aim met by coming there: eight clauses of a valley,
  // eight of its day and two of the aim had been one screen's eighteen (OR-12585). Five leave the place its three.
  it('opens no more chapters past what leaves a place room beside them than it did', () => {
    expect(ClauseCensus.chapters(5).length).toBeLessThanOrEqual(kept['clause-load.chapters'].value);
  });
});
