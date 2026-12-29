// What is held of the sound of the first hour's prose (ratchets.json's sound.*; test/small/sound): its leaden
// sentences, its jingles, and its words kept back and said past their allowance. A reading is kept by the text it was
// read of and the scripts that read it (node_modules/.cache), so that with neither changed nothing is said again and
// the dictionary is not loaded.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Glob } from 'bun';
import { SpeechCorpus } from '../../src/cli/speech-corpus';

export type Held = Record<'leaden' | 'jingles' | 'reserved', number>;
export class SoundHeld {
  private static readonly kept = 'node_modules/.cache/kyrie-sound/held.json';
  // What a reading is made by, besides the prose.
  private static readonly readers = ['scripts/sound/*.ts', 'data/editorial/reserved-words.json', 'package.json',
    'src/cli/speech-corpus.ts', 'src/presentation/{sentences,speech-turns,typography}.ts'];
  static async count(): Promise<Held> {
    const of = this.digest(), kept = this.read();
    if (kept?.of === of) { return kept.held; }
    const [{ HeardProse }, { SoundCensus }, { ReservedWords }] = await Promise.all([import('./heard'),
      import('./sound-census'), import('./reserved-words')]);
    const first = HeardProse.corpus(true), sound = SoundCensus.of(first);
    const held = { leaden: sound.leaden.length, jingles: sound.jingles.length, reserved: ReservedWords.count(first) };
    mkdirSync(dirname(this.kept), { recursive: true });
    writeFileSync(this.kept, JSON.stringify({ of, held }));
    return held;
  }
  private static digest(): string {
    const by = this.readers.flatMap(r => [...new Glob(r).scanSync('.')]).sort(), all = new Bun.CryptoHasher('sha1');
    for (const file of [...by, ...SpeechCorpus.files(true)]) { all.update(`${file}\0`).update(readFileSync(file)); }
    return all.digest('hex');
  }
  private static read(): { of: string; held: Held } | undefined {
    try { return JSON.parse(readFileSync(this.kept, 'utf8')) as { of: string; held: Held }; } catch { return undefined; }
  }
}
