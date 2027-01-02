import type { Cast } from '../rules/charms';
import type { Sunk, Thrust } from './hall-thrown';
import type { Body, Ground, Happening, Place, SpellId, VesselId } from './hall-types';

// When a spell comes to somebody: a word of its own for this casting, with how much of its force, from where, and
// how many squares it throws them back, besides what the blow itself does.
export interface Falls { when: string; force?: number; from?: Place; back?: number }
// Whom a foe goes for and strikes at: whoever plays, or an image of theirs that it takes for them (HallBeliefs), by its
// name; and how far that goes in a second, if it has a way of its own.
export interface Target { at: Place; round: number; image?: string; goes?: Place }
// What a spell that stands in a slot asks of the fight (HallSlots): its ground; whoever plays, which way they go, or
// face while they stand, as a length of one; the foes there are now; to be told; and to have the rules settle the spell
// on one of them. back: the way behind them as they go, and toward the nearest foe while they stand. ignites: by
// what the rules say of whoever is in a web as it burns; fire: that there is fire at a place, so far about it. casters:
// from where a spell goes off, which is whoever plays, and any double of theirs. self: of a spell on whoever plays.
// sees: how far whoever plays sees, across and down. level: of whoever plays. gives: to have a foe's own blow fall on
// one of them, whoever struck it among them. alight: whether one burns. throws: one is thrown that way, so many
// squares, whether it is harmed or not; slips: one goes down, and slides so far. cold: how deep the cold is in one,
// three being frozen; chills: it is so much deeper; cracks: one that is frozen is broken. heaves:
// one is thrown by hand, or by a rope; flies: whether one is thrown already, or lies for it.
export interface Around { ground: Ground; player: Body; way(): Place; back(): Place; foes(): readonly Body[];
  say(what: Happening): void; falls(ability: string, on: Body, how: Falls): void;
  ignites(on: Body, when: string, of?: SpellId | VesselId): void;
  fire(at: Place, far: number): void; casters(): readonly Place[];
  self(ability: string, when: string): void; sees(): Place; level(): number;
  gives(by: Body, on: Body, how: Falls): void; alight(foe: Body): boolean;
  throws(on: Body, way: Place, squares: number): void; slips(on: Body, way: Place, squares: number): void;
  lights(on: Body, when: string): void; heaves(on: Body, way: Place, how: Thrust): void; flies(one: Body): boolean;
  cold(on: Body): number; chills(on: Body, by: number): void; cracks(on: Body, how: Falls): void;
  // A missile of whoever plays, from a place to somebody, with what is on it.
  looses(at: Place, to: Body, cast: Cast, from?: string): void }
// A spell that stands in a slot, and does what it does by itself. pace: how long it rests, as a part of what it would:
// one in the first slot goes off far oftener. answering: it goes off only at whoever strikes whoever plays
// (HallRested). burns: fire has come to a place, so far about it.
// binds: whether it has somebody bound, who does nothing. ends: it stands there no more. blown: somebody strikes at
// whoever plays.
export interface Stands { readonly ability: string; pace?: number; answering?: boolean; on(tick: number): void;
  burns?(at: Place, far: number): void; ends?(): void; binds?(one: Body): boolean;
  blown?(by: Body, tick: number): void }
// A spell that goes from one place to another in a tick, and where whoever cast it stands; who: whoever that is, if it
// can go back to them.
export interface Passing { ability: string; by: Place; from: Place; to: Place; who?: Body }
// What arms ask of it besides (HallArms): a blow with what is in the hand, which the rules settle, as another act of
// theirs than a plain one (act), or with so much of its force.
export interface Armed extends Around {
  strikes(on: Body, how: { when: string; way: Place; back: number; act?: string; force?: number }): void }
// What a foe with a mind of its own asks of the fight; and such a mind, which says by the body where each would go
// (Body.to), and does the rest by itself. whom: whom a foe goes for; those: all whom it could, whoever plays
// the first of them. strikes: a blow that has met somebody, for the rules to settle,
// and whether it did harm. casts: the same of a spell of theirs, by its name in the rules; stops: where such a spell
// dies on its way, if anything stops it; hangs: where a stone or an arrow of somebody's does. sees: how far whoever
// plays sees, across and down. soon: where they will be in so many seconds if they go on as they do, for whoever looks
// ahead; which nobody does in the kind first minute (HallGoing). An image goes as they do. scatters: the lesser who are
// so near to one are thrown off from it. rams: of one that runs into things: a foe is thrown that way, so many squares;
// one is struck by what it has come against, with so much of its way left; and one has gone over an edge.
export interface Rams { throws(on: Body, way: Place, squares: number): void;
  knocks(on: Body, by: string, how: { way: Place; rest: number }): void; sinks(body: Body, how: Sunk): void }
export interface Nerves { ground: Ground; player: Body; say(what: Happening): void;
  whom(foe: Body): Target; those(): readonly Target[]; strikes(by: Body, on: Target): boolean;
  casts(by: Body, ability: string): boolean;
  stops(spell: Passing): Place | undefined; hangs(by: Body, from: Place, to: Place): Place | undefined; sees(): Place;
  soon(seconds: number, whom: Target): Place; scatters(by: Body, far: number): void; readonly rams: Rams }
export interface Mind { on(all: readonly Body[], tick: number): void }
