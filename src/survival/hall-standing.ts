import type { Body, Ground, Happening, Place } from './hall-types';

// What a spell that stands in a slot asks of the fight (HallSlots): its ground; whoever plays, which way they go, or
// face while they stand, as a length of one; the foes there are now; to be told; and to have the rules settle the spell
// on one of them, whom it throws back so many squares besides. back: the way behind them as they go, and toward the
// nearest foe while they stand. fire: by what the rules say of whoever is in a web as it burns; self: of a spell on
// whoever plays. sees: how far whoever plays sees, across and down.
export interface Around { ground: Ground; player: Body; way(): Place; back(): Place; foes(): readonly Body[];
  say(what: Happening): void; falls(ability: string, on: Body, when: string, back?: number): void;
  fire(on: Body, when: string): void;
  self(ability: string, when: string): void; sees(): Place }
// A spell that stands in a slot, and does what it does by itself. burns: fire has come to a place, so far about it.
// ends: it stands there no more.
export interface Stands { readonly ability: string; on(tick: number): void; burns?(at: Place, far: number): void;
  ends?(): void }
// What a foe with a mind of its own asks of the fight; and such a mind, which says by the body where each would go
// (Body.to), and does the rest by itself. strikes: a blow that has met somebody, for the rules to settle,
// and whether it did harm. sees: how far
// whoever plays sees, across and down.
export interface Nerves { ground: Ground; player: Body; say(what: Happening): void;
  strikes(by: Body, on: Body): boolean; sees(): Place }
export interface Mind { on(all: readonly Body[], tick: number): void }
