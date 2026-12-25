import { describe, expect, it } from 'bun:test';
import { TvEpisode } from '../../scripts/tv-episode';
import { TvStory } from '../../scripts/tv/story';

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
  it('stages the place, the player\'s part and each speaker\'s own words', () => {
    const at = { focus: 30, across: 50 }, wagoner = { src: '', large: 'paintings/large/jester.webp', ...at };
    const amice = { src: '', large: 'paintings/large/sitting-reader.webp', cut: 'paintings/cut/sitting-reader.webp', focus: 12 };
    const beat = { place: 'the road', day: 0, fight: false, painting: 'scene-apothecary',
      faces: { 'THE WAGONER': wagoner, 'AMICE GODSELL': amice } };
    const cues = TvEpisode.cues([
      { ...beat, turn: -1, chose: '', title: 'The cart', said: [{ kind: 'place', text: 'A cart is in the ditch.' }] },
      { ...beat, turn: 0, chose: 'Help him', said: [{ kind: 'event', text: '‘A share?’ says the wagoner. You push.' }] },
      { ...beat, turn: 1, chose: 'Talk', talk: 'Amice Godsell',
        said: [{ kind: 'speech', text: '‘The lockwrights’ ledger is his.’', by: 'Amice Godsell' }] }]);
    expect(cues.map(c => [c.kind, c.speaker ?? '', c.text ?? c.painting, c.cut ? [c.cut, c.at] : c.at])).toEqual([
      ['scene', '', 'scene-apothecary', undefined], ['card', '', 'Day 1', undefined], ['card', '', 'the road', undefined],
      ['narration', '', 'A cart is in the ditch.', undefined], ['choice', '', 'You help him.', undefined],
      ['line', 'THE WAGONER', 'A share?', [50, 30]], ['narration', '', 'You push.', undefined], ['choice', '', 'You talk.', undefined],
      ['line', 'AMICE GODSELL', 'The lockwrights’ ledger is his.', [amice.cut, [50, 12]]]]);
    // What the player asked or did is said, whatever answers it, as what they did.
    expect(['Amice Godsell: why she was left behind', 'Sable: the country round', 'To Falkor\'s herb-shop',
      'Talk to Dionis Wade — give healing herbs', 'Talk to Olive Wade — speak with Olive Wade', 'Haggle with Finnan · an even chance · one try',
      'region__s1#talk'].map(l => TvEpisode.did(l))).toEqual(['You ask Amice Godsell why she was left behind.',
      'You ask Sable about the country round.', 'You go to Falkor\'s herb-shop.',
      'You talk to Dionis Wade, and give healing herbs.', 'You talk to Olive Wade.', 'You haggle with Finnan.', undefined]);
    expect(TvEpisode.episode([], 'A fever on the green!')).toEqual({ id: 'a_fever_on_the_green',
      title: 'A fever on the green!', cues: [] });
  });
  // An episode is one story (DR-407, OR-11197): whose an act and a telling are is read from the engine's ids. What
  // other stories say on the way of it (a cart in the ditch, a parade) is left out, and nothing is added.
  it('keeps one story\'s acts and tellings, the way in, the way of its aim and the places it passes', () => {
    const beat = { place: 'the green', day: 0, fight: false }, line = (text: string, more: object = {}) =>
      ({ kind: 'event' as const, text, ...more });
    const told = new TvStory('fever').of([
      { ...beat, turn: -1, chose: '', said: [line('You have come looking for work.', { from: 'origin__way', place: true }),
        line('A child is ill.', { from: 'fever__met' }), line('A parade goes by.', { from: 'circus__parade' })] },
      { ...beat, turn: 0, chose: 'Help the carter', act: 'cart__push', said: [line('The cart comes free.')] },
      { ...beat, turn: 1, chose: 'Buy healing herbs', act: 'shop__buy', led: true,
        said: [line('You pay Falkor two coins.'), line('A tinker sits here.', { from: 'tinker__met', near: 'tinker__girl' })] },
      { ...beat, turn: 2, chose: 'Give the child the herbs', act: 'fever__dose', said: [line('The child sleeps.')] }]);
    expect(told.map(b => b.said.map(l => l.text))).toEqual([['You have come looking for work.', 'A child is ill.'],
      ['You pay Falkor two coins.'], ['The child sleeps.']]);
  });
});
