import { describe, expect, it } from 'bun:test';
import { SpeechCorpus } from '../../src/cli/speech-corpus';
import { SpeechMeasure } from '../../src/presentation/speech-measure';
import { SpeechTurns } from '../../src/presentation/speech-turns';
import { Typography } from '../../src/presentation/typography';

// A speaker's turn says three things at most and fills five lines of the talk page on a phone at most, whichever comes
// first (OR-2500, the owner's play of 29 November: "Orym told me five different things"; before it OR-2103, three
// sentences, the owner's play of 28 November: Rudd, the old woods' dealer, had said seven at once): SpeechTurns says a
// speech in turns by SpeechMeasure, the rest asked for (SpeechOwed). Over every speech line every first hour meets
// (SpeechCorpus's first hour: the origins, the generation tables and templates, the voice tables), every turn is
// within the bounds but one whose single sentence is past them (a turn is never cut within a sentence: the prose
// census's run-ons are its remedy), its words all said and none twice.
const bare = (text: string) => Typography.curl(text).replace(/[‘’“”'"]/g, '').replace(/\s+/g, ' ').trim();
describe('speech in turns', () => {
  it('counts a thing for each sentence and each clause joined into one, and a line for each forty characters', () => {
    expect(SpeechMeasure.said('Go up by the field path.')).toBe(1);
    expect(SpeechMeasure.said('Go up by the field path, and keep to the old ride.')).toBe(1);
    expect(SpeechMeasure.said('Rain on the thatch; the price of skins.')).toBe(2);
    expect(SpeechMeasure.said('Bring bread and salt and a coin.')).toBe(3);
    expect(SpeechMeasure.said('Bread and salt.')).toBe(1);
    expect(SpeechMeasure.drawn('x'.repeat(40))).toBe(1);
    expect(SpeechMeasure.drawn(`${'word '.repeat(8)}word`)).toBe(2);
  });
  // The loft of the Mint had opened "‘Dogs west first.", a quotation that never closed (returner-v3-1, P213: OR-12392).
  it('closes a quotation that a glance cuts inside, and opens one it begins inside', () => {
    const note = 'A note says, ‘Dogs west first. East shuts their gate.’ It is torn.';
    expect(SpeechTurns.part(note, 0)).toBe('A note says, ‘Dogs west first.’');
    expect(SpeechTurns.part(note, 1)).toBe('‘East shuts their gate.’');
    expect(SpeechTurns.part(note, 0, 2)).toBe('A note says, ‘Dogs west first. East shuts their gate.’');
    expect(SpeechTurns.part(note, 0, 3)).toBe(note);
    expect(SpeechTurns.part('The burners’ fire is out. Nobody is here.', 0)).toBe('The burners’ fire is out.');
  });
  it('cuts a speech before its fourth thing said, the narration between the words kept with its turn', () => {
    const said = '‘Have you been into the old woods?’ says Rudd, and looks at your boots. ‘Go up by the field path. '
      + 'Bring back woundwort. Keep away from the holly. Nobody goes there.’';
    expect(SpeechTurns.turns(said)).toEqual(['‘Have you been into the old woods?’ says Rudd, and looks at your boots. '
      + '‘Go up by the field path. Bring back woundwort.’', '‘Keep away from the holly. Nobody goes there.’']);
    expect(SpeechTurns.turns('‘Go up by the field path; keep to the old ride. Bring back woundwort; sell it.’'))
      .toEqual(['‘Go up by the field path; keep to the old ride.’', '‘Bring back woundwort; sell it.’']);
    // Narration that introduces the next words goes with them, never left at a turn's end.
    expect(SpeechTurns.turns('‘A; b; c.’ Then, quieter: ‘D.’')).toEqual(['‘A; b; c.’', 'Then, quieter: ‘D.’']);
    // An apostrophe is no closing mark, nor is a plural's where a stop closes the words later.
    expect(SpeechTurns.turns('‘The burners’ fire went out. They didn’t come back. A. B.’ says Tam.'))
      .toEqual(['‘The burners’ fire went out. They didn’t come back. A.’', '‘B.’ says Tam.']);
    expect(SpeechTurns.apart('Rudd looks up. ‘You’re not from here.’'))
      .toEqual({ doing: 'Rudd looks up.', words: '‘You’re not from here.’' });
    expect(SpeechTurns.apart('Aldith says, ‘Not here.’')).toBeUndefined();
  });
  it('sets a complete gesture apart and keeps the introduction with the answer', () => {
    const doing = 'The Lady is quiet so long you think she has gone to sleep.';
    const words = 'Then she says, to the ceiling, ‘Eleven.’ A breath. ‘I was eleven. I meant to do the twelfth '
      + 'on the day I came home, with my own pin, standing on the box.’';
    const parts = SpeechTurns.apart(`${doing} ${words}`);
    expect(parts).toEqual({ doing, words });
    expect(SpeechTurns.cut(parts!.words)).toEqual({ said: words });
    expect(SpeechTurns.apart('Dr. Vale murmurs, ‘Eleven.’')).toBeUndefined();
  });
  it('cuts a speech before its sixth line, however few things it has said', () => {
    const long = 'The old ride runs on between the oaks for a mile or more past the stumps the burners left behind them '
      + 'in the wet ground.';
    const turns = SpeechTurns.turns(`‘${long} ${long}’`);
    expect(turns.map(t => [SpeechTurns.said(t), SpeechMeasure.drawn(t)])).toEqual([[1, 4], [1, 4]]);
    expect(SpeechMeasure.drawn(`‘${long} ${long}’`)).toBe(7);
  });
  // Eamon of Riverview (a1), of the players, had ended on "for seven and a bear,’ says Eamon," (OR-10826).
  it('ends a turn cut between the halves of a sentence with a stop, and begins the next as one', () => {
    const line = '‘Four nights’ bed and board for seven and a bear,’ says Eamon, ‘and the bear eats for three. Eight coin. '
      + 'They had it, too. The whole town went to see them.’';
    expect(SpeechTurns.turns(line)).toEqual(['‘Four nights’ bed and board for seven and a bear,’ says Eamon.',
      '‘And the bear eats for three. Eight coin. They had it, too.’', '‘The whole town went to see them.’']);
  });
  // "‘The cisterns at the old cisterns under the beeches?’" was all an innkeeper said of them until asked to go on
  // (the second outings, 27 December, OR-12509).
  it('is never the question back alone, nor a word', () => {
    const long = 'The old folk held the springs in there, they say, behind gates of bronze, and you can hear the water running under the hill on a still night, '
      + 'and the frogs, and the bell.';
    const [first, ...rest] = SpeechTurns.turns(`‘The cisterns? ${long} Nobody goes past the first stair.’`);
    expect([first, rest]).toEqual([`‘The cisterns? ${long}’`, ['‘Nobody goes past the first stair.’']]);
    expect(SpeechTurns.turns(`‘Willow?’ says Roger. ‘${long}’`)).toEqual([`‘Willow?’ says Roger. ‘${long}’`]);
    expect(SpeechTurns.turns(`‘Father,’ says Kezia. ‘${long}’`)).toEqual([`‘Father,’ says Kezia. ‘${long}’`]);
    expect(SpeechTurns.over(first!)).toBe(false);
  });
  it('says every first-hour speech in turns within the bounds, every word of it once', () => {
    const all = SpeechCorpus.lines(true).map(l => l.text);
    expect(all.length).toBeGreaterThan(900);
    const over = all.filter(s => SpeechTurns.turns(s).some(t => SpeechTurns.over(t) && SpeechTurns.spoken(t) > 1));
    expect(over).toEqual([]);
    // Its words, whatever stop a turn's end puts for a comma and the capital after it (OR-10826).
    const words = (x: string) => bare(x).replace(/[.,]/g, '').toLowerCase();
    expect(all.filter(s => words(SpeechTurns.turns(s).join(' ')) !== words(s))).toEqual([]);
  });
});
