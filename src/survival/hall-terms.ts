// The parts of what a thing of theirs does, in the order that they are told in (DR-739, DR-740): when it goes off; from
// whom; what goes; which way; what it does; to whom; and what stays there.
export const partNames = ['when', 'source', 'carrier', 'way', 'load', 'whom', 'leaves'] as const;
export type Part = typeof partNames[number];

// Every word that the hall has for any of them, as it is said under its picture. One that is not here cannot be told,
// and so nothing may have one that is not (test/hall-sentence.test.ts).
export const terms = {
  when: { often: 'Often', timer: 'By a timer', always: 'All the while', struck: 'When struck', signed: 'When you say',
    again: 'And again', later: 'After a while' },
  source: { double: 'Your double', likeness: 'A likeness' },
  carrier: { dart: 'A dart', ray: 'A ray', cone: 'A cone', ball: 'A ball', web: 'A web', pane: 'A pane',
    globe: 'A globe', pool: 'A pool', note: 'A note', stroke: 'A stroke', hail: 'Hail', ring: 'A ring' },
  way: { after: 'After them', straight: 'Straight', rolls: 'Rolls on', circles: 'About you', thrown: 'Thrown',
    through: 'Through them', stone: 'Off stone', parts: 'Parts in two', leaps: 'Leaps on', back: 'Back to you',
    behind: 'Behind too', above: 'From above' },
  load: { fire: 'Fire', cold: 'Cold', force: 'Force', acid: 'Acid', lightning: 'Lightning', sonic: 'A ringing',
    blunt: 'A blow', push: 'Throws them', pull: 'Draws them in', hold: 'Holds', slip: 'They slide', oiled: 'Oil',
    strung: 'Threads', rimed: 'Rime', stops: 'Stops blows', given: 'Gives it back', lets: 'Lets all go',
    hex: 'Stops spells', shafts: 'Stops shafts', lures: 'Draws them off', bears: 'Takes a blow' },
  whom: { nearest: 'The nearest', strongest: 'The strongest', thickest: 'The thickest', ahead: 'All ahead',
    line: 'A whole line', about: 'All about you', striker: 'Who struck', met: 'Who it meets', follows: 'Who follows',
    each: 'One on each' },
  leaves: { grease: 'Grease', webs: 'A web', hailing: 'Hail, a while', longer: 'For longer' },
} as const;
type Terms = typeof terms;
export type Term<P extends Part = Part> = P extends Part ? keyof Terms[P] : never;
export class HallTerms {
  static says(part: Part, is: string): string {
    const said = (terms[part] as Readonly<Record<string, string>>)[is];
    if (!said) { throw new Error(`There is no word for ${is}, of ${part}`); }
    return said;
  }
}
