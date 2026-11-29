import { MercyOntologies, type MercyOntology } from 'kyr-lang';
import type { Aspect } from './glance-types';

// The Atlas as the setting declares it (data/rules/atlas.mercy, a Mercy ontology: OR-2461), read once for every text a
// setting gives: each Aspect its words and, where it has one, its Tone; each Tone its sRGB.
export interface Atlas {
  tones: Readonly<Record<Aspect, string>>; words: Readonly<Record<Aspect, string>>;
  rgb: Readonly<Record<string, readonly [number, number, number]>>; precedence: readonly Aspect[];
  iconed: readonly Aspect[]; order: readonly Aspect[];
}
export class AtlasRead {
  private static readonly read = new Map<string, Atlas>();
  static of(text: string): Atlas {
    let atlas = this.read.get(text);
    if (!atlas) { this.read.set(text, atlas = text ? this.made(MercyOntologies.read(text)) : this.none); }
    return atlas;
  }
  private static readonly none: Atlas = { tones: {}, words: {}, rgb: {}, precedence: [], iconed: [], order: [] };
  private static made(o: MercyOntology): Atlas {
    const aspects = o.instances.Aspect, tones = o.instances.Tone;
    if (!aspects || !tones) { throw new Error(`The Atlas ${o.id} declares no form Aspect or Tone`); }
    const toned = aspects.filter(a => a.fields.tone !== undefined), iconed = aspects.filter(a => !toned.includes(a));
    return {
      tones: Object.fromEntries(toned.map(a => [a.id, String(a.fields.tone)])),
      words: Object.fromEntries(aspects.map(a => [a.id, a.name ?? a.id])),
      rgb: Object.fromEntries(tones.map(t => [t.id, [t.fields.red, t.fields.green, t.fields.blue].map(Number) as
        [number, number, number]])),
      precedence: toned.map(a => a.id), iconed: iconed.map(a => a.id), order: [...toned, ...iconed].map(a => a.id),
    };
  }
}
