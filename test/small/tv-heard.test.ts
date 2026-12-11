import { describe, expect, it } from 'bun:test';
import { TvEpisode } from '../../scripts/tv-episode';

// Kyrie TV's lines as a listener hears them (the owner, 13 December: "the very first line is some leaked internal
// engine id … and it's literally spoken out"; "it also reads out dice literally"): nothing with an engine id said, a
// check told as what came of it, a die's working left out.
describe('a Kyrie TV line as it is heard', () => {
  it('says no engine id, tells a check by what came of it, and leaves the dice out', () => {
    expect(TvEpisode.heard('oubliette__turn_your_back_to_the_draught')).toBeUndefined();
    expect(TvEpisode.heard('Cecily fails the woodcraft check (d20 6 + wisdom -1 = 5 against 16).'))
      .toBe('Cecily tries, and fails.');
    expect(TvEpisode.heard('Cecily makes the lockwork check (d20 15 + dexterity 2 + lockwork 2 = 19 against 13).'))
      .toBe('Cecily manages it.');
    expect(TvEpisode.heard('The grille gives (d20 17) at last.')).toBe('The grille gives at last.');
    expect(TvEpisode.heard('Pitch dark. Two matches left.')).toBe('Pitch dark. Two matches left.');
  });
});
