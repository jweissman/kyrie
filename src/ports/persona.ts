import type { DeemValue } from 'deem';

// A person's persona (eco's, the owner, 3 December; memory reference-eco-person): twenty-six graded words in four
// quarters (physical, social, mental, spiritual), each drawn from 1 to 6 (the ends one in fifty), said by its own scale
// of six words (data/generation/tables/persona.json: eco's four at 1, 2, 5 and 6, and two between them; four words for
// six values had given ninety-eight people in a hundred one of the same two: OR-11310, DR-415). Drawn
// by the generation setting's `person` template, the one way a person is made (the owner, 4 December), keyed by the
// person's own stable identity (see Content.created), and kept on their record as twenty-six digits in the template's
// order: what the world says of them (CreatureFacts' persona measure) and what their page shows (CharacterSheets) read
// it. The SRD six are not derived from it yet (OR-7420).
export type Quarter = 'physical' | 'social' | 'mental' | 'spiritual';
// telling: what somebody does who is at a value of a word, by both ("cunning+5"); seen and told: the sentences they are
// told in (PersonaStory).
export interface PersonaScale { words: Record<string, string[]>; well: Record<string, boolean[]>;
  tiers: Record<string, number>; quarters: Record<Quarter, string[]>; telling: Record<string, string[]>;
  seen: Record<string, string[]>; told: Record<string, string[]> }
export class Persona {
  // The word that grades each ability score's own faculty: one thing of a person, said once, from the score the rules
  // read (QualityWords; OR-7999) and held by the world from it too (PersonaFacts; OR-13532).
  static readonly faculty = { strength: 'brawn', dexterity: 'agility', constitution: 'verve', intelligence: 'acuity',
    wisdom: 'gravity', charisma: 'presence' } as const;
  static readonly quarters: readonly Quarter[] = ['physical', 'social', 'mental', 'spiritual'];
  private static scale?: PersonaScale;
  // The scale, given by the runtime that holds the generation setting (Content), read from its tables and template.
  static give(tables: Record<string, unknown>, template: Record<string, unknown>): void {
    // A quarter's words as its template names them, in order: "={verve: gatherEntries(…), brawn: …}".
    const quarters = Object.fromEntries(this.quarters.map(q => [q,
      [...String(template[q]).matchAll(/(?:\{|, )(\w+): /g)].map(m => m[1]!)])) as Record<Quarter, string[]>;
    this.scale = { words: this.groups(tables, 'personaWords') as Record<string, string[]>,
      well: this.groups(tables, 'personaFeeling') as Record<string, boolean[]>,
      tiers: this.groups(tables, 'personaTier') as Record<string, number>, quarters,
      telling: this.groups(tables, 'personaTelling') as Record<string, string[]>,
      seen: this.groups(tables, 'personaSeen') as Record<string, string[]>,
      told: this.groups(tables, 'personaTold') as Record<string, string[]> };
  }
  private static groups(tables: Record<string, unknown>, name: string): Record<string, unknown> {
    return (tables[name] as { groups: Record<string, unknown> }).groups;
  }
  static get of(): PersonaScale {
    if (!this.scale) { throw new Error('The persona scale has not been given (see Content)'); }
    return this.scale;
  }
  // Every word in its order: the quarters' in turn.
  static get order(): string[] { return this.quarters.flatMap(q => this.of.quarters[q]); }
  // The values a `person` drawn says (its persona's values), packed as the record keeps them; any word an author gave
  // (given) in place of its draw, the draws themselves unchanged.
  static pack(drawn: Record<string, DeemValue>, given: Record<string, number> = {}): string {
    const unknown = Object.keys(given).filter(a => !this.order.includes(a));
    if (unknown.length) { throw new Error(`No persona word ${unknown.join(', ')} (the words: ${this.order.join(', ')})`); }
    const values = { ...(drawn.persona as Record<string, DeemValue> | undefined)?.values as Record<string, DeemValue>,
      ...given };
    return this.order.map(a => {
      const v = values?.[a];
      if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 1 || v > 6) {
        throw new Error(`A persona drawn without its ${a}: ${JSON.stringify(values)}`);
      }
      return String(v);
    }).join('');
  }
  // What a person's record keeps of one drawn: their words, and the role drawn with them (Roles) or given.
  static record(drawn: Record<string, DeemValue>, given: { persona?: Record<string, number>; role?: string }) {
    return { persona: this.pack(drawn, given.persona),
      role: given.role ?? String((drawn.persona as Record<string, DeemValue>).role) };
  }
  // Twenty-six digits of 1 to 6 (read without the scale: a record is checked wherever it is read).
  static valid(packed: unknown): boolean { return typeof packed === 'string' && /^[1-6]{26}$/.test(packed); }
  // A kept persona, read back: each word's value.
  static unpack(packed: string): Record<string, number> {
    return Object.fromEntries(this.order.map((a, i) => [a, Number(packed[i])]));
  }
  // The word a value says on its word's own scale.
  static word(attribute: string, value: number): string { return this.of.words[attribute]![this.grade(value) - 1]!; }
  // Whether that word is well said of somebody, or ill (personaFeeling).
  static well(attribute: string, value: number): boolean { return this.of.well[attribute]![this.grade(value) - 1]!; }
  // Where a value stands of eco's four grades, from nought, which a perk is asked by (TraitPerks): the upper half its
  // third and its fourth.
  static step(value: number): number { return this.of.tiers[String(this.grade(value))]!; }
  static grade(value: number): number { return Math.min(6, Math.max(1, Math.round(value))); }
}
