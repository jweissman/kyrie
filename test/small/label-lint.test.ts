import { describe, expect, it } from 'bun:test';
import { LabelLint } from '../../scripts/label-lint';
import kept from '../../ratchets.json';

// No circumlocution in a row's words (the owner, 30 November, night: "We should avoid this quasi-mysterious
// circumlocutory style 'what is X', 'what grows there' … Just say 'the local plants' or better yet, something actually
// specific and meaningful"). A question-word in an authored label outside a literal question the player asks is a
// breach (scripts/label-lint.ts): none in what every first hour meets (the origins, the generation templates, the
// voice tables), and the rest of data/ no more than the ratchet holds, which may only fall (688 on 30 November; 652
// once the first hour's and the golden walk's were said plainly).
describe('a row\'s words', () => {
  it('tell a literal question from a circumlocution', () => {
    expect(LabelLint.breach('Say you have come for what grows there')).toBe('what');
    expect(LabelLint.breach('Ask Finnan where the mill is')).toBeUndefined();
    expect(LabelLint.breach('{{dealer}} asks what brings you to the woods')).toBeUndefined();
    expect(LabelLint.breach('\'Tell me what it is worth first.\'')).toBeUndefined();
    expect(LabelLint.breach('Say you have come for herbs')).toBeUndefined();
  });
  it('hold no question-word outside a question in what every first hour meets', () => {
    expect(LabelLint.read(true).map(c => `${c.file}:${c.line} ${c.label}`)).toEqual([]);
  });
  it('hold no more of them across data/ than the ratchet keeps', () => {
    expect(LabelLint.read().length).toBeLessThanOrEqual(kept['label-lint'].value);
  });
});
