// Width across the front, depth, part of the harbour, and the support to fit the piece to.
// A boat is laid across the same stretch of water whether it carries goods or comes back empty.
export const harbour = {
  fishstall: [3, 2, 'fish market', 'paving'],
  fishbasket: [1, 1, 'fish market', 'paving'],
  emptybarge: [6, 2, 'barges', 'water'],
  ladenbarge: [6, 2, 'barges', 'water'],
  mooringpost: [1, 1, 'quayside', 'paving'],
  waterbutt: [1, 1, 'quayside', 'paving'],
  capstan: [2, 2, 'quayside', 'paving'],
  bracketlamp: [1, 1, 'shopfronts', 'wall'],
  fishsign: [1, 1, 'shopfronts', 'wall'],
  anchorsign: [1, 1, 'shopfronts', 'wall'],
  innsign: [1, 1, 'shopfronts', 'wall'],
  washingline: [4, 1, 'drying lines', 'posts'],
  netrack: [4, 1, 'drying lines', 'posts'],
} as const;

export type HarbourPiece = keyof typeof harbour;
export class Harbour {
  static has(kind: string): kind is HarbourPiece { return Object.hasOwn(harbour, kind); }
}
