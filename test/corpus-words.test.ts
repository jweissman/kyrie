import { describe, expect, it } from 'bun:test';
import { CorpusWords } from '../scripts/corpus-words';

// The one count (OR-9584), on a tiny work: a scene's speech, its told line and its choice's label are counted as the
// compiler lowers them, and a .kyr's quoted string; a stage direction (CONT'D), an effect, a comment and a module's
// title are not.
describe('the one count reads what a player reads', async () => {
  const root = 'test/fixtures/corpus-words', kyr = 'data/adventures/tiny/tiny.kyr';
  const scene = 'data/adventures/tiny/tiny.scene', counted = await CorpusWords.count(root, [kyr, scene]);
  it('counts a .kyr\'s quoted string, and neither its comment nor its title', () => {
    expect(counted.files[kyr]).toBe(3); // "the toll yard"
  });
  it('counts a scene\'s label, told line and speech, and neither its direction nor its effects', () => {
    // "Ask Ned about the bridge" (5), "Ned looks up from the brake." (6), "The bridge was free once." (5).
    expect(counted.files[scene]).toBe(16);
  });
  it('counts them by their work', () => {
    expect(counted).toMatchObject({ words: 19, areas: { 'adventures/tiny': 19 } });
  });
});
