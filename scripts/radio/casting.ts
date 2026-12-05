import type { Cue, Voice } from './script';

export class Casting {
  constructor(private readonly voices: string[], private readonly narrator: string) {}

  voice(cue: Cue): Voice {
    if (cue.narrator) {return { id: this.narrator, gain: 0.7 };}
    return { id: this.voices[Casting.hash(cue.speaker) % this.voices.length] ?? this.narrator, gain: 1 };
  }

  static hash(s: string): number {
    let h = 2166136261;
    for (const c of s) {h = Math.imul(h ^ c.charCodeAt(0), 16777619);}
    return h >>> 0;
  }
}
