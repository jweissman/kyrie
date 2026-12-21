import { describe, expect, it } from 'bun:test';
import { SpeechTurns } from '../src/presentation/speech-turns';
import { Typography } from '../src/presentation/typography';

// Marks curled as a compositor sets them; a word that has lost its head keeps an apostrophe there ("'em" had become
// an opening quote: Hessel friction 11).
describe('the page set as a book is', () => {
  it('keeps Finnan’s offer and payment in direct speech and shortened years in their sentence', () => {
    for (const words of ['12 coin for the beetles,', '12 coin,', '15 coin.']) {
      const line = Typography.curl(`'${words}' says Finnan, counting them into your hand.`);
      expect(line).toStartWith(`‘${words}’`);
      expect(SpeechTurns.spans(line).filter(s => s.quoted)).toHaveLength(1);
    }
    expect(Typography.curl(`'In '86,' she says. '12 now.'`)).toBe('‘In ’86,’ she says. ‘12 now.’');
    expect(Typography.curl(`'86 and '87. '12 now.'`)).toBe('’86 and ’87. ‘12 now.’');
  });
  it('opens and closes quotations, and keeps an apostrophe where a word lost its head', () => {
    expect(Typography.curl(`'Leave 'em be,' she said. "Go on."`)).toBe('‘Leave ’em be,’ she said. “Go on.”');
    expect(Typography.curl(`'Tis the season; rock 'n' roll; the winter of '86`))
      .toBe('’Tis the season; rock ’n’ roll; the winter of ’86');
    expect(Typography.curl(`the word 'bell', and the miller's son`)).toBe('the word ‘bell’, and the miller’s son');
  });
});
