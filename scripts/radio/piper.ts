import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { Casting } from './casting';
import type { Synth, Voice } from './script';
import { Shell } from './shell';
import { Track } from './track';

// Piper: one .onnx per voice; the narrator is alan where it is installed, the rest are the cast.
export class Piper implements Synth {
  constructor(private readonly bin: string, private readonly tmp: string) {}
  async speak(text: string, v: Voice): Promise<Int16Array> {
    const out = join(this.tmp, 'line.wav');
    Shell.run([this.bin, '-m', v.id, '-f', out, '--length-scale', '0.92', '--sentence-silence', '0.15'], text);
    return Track.pcm(readFileSync(out));
  }
  static casting(dir: string): Casting | undefined {
    const models = readdirSync(dir).filter((f) => f.endsWith('.onnx')).sort().map((f) => join(dir, f));
    const narrator = models.find((m) => basename(m).includes('alan')) ?? models[0];
    if (!narrator) { return undefined; }
    const cast = models.filter((m) => m !== narrator);
    return new Casting(cast.length ? cast : [narrator], narrator);
  }
}
