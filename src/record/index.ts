// The record of a command, as whoever tells it reads it (OR-10487): the entry kept, what it says came of the act, by
// whom each is told already, the places it named, and which entries were one decision of the player's. Beneath the
// campaign, which writes it: nothing here knows a campaign (test/small/player-contract holds that no file of this
// folder reaches one). What an entry changed in the world is asked of the campaign it is of (CampaignView.changed): its
// durable text, and the values held beside it, are not let out here. What the player's files may import of it is this
// file alone, each name listed in scripts/player-contract.ts.
export { ConsequencesRead } from './consequences-read';
export { CreatureDelta } from './creature-delta';
export { InertAct } from './inert-act';
export { JourneyLeg } from './journey-leg';
export { Services } from './services';
export { SpellActs } from './spell-act';
export { ToldPlaces } from './told-places';
export { ToldWitness } from './told-witness';
export type { ActConsequence, Bodily, Condition, Health, Held, Thing } from './act-consequence';
export type { CampaignEvent } from './command-event';
export type { SpellAct } from './spell-act';
