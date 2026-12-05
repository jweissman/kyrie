import { Casting } from './casting';
import type { Synth, Voice } from './script';
import { Shell } from './shell';
import { Track } from './track';

// espeak-ng: no download, robotic, speaks at 22050 Hz.
export class Espeak implements Synth {
  constructor(private readonly bin: string) {}
  async speak(text: string, v: Voice): Promise<Int16Array> {
    return Track.pcm(Shell.run([this.bin, '-v', v.id, '-s', '165', '--stdout', text]));
  }
  static casting(): Casting {
    return new Casting(['en-gb+m3', 'en-gb+f3', 'en-us+m7', 'en-gb+f4', 'en-us+m2'], 'en-gb+m1');
  }
}
