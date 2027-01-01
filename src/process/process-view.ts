import type { Call, Operator, SemanticKind } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import type { ChainLink, ProcessChain } from './process-chain';

// What a process is read of: the campaign's world, its module and installations, who plays, and its record.
export type ProcessSource = Pick<CampaignView, 'world' | 'module' | 'installations' | 'playerActor' | 'history'>;
// What it is by the declaration that made it (a Promise, a Situation); an aim declared as itself, an undertaking.
export type ProcessKind = SemanticKind | 'undertaking';
// Those named, apart: whoever and whatever it is about, and the places, each in its author's order.
export interface ProcessNames { readonly participants: readonly string[]; readonly places: readonly string[] }
// What it is pursued toward, resolved once for everything that shows it (the quest-intent and travel-contract review,
// 9 November: the journal, the map, the ways lit, the likenesses and the topics had each worked out the aim's meaning
// anew, from its words and its condition, and did not agree):
//   subject  whom or what it concerns, drawn as the aim's where it is seen (the innkeeper to ask; Garret);
//   actionAt where what it asks is done (the cellar, not the corn-store over it);
//   routeTo  where a way or a journey toward it leads; actionAt unless said otherwise.
// Its author says it (Objective … toward keeper "…"); one that does not is read from what its words name less what
// they name only as an address, said to be a reading (legacy), and ambiguous where it names places neither of which
// holds the other. A target is never itself knowledge: where any of it is shown is the player's to decide by what the
// company knows.
export interface ProcessTarget {
  subject?: string; actionAt?: string; routeTo?: string;
  source: 'authored' | 'legacy'; ambiguous?: true;
}
// The first day a rule ends it by, and the most coin any that does so asks for.
export interface ProcessDue { readonly watch: number; readonly coin?: number }
// A place where a fact it waits on is to be seen only once a thing is as it is not, and what the changes that would
// make it so want, which the company has not got.
export interface ProcessBar { readonly at: string; readonly thing: string; readonly needs: readonly string[] }
// An act that would further it, by its schema's id: the one place it is done at, where it names one, and whoever it
// wants there; and what bars it now wherever it is done, by the name of what is so and must not be, of the one who acts
// or of the hour (weary, dark). brought: what bars each act that brings whoever does it to that place (the sergeant,
// who walks a mourner up to the leads), where any does.
export interface ProcessStep {
  readonly act: string; readonly at?: string; readonly wants: readonly string[]; readonly bars: readonly string[];
  readonly brought?: readonly (readonly string[])[];
}
// An act that lasts until something it waits on is so, by its schema's id, and the place it is done at.
export interface ProcessWait { readonly act: string; readonly at: string }
// A milestone it is made of, by its id, and whether it is achieved.
export interface ProcessPart { readonly id: string; readonly done: boolean }
// What is counted toward the number an aim ends at, and that number.
export interface ProcessTally { readonly done: number; readonly of: number }
// What it waits on someone keeping: the kinds of thing they want; each place one grows, with the places round it; and
// each on a shelf for sale, with who sells it, while the company has none of any of them.
export interface ProcessSupply {
  readonly kinds: ReadonlySet<string>; readonly grown: readonly string[];
  readonly sold: readonly { readonly thing: string; readonly by?: string }[];
}
// What it waits on, as the world stands.
export interface ProcessWaits {
  // The facts, its own and those a rule or an act away that would bring one about; never where anyone is, nor what is
  // in the purse, which every way and every torch changes.
  readonly calls: readonly Call[];
  // Those of them that are not come about yet.
  readonly left: readonly Call[];
  // Of those, what is to be known and the company does not know yet.
  readonly facts: readonly string[];
  // Where something it waits on lies hidden, to be searched for; where one of its facts is to be seen, heard or read;
  // and where the company is to have been and has not.
  readonly searched: readonly string[]; readonly learned: readonly string[]; readonly reached: readonly string[];
  // What bars one of its facts from being seen; and who would teach one that is so barred everywhere it is seen.
  readonly barred: readonly ProcessBar[]; readonly teachers: readonly string[];
  readonly supply: ProcessSupply;
  // What the acts that would end it want first, act by act back as far as that goes; none where one of them wants
  // nothing first.
  readonly chain?: ProcessChain | undefined;
  // Where what is to be handed to whoever it is toward is said to be had, while the company has none of it.
  readonly fetched: readonly string[];
  // Whether it is short of coin, now or by the day it ends on; and that day, where only a day ends it.
  // short: whether more coin than is in the purse is what it wants; never one that waits on the coin's being paid over.
  readonly coin: boolean; readonly short: boolean; readonly due?: ProcessDue;
  // The watch before which nothing can end it, where all that would wants what only that hour brings (ProcessDays).
  readonly opens?: number;
  // The watch at which time alone brings its end, or an act for it that could be done here but for the hour
  // (ProcessAhead).
  readonly comes?: number;
  // The watch, within the next day, at which time alone takes it from the company (someone called for, or carried off).
  readonly lapses?: number;
  // The first watch before another (by) at which it comes, opens or lapses: what a sleep that lasts till then goes
  // through, asked wherever the company is (ProcessAhead.through).
  through(by: number): number | undefined;
}
// Something open in a situation it is part of: the situation's record, the incident and its words, whether it is of
// the situation's core, and who or what it is of.
export interface ProcessIncident {
  readonly record: string; readonly id: string; readonly said: string; readonly core: boolean;
  readonly of: readonly string[];
}
// A command that bore on it (the record's lineage: CommandLineage): the incidents of its situations it served and
// resolved, and each phase it moved.
export interface ProcessEntry {
  readonly command: string; readonly elapsed: number; readonly served: readonly string[];
  readonly resolved: readonly string[]; readonly moved: readonly { readonly from: string; readonly to: string }[];
}
// A process as it stands: a value of one world, worked out as it is asked for. Truth, never knowledge: what of it the
// company has seen or been told, and whether any of it is shown, is the player's to say.
export interface ProcessView {
  readonly id: string; readonly kind: ProcessKind;
  // The phase its declaration says it is in, by its authored id; an undertaking's own, open while its condition holds.
  readonly phase: string;
  // What it is about, whoever, whatever and wherever, at its most particular; the same apart; and all its words name.
  readonly about: ReadonlySet<string>;
  readonly participants: readonly string[]; readonly places: readonly string[]; readonly words: ProcessNames;
  // What installed a situation (its story's staging), or none.
  readonly installation?: string | undefined;
  readonly target: ProcessTarget;
  readonly waitsOn: ProcessWaits;
  // The acts, by their schemas' ids, any of which could bring about what it waits on; and whether one of them, as it
  // is offered, would.
  readonly advancesBy: ReadonlySet<string>; advancedBy(action: Operator): boolean;
  // Whether an act as offered is one of these steps of its chain (ProcessWaits.chain).
  takes(action: Operator, steps: readonly ChainLink[]): boolean;
  // Those that might by any way at all: any that changes a relation it waits on, whoever it is of, a fight, a find, a
  // search, and, short of coin, a sale.
  readonly mightBy: ReadonlySet<string>;
  // The facts that lead to a place it is about, or where what it wants grows, that the company does not know yet.
  readonly leads: readonly string[];
  // The acts that advance it, each with where it is done and what bars it.
  readonly steps: readonly ProcessStep[];
  // The acts that wait out what only the hour brings (a valley open one day in seven), while it is not so.
  readonly openings: readonly ProcessWait[];
  // Whether an act, by its schema's id, adds to what it counts toward a number: done once, it is still to be done.
  repeats(act: string): boolean;
  // Whether what it waits on comes true by standing somewhere, and whether it would at a place, were the company there
  // as it is now (or by day).
  readonly placed: boolean; standing(place: string, day?: boolean): boolean;
  readonly parts: readonly ProcessPart[];
  readonly tally: ProcessTally | undefined;
  // What is open in the situations of the story it was written in (a situation's own, for a situation).
  readonly openIncidents: readonly ProcessIncident[];
  readonly history: readonly ProcessEntry[];
}
