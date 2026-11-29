import type { Aspect, Observation } from './module';

// The sense a narrative element reaches the company by (the senses direction, axe-1129; OR-3130): sight,
// sound, smell, touch, taste, or beyond the five (a ward felt by the arcane, a presence by second sight). Written where
// the words are, `by <sense>` before them, and in several senses one after another, `by sight "…" or by touch "…"`,
// the first the company has now told. An element that says none has its aspect's: what is seen (a fixture, a feature,
// a sign, an ambience, the weather, a reading) by sight; a thing heard (`sound`) by sound and one felt (`felt`) by
// touch; what is told as known (hearsay, a revelation, an event) by none. The aspects `sound` and `felt` are what
// `by sound` and `by touch` lower to where no other aspect is said, so that the two spellings make one observation;
// a sense the aspect already says is not kept beside it.
export type Sense = 'sight' | 'sound' | 'smell' | 'touch' | 'taste' | 'beyond';
export interface Sensed { sense: string; text: string }
export class ObservationSense {
  static readonly senses: readonly Sense[] = ['sight', 'sound', 'smell', 'touch', 'taste', 'beyond'];
  private static readonly told: ReadonlySet<string> = new Set(['hearsay', 'revelation', 'event']);
  // The sense an aspect says, or none (told as known).
  static implied(aspect: Aspect | undefined): Sense | undefined {
    if (aspect === 'sound') { return 'sound'; }
    if (aspect === 'felt') { return 'touch'; }
    return this.told.has(aspect ?? '') ? undefined : 'sight';
  }
  // An observation's parts from its aspect and its telling, as the parser makes them: a plain string is its words; a
  // sensed telling's first is its words and its sense, the rest its variants. The refusals are the compiler's.
  static lowered(aspect: Aspect | undefined, telling: string | Sensed[]):
    Pick<Observation, 'aspect' | 'text' | 'sense' | 'variants'> {
    if (typeof telling === 'string') { return { ...aspect ? { aspect } : {}, text: telling }; }
    const [first, ...rest] = telling, sense = first!.sense as Sense;
    const lowered = aspect ?? (sense === 'sound' ? 'sound' : sense === 'touch' ? 'felt' : undefined);
    return { ...lowered ? { aspect: lowered } : {}, text: first!.text,
      ...this.implied(lowered) === sense ? {} : { sense },
      ...rest.length ? { variants: rest.map(v => ({ sense: v.sense as Sense, text: v.text })) } : {} };
  }
  // The sense an observation reaches by: its own, else its aspect's.
  static of(o: Pick<Observation, 'aspect' | 'sense'>): Sense | undefined { return o.sense ?? this.implied(o.aspect); }
  // What of an observation the company is told where it can or cannot see: its words, or the first variant of a sense
  // it has; none where it has none of them. Only sight is lost yet (in the dark: the engine's Senses reading, OR-3131,
  // takes sound to silence and the rest).
  static telling(o: Pick<Observation, 'aspect' | 'sense' | 'text' | 'variants'>, dark: boolean): string | undefined {
    if (!dark) { return o.text; }
    return this.unlit(this.of(o)) ? o.text : o.variants?.find(v => this.unlit(v.sense))?.text;
  }
  // Whether a sense reaches in the dark.
  private static unlit(sense: Sense | undefined): boolean { return !!sense && sense !== 'sight'; }
  // What is wrong with an observation's senses, if anything: a word that is no sense, or one sense said twice.
  static refused(o: Pick<Observation, 'id' | 'aspect' | 'sense' | 'variants'>): string | undefined {
    const said = [this.of(o), ...(o.variants ?? []).map(v => v.sense)];
    const unknown = said.find(s => s !== undefined && !this.senses.includes(s));
    if (unknown) { return `${o.id} is told by ${unknown}; a sense is one of ${this.senses.join(', ')}`; }
    const twice = said.find((s, i) => s !== undefined && said.indexOf(s) !== i);
    return twice ? `${o.id} is told by ${twice} twice; each of its words reaches by a sense of its own` : undefined;
  }
}
