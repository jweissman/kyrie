import type { Attribute } from '../creature';

// The six qualities said as graded words, the owner's chancery ratings (29 November: "We should usually present the
// basic stats in terms of chancery's ratings … at least see how it feels"; OR-2537): each a scale of four from least to
// most, read from the score the rules play by, so the word rises when the score does. A score of 10 to 13 (a check's
// modifier of 0 or 1) is the scale's second word; under it the first, 14 to 17 the third, 18 and over the fourth.
export class QualityWords {
  static readonly scales: Record<Attribute, readonly [string, string, string, string]> = {
    strength: ['weak', 'robust', 'mighty', 'indomitable'],
    dexterity: ['clumsy', 'nimble', 'spry', 'balletic'],
    constitution: ['languorous', 'vigorous', 'impetuous', 'ferocious'],
    intelligence: ['dense', 'intuitive', 'incisive', 'brilliant'],
    wisdom: ['superficial', 'substantial', 'profound', 'inscrutable'],
    charisma: ['bland', 'charismatic', 'captivating', 'magnetic'] };
  // The persona's word (eco's: see Persona) that grades each quality's own faculty, on the same scale of four words:
  // the sheet says it once, by the quality's word from the score the rules read, and the persona's quarters leave it
  // out (one word per faculty: OR-7999, "INTELLIGENCE dense" beside "Mental incisive").
  static readonly faculty: Record<Attribute, string> = { strength: 'brawn', dexterity: 'agility',
    constitution: 'verve', intelligence: 'acuity', wisdom: 'gravity', charisma: 'presence' };
  static of(id: Attribute, score: number): string {
    const modifier = Math.floor((score - 10) / 2);
    return this.scales[id][modifier < 0 ? 0 : modifier < 2 ? 1 : modifier < 4 ? 2 : 3];
  }
}
