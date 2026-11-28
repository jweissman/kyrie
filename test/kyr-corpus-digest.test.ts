import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KyrCorpusDigest } from '../scripts/kyr-corpus-digest';

// What Kyr makes of the written corpus is what it made when the digest was written (OR-2230; the grammars base first,
// OR-2156): every module of data/, read as its folder's bundle reads it, and every effect sentence of the catalogs. A
// text changed since is not compared; one kept the same must make the same module, or be refused by the same complaint.
// A change meant to change what Kyr makes writes the digest again (`bun scripts/kyr-corpus-digest.ts --write`) and says
// so. The whole corpus, cold (about twenty seconds): CI's suite and the night's, not the push lane's.
describe('the corpus as Kyr reads it', () => {
  it('makes of each text kept what it made when the digest was written', () => {
    const kept = (JSON.parse(readFileSync(join(KyrCorpusDigest.root, KyrCorpusDigest.kept), 'utf8')) as
      { digests: Parameters<typeof KyrCorpusDigest.differ>[0] }).digests;
    const now = KyrCorpusDigest.now();
    expect(Object.keys(kept).length).toBeGreaterThan(900);
    expect(KyrCorpusDigest.differ(kept, now)).toEqual([]);
  }, 300000);
});
