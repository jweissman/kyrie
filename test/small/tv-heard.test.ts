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
  // The stage (DR-392): what is told of a place, then the choice where it is answered, and whoever is there speaking
  // their own words out of the telling, cut out where they were painted for it.
  it('stages the place, the player\'s part and each speaker\'s own words, and holds its pictures within it', () => {
    const at = { focus: 30, across: 50 }, wagoner = { src: '', large: 'paintings/large/jester.webp', ...at };
    const amice = { src: '', large: 'paintings/large/sitting-reader.webp', cut: 'paintings/cut/sitting-reader.webp', ...at };
    const beat = { place: 'the road', day: 0, fight: false, painting: 'scene-apothecary',
      faces: { 'THE WAGONER': wagoner, 'AMICE GODSELL': amice } };
    const cues = TvEpisode.cues([
      { ...beat, turn: -1, chose: '', title: 'The cart', said: [{ kind: 'place', text: 'A cart is in the ditch.' }] },
      { ...beat, turn: 0, chose: 'Help him', said: [{ kind: 'event', text: '‘A share?’ says the wagoner. You push.' }] },
      { ...beat, turn: 1, chose: 'Talk', talk: 'Amice Godsell',
        said: [{ kind: 'speech', text: '‘The lockwrights’ ledger is his.’', by: 'Amice Godsell' }] }]);
    expect(cues.map(c => [c.kind, c.speaker ?? '', c.text ?? c.painting, c.cut ?? c.at])).toEqual([
      ['scene', '', 'scene-apothecary', undefined], ['card', '', 'Day 1', undefined], ['card', '', 'the road', undefined],
      ['narration', '', 'A cart is in the ditch.', undefined], ['choice', '', 'Help him.', undefined],
      ['line', 'THE WAGONER', 'A share?', [50, 30]], ['narration', '', 'You push.', undefined],
      ['line', 'AMICE GODSELL', 'The lockwrights’ ledger is his.', amice.cut]]);
    const page = TvEpisode.page('The cart', cues);
    expect([page.includes('{{'), /(?:src|url)\W+(?:https?:|paintings)/.test(page), page.includes('<b>The cart</b>')])
      .toEqual([false, false, true]);
  });
});
