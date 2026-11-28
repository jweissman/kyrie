import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { ClauseCensus } from '../../scripts/clause-census';
import { SpeechTurns } from '../../src/presentation/speech-turns';
import { Typography } from '../../src/presentation/typography';

// A speaker's turn is three sentences at most (OR-2103, the owner's play of 28 November: Rudd, the old woods' dealer,
// had said seven at once): SpeechTurns says a speech in turns, the rest asked for (SpeechOwed). Over what every first
// hour meets (ClauseCensus's first hour: the origins, the town and its undertown, the region's places, the voice
// tables), every speech said so comes in turns of three sentences or fewer, its words all said and none twice; and a
// ratchet on how many are written past a turn, which may fall as they are edited and never rise.
class FirstHourSpeech {
  static all(): string[] {
    const files = [...new Glob('data/**/*.{kyr,kyrt}').scanSync('.'),
      ...new Glob('data/{voice,generation,origins}/**/*.json').scanSync('.')].filter(f => ClauseCensus.firstHour.test(f));
    return files.flatMap(f => ClauseCensus.strings(f))
      .filter(s => SpeechTurns.spans(Typography.curl(s)).some(x => x.quoted));
  }
  static bare(text: string): string {
    return Typography.curl(text).replace(/[‘’“”'"]/g, '').replace(/\s+/g, ' ').trim();
  }
}
describe('speech in turns', () => {
  it('cuts a speech at its third sentence said, the narration between the words kept with its turn', () => {
    const said = '‘Have you been into the old woods?’ says Rudd, and looks at your boots. ‘Go up by the field path. '
      + 'Bring back woundwort. Keep away from the holly. Nobody goes there.’';
    expect(SpeechTurns.turns(said)).toEqual(['‘Have you been into the old woods?’ says Rudd, and looks at your boots. '
      + '‘Go up by the field path. Bring back woundwort.’', '‘Keep away from the holly. Nobody goes there.’']);
    // An apostrophe is no closing mark, nor is a plural's where a stop closes the words later.
    expect(SpeechTurns.turns('‘The burners’ fire went out. They didn’t come back. A. B.’ says Tam.'))
      .toEqual(['‘The burners’ fire went out. They didn’t come back. A.’', '‘B.’ says Tam.']);
    expect(SpeechTurns.apart('Rudd looks up. ‘You’re not from here.’'))
      .toEqual({ doing: 'Rudd looks up.', words: '‘You’re not from here.’' });
    expect(SpeechTurns.apart('Aldith says, ‘Not here.’')).toBeUndefined();
  });
  it('says every first-hour speech in turns of three sentences, every word of it once', () => {
    const all = FirstHourSpeech.all();
    expect(all.length).toBeGreaterThan(500);
    const over = all.filter(s => SpeechTurns.turns(s).some(t => SpeechTurns.spoken(t) > SpeechTurns.sentences));
    expect(over).toEqual([]);
    const changed = all.filter(s => FirstHourSpeech.bare(SpeechTurns.turns(s).join(' ')) !== FirstHourSpeech.bare(s));
    expect(changed).toEqual([]);
  });
  it('is written past a turn no more often than it was', () => {
    const held = 274;
    expect(FirstHourSpeech.all().filter(s => SpeechTurns.spoken(s) > SpeechTurns.sentences).length)
      .toBeLessThanOrEqual(held);
  });
});
