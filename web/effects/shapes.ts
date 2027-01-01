import type { Shape } from './effect-types';

// The shapes, a line of plain values each: any substance goes in any of them (DR-688).
export const shapes: Readonly<Record<string, Shape>> = {
  ball: { long: 0, from: 1, to: 1, flat: 1 },
  disc: { long: 0, from: 1, to: 1, flat: 0.62 },
  lance: { long: 7, from: 0.5, to: 0.16, flat: 1 },
  bank: { long: 1.3, from: 1, to: 1, flat: 0.8 },
  cone: { long: 5, from: 0.12, to: 2.2, flat: 1 },
  ring: { long: 0, from: 0.4, to: 0.4, flat: 0.62, hollow: 2.4 },
};
