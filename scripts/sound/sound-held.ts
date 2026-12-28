// What is held of the sound of the first hour's prose (ratchets.json's sound.*; test/small/sound): its leaden
// sentences, its jingles, and its words kept back and said past their allowance. Read once.
import { HeardProse } from './heard';
import { ReservedWords } from './reserved-words';
import { SoundCensus } from './sound-census';

export class SoundHeld {
  static count(): { leaden: number; jingles: number; reserved: number } {
    const first = HeardProse.corpus(true), sound = SoundCensus.of(first);
    return { leaden: sound.leaden.length, jingles: sound.jingles.length, reserved: ReservedWords.count(first) };
  }
}
