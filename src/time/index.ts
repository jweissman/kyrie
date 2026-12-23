// The time a game keeps, as whoever tells it reads it (OR-10487): the clock and its hours, the days as its setting
// reckons them, and how long an act takes in a world. Beneath the campaign, which spends it as everyone else reads it:
// nothing here knows a campaign, its state or its record (test/small/player-contract holds that no file of this folder
// imports one). What the player's files may import of it is this file alone, each name listed in
// scripts/player-contract.ts.
export { ActionTime } from './action-time';
export { Calendar } from './calendar';
export { FictionalTime } from './fictional-time';
export type { CalendarStart } from './calendar';
export type { Night } from './fictional-time';
