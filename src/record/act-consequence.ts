import type { Witness } from './told-witness';

// What an act did to the company, typed, from its committed change set and its events (OR-8131, OR-5203; the owner, 9
// December: "we can't tell the consequences or outcome of an action very clearly"; the critical path review of 9
// December: one spine, committed event, typed consequences, relevance, narration, every client). The one vocabulary of
// what came of an act, defined here once:
// - acquired, spent: a thing come into the company or gone out of it (ownedItem of a member; one passed between two of
//   them is neither), or what it holds of a kind (quantity: coin and goods) risen or fallen, by so much;
// - put-by: a thing taken off for another put on in its place, and back in the pack (PutBy);
// - joined, parted: someone come into the company or gone (travelsWith, the act's own write, of whoever joined it;
//   memberOf, of a member's body, where nothing of theirs travelling says it already); parted too, whoever follows it
//   (following) and is not where it is now, with where they are (place, as it is called: OR-10870);
// - gone-off: someone else who stood where the company stays, or a thing, gone somewhere else (place, where the company
//   knows it; holding, what was seen lying in it: GoneOff, OR-11382);
// - agreed: someone who said they would come, for a hire the purse cannot meet yet (hire; have) or to a company with
//   no room for them yet (full: Agreed);
// - led-out: whoever follows it, come up with it out of the deep into the open air (lame: on a bad leg; LedOut);
// - condition: a condition come on one of the company, or gone: weariness and hunger, the company's, from the world;
//   the rest, a creature's (a torch's light, a fever), read as experience is (BodyConsequences);
// - changed: the thing the company itself operated, from its old condition to its new one;
// - opened: a way the company could not pass before and can now;
// - learned: something the company knows now (knows), or a spell or art one of them has (learned), by its typed
//   identity: told by the engine unless its lesson's line (a learn event, "Wenna learns Meteor Swarm.") or the act's
//   own words naming it say it already;
// - moved: the company come somewhere (at);
// - fight-ended: a fight over, and how (its end event);
// - aim: an aim the act ended, and how: met, by the place, the milestone, the module, what was found out or whom it
//   met, or the fact its author says it is for; or led on, by the aim held now for the same end (OR-12076); or lapsed,
//   by the fact it stood on that went (AimsConcluded, OR-11280, OR-11508, OR-11552). One the player sets aside is no
//   act's, and is not here (Pursuit);
// - experience, mana: one of the company's risen or fallen (amount, signed), and a level earned by it, not yet taken
//   (level-ready), or one taken (level): read from what the command changed of its creatures (BodyConsequences,
//   OR-10210), by its creature;
// - health: one of the company's hit points risen or fallen (amount, signed; left of most), read the same way
//   (OR-10271);
// - regard: how someone the company could see think it thinks of it now: their standing with it risen or fallen
//   (amount, signed), or their gratitude come or gone (RegardConsequences, OR-9681).
// Each carries how it is told (handled, see ConsequencePolicy): told by the engine's sentence after the act's own
// (ToldConsequences), or covered by a line that tells it already, which it names (witness, ToldWitness: the fight's
// record, the arrival, the act's own words naming the thing or the one who joins, a rule's that wrote it, what is seen
// of a way opened). The witness is checked as the command's result closes (CommandResult.close), and one the result
// does not hold leaves the engine to tell it: a cover is never a silence. The census holds that nothing told goes
// untold (scripts/continuity-census.ts). name: as the world calls it now (or, of what has gone, as it did); owner: the
// member's, the same; left: what the company holds of a count after it.
export type Handling = { handled: 'told' } | { handled: 'covered'; witness: Witness };
export type ActConsequence = (
  | { kind: 'acquired' | 'spent'; item: string; name: string; by: string; owner: string }
  | { kind: 'acquired' | 'spent'; of: string; name: string; quantity: number; left: number }
  | { kind: 'put-by'; thing: string; name: string; by: string }
  | { kind: 'joined' | 'parted'; who: string; name: string; place?: string }
  | { kind: 'agreed'; who: string; name: string; hire: number; have: number; full?: true }
  | { kind: 'led-out'; who: string; name: string; lame?: true }
  | { kind: 'gone-off'; who: string; name: string; thing?: true; place?: string; holding?: string[] }
  | { kind: 'opened'; way: string; name: string; through?: string[] }
  | { kind: 'changed'; thing: string; from: string; to: string }
  | { kind: 'condition'; who: string; name?: string; condition: string; gained: boolean }
  | { kind: 'learned'; who: string; what: string; name?: string; owner?: string }
  | { kind: 'moved'; to: string }
  | { kind: 'fight-ended'; outcome: string }
  | { kind: 'aim'; aim: string; ended: 'met' | 'lapsed' | 'put-off' | 'led-on'; by: string }
  | { kind: 'experience' | 'mana'; who: string; name: string; amount: number; left: number }
  | { kind: 'health'; who: string; name: string; amount: number; left: number; most: number }
  | { kind: 'level-ready' | 'level'; who: string; name: string; level: number; hp?: { gained: number; most: number } }
  | { kind: 'regard'; who: string; name: string; amount: number; grateful?: boolean }) & Handling;
export type ActConsequenceKind = ActConsequence['kind'];
export type Thing = Extract<ActConsequence, { item: string }>;
export type Person = Extract<ActConsequence, { kind: 'joined' | 'parted' }>;
export type Held = Extract<ActConsequence, { of: string }>;
export type Bodily = Extract<ActConsequence, { kind: 'experience' | 'mana' }>;
export type Health = Extract<ActConsequence, { kind: 'health' }>;
export type Regard = Extract<ActConsequence, { kind: 'regard' }>;
export type Condition = Extract<ActConsequence, { kind: 'condition' }>;
