import type { Body, Ground, Happening, Place } from './hall-types';

// When a spell comes to somebody: a word of its own for this casting, with how much of its force, from where, and
// how many squares it throws them back, besides what the blow itself does.
export interface Falls { when: string; force?: number; from?: Place; back?: number }
// What a spell that stands in a slot asks of the fight (HallSlots): its ground; whoever plays, which way they go, or
// face while they stand, as a length of one; the foes there are now; to be told; and to have the rules settle the spell
// on one of them. back: the way behind them as they go, and toward the nearest foe while they stand. ignites: by
// what the rules say of whoever is in a web as it burns; fire: that there is fire at a place, so far about it. casters:
// from where a spell goes off, which is whoever plays, and any double of theirs. self: of a spell on whoever plays.
// sees: how far whoever plays sees, across and down. level: of whoever plays. gives: to have a foe's own blow fall on
// one of them, whoever struck it among them. alight: whether one burns.
export interface Around { ground: Ground; player: Body; way(): Place; back(): Place; foes(): readonly Body[];
  say(what: Happening): void; falls(ability: string, on: Body, how: Falls): void; ignites(on: Body, when: string): void;
  fire(at: Place, far: number): void; casters(): readonly Place[];
  self(ability: string, when: string): void; sees(): Place; level(): number;
  gives(by: Body, on: Body, how: Falls): void; alight(foe: Body): boolean }
// A spell that stands in a slot, and does what it does by itself. pace: how long it rests, as a part of what it would:
// one in the first slot goes off far oftener. burns: fire has come to a place, so far about it.
// ends: it stands there no more. again: it goes off now, however lately it did.
export interface Stands { readonly ability: string; pace?: number; on(tick: number): void;
  burns?(at: Place, far: number): void; ends?(): void; again?(tick: number): void }
// What a foe with a mind of its own asks of the fight; and such a mind, which says by the body where each would go
// (Body.to), and does the rest by itself. strikes: a blow that has met somebody, for the rules to settle,
// and whether it did harm. sees: how far whoever plays sees, across and down. soon: where they will be in so many
// seconds if they go on as they do, for whoever looks ahead; which nobody does in the kind first minute (HallGoing).
export interface Nerves { ground: Ground; player: Body; say(what: Happening): void;
  strikes(by: Body, on: Body): boolean; sees(): Place; soon(seconds: number): Place }
export interface Mind { on(all: readonly Body[], tick: number): void }
