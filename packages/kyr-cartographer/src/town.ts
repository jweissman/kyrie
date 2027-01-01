// Local front is south. Turn the whole arrangement, including each footprint, to face another street.
export const town = {
  breadstall: [3, 2, 'market', 'bread stall'], potstall: [3, 2, 'market', 'pottery stall'],
  flowerstall: [3, 2, 'market', 'flower stall'], bookstall: [3, 2, 'market', 'book stall'],
  cheesestall: [3, 2, 'market', 'cheese stall'],
  rosebower: [3, 2, 'gardens', 'rose bower'], topiary: [1, 1, 'gardens', 'clipped bay'],
  birdbath: [1, 1, 'gardens', 'birdbath'],
  slates: [2, 1, 'schools', 'geometry slate'], carrel: [2, 1, 'schools', 'reading carrel'],
  quadrant: [2, 2, 'schools', 'surveying quadrant'],
  handpump: [1, 1, 'poor', 'hand pump'], washboard: [2, 1, 'poor', 'washing tub and board'],
  cobbler: [2, 1, 'poor', 'cobbler’s bench'],
  smithforge: [3, 2, 'forges', 'smith’s forge'],
  bellframe: [2, 1, 'forges', 'bell frame'], wheelbench: [2, 2, 'forges', 'wheelwright’s bench'],
  toolrail: [2, 1, 'forges', 'smith’s tool rail'],
} as const;
export type TownPiece = keyof typeof town;
export type Quarter = typeof town[TownPiece][2];
export class Town {
  static has(kind: string): kind is TownPiece { return Object.hasOwn(town, kind); }
}
