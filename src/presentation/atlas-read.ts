import { MercyOntologies, type MercyOntology } from 'kyr-lang';
import type { Aspect } from './glance-types';

// The Atlas as the setting declares it (data/rules/atlas.mercy, a Mercy ontology: OR-2461), read once for every text a
// setting gives: each Aspect its words, its signs and, where it has one, its Tone; each Tone its sRGB; each Reach how
// far off an aspect is perceived, and by what.
export interface AspectSigns { sign: string; plain: string; emblem?: string }
export interface Reach { aspect: Aspect; places: number; by?: string }
// A shade of a tone for one mark alone (a line known for sure, deep blue: the owner, 1 December), by what it marks.
export interface Shade { id: string; tone: string; rgb: readonly [number, number, number] }
export interface Atlas {
  tones: Readonly<Record<Aspect, string>>; words: Readonly<Record<Aspect, string>>;
  // What a mark of each says of the act it is on, asked why (MarkAsked).
  asked: Readonly<Record<Aspect, string>>;
  rgb: Readonly<Record<string, readonly [number, number, number]>>; precedence: readonly Aspect[];
  iconed: readonly Aspect[]; order: readonly Aspect[];
  signs: Readonly<Record<Aspect, AspectSigns>>; reach: readonly Reach[];
  shades: Readonly<Record<string, Shade>>;
  // The kinds of thing that keep each aspect's promise (Keeps; ActAnswers), of each aspect that promises something.
  keeps: Readonly<Record<Aspect, readonly string[]>>;
}
export class AtlasRead {
  private static readonly read = new Map<string, Atlas>();
  // A setting's text read already, as this script's build read it (BuiltAtlas): a page and its engine read none.
  static given(text: string, atlas: Atlas): void { this.read.set(text, atlas); }
  static of(text: string): Atlas {
    let atlas = this.read.get(text);
    if (!atlas) { this.read.set(text, atlas = text ? this.made(MercyOntologies.read(text)) : this.none); }
    return atlas;
  }
  private static readonly none: Atlas = { tones: {}, words: {}, asked: {}, rgb: {}, precedence: [], iconed: [],
    order: [], signs: {}, reach: [], shades: {}, keeps: {} };
  private static made(o: MercyOntology): Atlas {
    const aspects = o.instances.Aspect, tones = o.instances.Tone;
    if (!aspects || !tones) { throw new Error(`The Atlas ${o.id} declares no form Aspect or Tone`); }
    const toned = aspects.filter(a => a.fields.tone !== undefined), iconed = aspects.filter(a => !toned.includes(a));
    return {
      tones: Object.fromEntries(toned.map(a => [a.id, String(a.fields.tone)])),
      words: Object.fromEntries(aspects.map(a => [a.id, a.name ?? a.id])),
      asked: Object.fromEntries(aspects.map(a => [a.id, String(a.fields.asked)])),
      rgb: Object.fromEntries(tones.map(t => [t.id, [t.fields.red, t.fields.green, t.fields.blue].map(Number) as
        [number, number, number]])),
      precedence: toned.map(a => a.id), iconed: iconed.map(a => a.id), order: [...toned, ...iconed].map(a => a.id),
      signs: Object.fromEntries(aspects.map(a => [a.id, { sign: String(a.fields.sign), plain: String(a.fields.plain),
        ...a.fields.emblem === undefined ? {} : { emblem: String(a.fields.emblem) } }])),
      reach: (o.instances.Reach ?? []).map(r => ({ aspect: String(r.fields.aspect), places: Number(r.fields.places),
        ...r.fields.by === undefined ? {} : { by: String(r.fields.by) } })),
      shades: Object.fromEntries((o.instances.Shade ?? []).map(s => [String(s.fields.marks), { id: s.id,
        tone: String(s.fields.tone), rgb: [s.fields.red, s.fields.green, s.fields.blue].map(Number) as
          [number, number, number] }])),
      keeps: this.kept(o.instances.Keeps ?? []),
    };
  }
  private static kept(keeps: MercyOntology['instances'][string]): Atlas['keeps'] {
    const out: Record<Aspect, string[]> = {};
    for (const k of keeps) { (out[String(k.fields.aspect)] ??= []).push(String(k.fields.by)); }
    return out;
  }
}
