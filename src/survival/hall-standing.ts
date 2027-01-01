import type { ArenaAbility } from 'kyr-lang';
import type { Thrust } from './hall-thrown';
import type { ArmId, Body, Ground, Happening, Place, SpellId } from './hall-types';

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
// squares, whether it is harmed or not. cold: how deep the cold is in one, three being frozen; chills: it is so much
// deeper; cracks: one that is frozen is broken.
export interface Around { ground: Ground; player: Body; way(): Place; back(): Place; foes(): readonly Body[];
  say(what: Happening): void; falls(ability: string, on: Body, how: Falls): void;
  ignites(on: Body, when: string, of?: SpellId): void;
  fire(at: Place, far: number): void; casters(): readonly Place[];
  self(ability: string, when: string): void; sees(): Place; level(): number;
  gives(by: Body, on: Body, how: Falls): void; alight(foe: Body): boolean;
  throws(on: Body, way: Place, squares: number): void;
  cold(on: Body): number; chills(on: Body, by: number): void; cracks(on: Body, how: Falls): void }
// A spell that stands in a slot, and does what it does by itself. pace: how long it rests, as a part of what it would:
// one in the first slot goes off far oftener. burns: fire has come to a place, so far about it.
// ends: it stands there no more. again: it goes off now, however lately it did.
export interface Stands { readonly ability: string; pace?: number; on(tick: number): void;
  burns?(at: Place, far: number): void; ends?(): void; again?(tick: number): void }
// A spell that goes from one place to another in a tick, and where whoever cast it stands.
export interface Passing { ability: string; by: Place; from: Place; to: Place }
// What arms ask of it besides (HallArms): a blow with what is in the hand, which the rules settle, as another act of
// theirs than a plain one (act), or with so much of its force; to have somebody thrown; and whether one is thrown
// already, or lies for it. lays: something of the rules is on one, for so many of their rounds; lights: one saves, or
// burns. strays, sides: for so many seconds one runs anywhere, or is turned upon the rest; wakes: whoever fell rises
// for so long, and goes for them, if there are not so many already (HallStrays). Whoever is on their side is not of
// foes.
export interface Armed extends Around {
  strikes(on: Body, how: { when: string; way: Place; back: number; act?: string | ArenaAbility; force?: number;
    with?: string }): void;
  heaves(on: Body, way: Place, how: Thrust): void; flies(one: Body): boolean;
  lays(on: Body, status: string, rounds: number): void; lights(on: Body, when: string): void;
  strays(on: Body, seconds: number): void; sides(on: Body, seconds: number): void;
  wakes(fallen: Body, how: { seconds: number; most: number }): boolean }
// Those who fight with what is in their hand, and not with spells, as the fight has them: what they have learned
// (holds); whom they have hold of; how much of a blow tells on them, and whether one comes to nothing (turns); their
// signature let go, toward a place; and one of the foes down.
export interface Arms { holds(arms: readonly ArmId[]): void; readonly held: Body | undefined;
  readonly harm: number; turns(by: Body): boolean; signed(toward: Place, tick: number): void;
  fallen(body: Body, tick: number): void; on(tick: number): void }
// What a foe with a mind of its own asks of the fight; and such a mind, which says by the body where each would go
// (Body.to), and does the rest by itself. whom: whom a foe goes for; those: all whom it could, whoever plays
// the first of them. strikes: a blow that has met somebody, for the rules to settle,
// and whether it did harm. casts: the same of a spell of theirs, by its name in the rules; stops: where such a spell
// dies on its way, if anything stops it; hangs: where a stone or an arrow of somebody's does. sees: how far whoever
// plays sees, across and down. soon: where they will be in so many seconds if they go on as they do, for whoever looks
// ahead; which nobody does in the kind first minute (HallGoing). An image goes as they do.
export interface Nerves { ground: Ground; player: Body; say(what: Happening): void;
  whom(foe: Body): Target; those(): readonly Target[]; strikes(by: Body, on: Target): boolean;
  casts(by: Body, ability: string): boolean;
  stops(spell: Passing): Place | undefined; hangs(by: Body, from: Place, to: Place): Place | undefined; sees(): Place;
  soon(seconds: number, whom: Target): Place }
export interface Mind { on(all: readonly Body[], tick: number): void }
