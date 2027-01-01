// Shared by several streets. The first two numbers are the pitch along the wall and the reach into the lane.
export const street = {
  oakdoor: [2, 1, 'oak door and step', 'knocker', 'transom', 'doorstep'],
  rainbarrel: [1, 1, 'rain barrel', 'downspout', 'gutter', 'water butt'],
  runnel: [1, 2, 'stone runnel', 'drain', 'channel', 'water'],
  cellarhatch: [2, 1, 'cellar doors', 'hatch', 'basement', 'grille'],
  shutterbox: [2, 1, 'shuttered window', 'nest', 'eaves', 'window box', 'catches'],
  vinewall: [2, 1, 'vine wall', 'garden', 'ivy', 'masonry'],
  wicket: [2, 1, 'wicket gate', 'fence', 'picket', 'garden'],
  milestone: [1, 1, 'worn milestone', 'marker', 'road'],

  noticeboard: [2, 1, 'notice board', 'proclamation', 'bill', 'seal'],
  hitchrail: [2, 1, 'hitching rail', 'horse', 'rope'],
  mountingblock: [1, 1, 'mounting block', 'horse', 'steps'],
  bootscraper: [1, 1, 'boot scraper', 'doorstep', 'iron'],
  flowerbox: [2, 1, 'flower box', 'planter', 'geranium'],
  streetshrine: [2, 1, 'wayside shrine', 'votive', 'niche'],
  wellhouse: [2, 2, 'covered well', 'bucket', 'windlass'],
} as const;
export type StreetPiece = keyof typeof street;
export class Street {
  static has(kind: string): kind is StreetPiece { return Object.hasOwn(street, kind); }
}
