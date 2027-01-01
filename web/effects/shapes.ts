import type { Shape } from './effect-types';

// The shapes, a line of plain values each: any substance goes in any of them (DR-688).
export const shapes: Readonly<Record<string, Shape>> = {
  ball: { long: 0, from: 1, to: 1, flat: 1 },
  disc: { long: 0, from: 1, to: 1, flat: 0.62 },
  // What flies, told by the way from its head to its tail; and what breaks outward where it lands.
  dart: { long: 6, from: 1, to: 0.08, flat: 1 },
  burst: { long: 0, from: 0.34, to: 0.34, flat: 0.72, hollow: 1 },
  // Of a spell, as long as it reaches (Effect.long): a line of one width, and a ring upon the floor; and light alone.
  beam: { long: 1, from: 1, to: 1, flat: 1 },
  hoop: { long: 0, from: 1, to: 1, flat: 1, hollow: 1 },
  none: { long: 0, from: 0, to: 0, flat: 1 },
  lance: { long: 7, from: 0.5, to: 0.16, flat: 1 },
  bank: { long: 1.3, from: 1, to: 1, flat: 0.8 },
  cone: { long: 5, from: 0.12, to: 2.2, flat: 1 },
  ring: { long: 0, from: 0.4, to: 0.4, flat: 0.62, hollow: 2.4 },
};
