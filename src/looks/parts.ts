// The words by which every effect is said (DR-714): a shape, a substance, a meaning and a measure. What each looks
// like is the page's (web/effects/grammar); which of them a spell has is read from the spell (SpellParts).

export const shapeNames = ['bolt', 'ray', 'line', 'cone', 'burst', 'spread', 'wall', 'aura', 'touch', 'calling'] as const;
export type ShapeName = typeof shapeNames[number];

export const substanceNames = ['fire', 'cold', 'lightning', 'acid', 'force', 'light', 'shadow', 'mind', 'death',
  'earth', 'air', 'water', 'growth'] as const;
export type SubstanceName = typeof substanceNames[number];

export const momentNames = ['gathered', 'gone', 'struck', 'left', 'over'] as const;
export type MomentName = typeof momentNames[number];

// What it does to whoever it finds; and a blow that has not fallen yet, which a foe is about to give.
export const meaningNames = ['harm', 'help', 'hindrance', 'intent'] as const;
export type MeaningName = typeof meaningNames[number];

// Lengths are in squares of the floor, and times in seconds. far: how far off it may be sent, which is none for whoever
// casts it alone; wide: how far out it goes, or how long a wall is; each: how many it finds, one after another; lasts:
// how long it stays; strength: from 0 to 1, of what the mightiest spell has.
export interface Measure { far: number; wide: number; each: number; lasts: number; strength: number }

export interface Parts { shape: ShapeName; of: SubstanceName; means: MeaningName; measure: Measure }
