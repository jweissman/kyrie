import { describe, expect, it } from 'bun:test';
import { AnswerCensus } from '../../scripts/answer-census';
import kept from '../../ratchets.json';

// A talk's answer is short (the owner, 29 November: "just asking someone what they were doing turned into CLOVIS
// telling / the engine narrating 10 sentences of content. We really need to prune things back"). Over every topic's
// answer every first hour meets (the origins, the generation templates, the voice tables, an occupation's talk), the
// sentences an answer tells, on the mean (a ratchet that may only fall), and no answer past three (the owner, 30
// November, of a trader's first talk: "anything more than three sentences in a turn should make the build go red"). A
// long answer is cut to one fact a sentence, or the rest moved to a further ask the player chooses.
describe('the length of a talk\'s answer', () => {
  it('counts an answer\'s sentences with the narration round its words', () => {
    expect(AnswerCensus.sentences('\'Up at three,\' says Wat. \'Every day of my life.\'')).toBe(2);
  });
  it('is no longer, over what every first hour meets, than it was', () => {
    const r = AnswerCensus.read();
    expect(r.answers).toBeGreaterThan(300);
    expect(r.mean).toBeLessThanOrEqual(kept['answer-census.mean'].value);
  });
  it('tells no answer past three sentences', () => {
    expect(AnswerCensus.read().long.map(a => `${a.file} ${a.topic}: ${a.text}`)).toEqual([]);
  });
});
