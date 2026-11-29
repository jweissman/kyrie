import { describe, expect, it } from 'bun:test';
import { AnswerCensus } from '../../scripts/answer-census';

// A talk's answer is short (the owner, 29 November: "just asking someone what they were doing turned into CLOVIS
// telling / the engine narrating 10 sentences of content. We really need to prune things back"). Over every topic's
// answer every first hour meets (the origins, the generation templates, the voice tables, an occupation's talk), the
// sentences an answer tells, on the mean, and the answers past three: a ratchet that may only fall (lower `held` as
// answers are cut; a long answer is cut, or the rest moved to a further ask the player chooses).
describe('the length of a talk\'s answer', () => {
  it('counts an answer\'s sentences with the narration round its words', () => {
    expect(AnswerCensus.sentences('\'Up at three,\' says Wat. \'Every day of my life.\'')).toBe(2);
  });
  it('is no longer, over what every first hour meets, than it was', () => {
    const held = { mean: 3.61, long: 190 }, r = AnswerCensus.read();
    expect(r.answers).toBeGreaterThan(300);
    expect(r.mean).toBeLessThanOrEqual(held.mean);
    expect(r.long.length).toBeLessThanOrEqual(held.long);
  });
});
