import type { Module, Operator, World, WorldDelta } from 'kyr-lang';
import type { CampaignActor, InstalledModule } from './campaign/definition';
import type { CampaignEvent } from './record/command-event';
import type { CampaignState } from './campaign/campaign-types';
import type { Changing } from './record/event-delta';
import type { Operators } from './campaign/operators';
import type { CreatureStore } from './creature-store';
import type { ItemCatalog } from './item-catalog';
import type { Fighter } from './model';

// A campaign as the player reads it (OR-10374; DR-350): what stands now, what has been done and what may be done, each
// to be read and none of it changed. The player's readers (src/presentation, ui, frame, narrative, and the session's
// that only read) take this, never the Campaign, which is one of these. What it has no name for is refused by the
// type: the command and its end (execute, executeAsync, result, closeCommand, undo, mark), the world's writing
// (commitWorld, commitPaid, applyAction, refreshProjection, advanceWatch, settleWatch), installing, saving, copying, a
// check's forced roll, and its own mutable parts (the clock's record and the creatures' store are here to read alone).
// Its worlds are immutable values. Its module, its record's entries and its creatures are the runtime's own, given
// uncopied: their lists and names are read-only here, but not what lies deeper in them. Never change them.
export interface CampaignView {
  // What stands.
  readonly world: World;
  readonly module: Readonly<Module>;
  readonly catalog: ItemCatalog;
  readonly installations: readonly InstalledModule[];
  readonly installed: readonly string[];
  readonly actors: readonly CampaignActor[];
  readonly playerActor: string | undefined;
  readonly partyIds: readonly string[];
  readonly fighters: readonly Fighter[];
  readonly elapsed: number;
  readonly minutes: number | undefined;
  readonly canonless: boolean;
  // Whether the plain are painted plainly (CampaignState.plainFaces).
  readonly plainFaces: boolean;
  readonly persistent: boolean;
  readonly running: boolean;
  // Read whole, noted as a reading of everything; and by its parts, noted nowhere (ReadoutReads stamps them).
  readonly readout: Readonly<Omit<CampaignState, 'party' | 'creatures'>>
    & { readonly creatures: CreatureStore['live'] };
  // The actors as they stand, after anyone has joined the company; the creatures, each by its id and its version; the
  // aim the company follows; and the placements that may wait.
  readonly live: readonly CampaignActor[];
  readonly creatureStore: Pick<CreatureStore, 'version' | 'versionOf' | 'ids' | 'has' | 'peek' | 'live'>;
  readonly following: Readonly<NonNullable<CampaignState['following']>> | undefined;
  // The campaign this is a view of, read as if another aim were followed (Undertakings.as).
  readonly seenAs?: CampaignView;
  readonly waits: CampaignState['waits'];
  // The aims set aside for one ended since, none followed until one of them has a step (Pursuit.resume), latest last.
  readonly setAside: readonly string[];
  // A reading kept while nothing it read of the world is written (KeptReading.memo).
  readonly readWorld: (key: object, read: () => unknown, options?: { keep?: boolean; scope?: object }) => unknown;
  // What has been done: its record, and whether a command is open on it or a fight of one waits on the player.
  readonly history: readonly CampaignEvent[];
  // The place it is read as having just come to, where its record ends short of that (Supposed); none as it stands.
  readonly supposed?: string;
  // What a command of the record changed in the world, or one of its people's decisions, as values: the change it was
  // kept with, given with it. Its text (CampaignEvent.changes) is the record's, never read here.
  changed(by: Changing): WorldDelta;
  readonly command?: string;
  readonly fighting: boolean;
  // What may be done now.
  readonly schemaList: readonly Operator[];
  readonly operators: Operators;
  operator(id: string): Operator | undefined;
  offered(): readonly Operator[];
  offeredOf(schemas: ReadonlySet<string>): readonly Operator[] | undefined;
  // What the dice of an act are keyed by, were it done next.
  fieldSeed(action: Operator): string;
  // The rules it is played under, a reading made within them; and the mode its glances' grounds are drawn in.
  within<T>(run: () => T): T;
  readonly grounds?: 'production' | 'census' | 'strict';
}

// What a page leads with, as the company is foreseen by it (StandingAhead): an act, or a way somewhere, by where it
// goes and the minutes it takes.
export type LedAhead = Readonly<{ act?: Operator | undefined; to?: string | undefined; minutes?: number }>;
// lasting: whether a spell is a ward that lasts, as the page leads one (Tending.ward).
export type Foresight = Readonly<{ lasting: (technique: string) => boolean; led: readonly LedAhead[] }>;
