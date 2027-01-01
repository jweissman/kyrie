import type { Measure, Parts } from './parts';

// What a hand changes of a spell after the rule has drawn it (DR-714): a line to a spell, by its key, which says only
// what it changes. The rule has all the rest.
export type Hand = Partial<Omit<Parts, 'measure'>> & { measure?: Partial<Measure> };
export const spellHands: Readonly<Record<string, Hand>> = {
  'searing-light': { of: 'light' },
  'mark-of-justice': { means: 'hindrance' },
  'speak-with-dead': { means: 'help' },
  'reincarnate': { of: 'growth' },
  'time-stop': { shape: 'aura', of: 'force' },
  'shades': { of: 'shadow' },
  'web': { of: 'growth', means: 'hindrance' },
  'telekinesis': { of: 'force' },
  'implosion': { of: 'force' },
  'dimensional-anchor': { means: 'hindrance' },
  'glyph-of-warding': { means: 'hindrance' },
  'gentle-repose': { means: 'help' },
  'cloak-of-chaos': { shape: 'aura' },
  'holy-aura': { shape: 'aura', of: 'light' },
  'shield-of-law': { shape: 'aura' },
  'unholy-aura': { shape: 'aura', of: 'shadow' },
};
