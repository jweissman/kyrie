// Kyr's public surface, the package kyr-lang's one entry (platform-separation.md, stage 2; its README.md):
// what code outside the language may import, so that the language's own files can move and change behind it. The
// package's exports name this file alone; test/small/lang-entry fails on an import of a file within it. Its one port
// to a process is the parse store (ParseStorage), which a composition root fills: the package touches no file system.
export { ActionParts } from './action-parts';
export { Bringing } from './bringing';
export { Candidates } from './candidates';
export { QueryProposals } from './query-proposals';
export { Chapters, type ChapterSpec } from './chapters';
export { CheckedActions, type At, type Pack, type Rename } from './checked-actions';
export { ChecksKept, type Stored } from './checks-kept';
export { ComputedRelations } from './computed-relations';
export { Consequence, type Inert, type Inertia, type Scope } from './consequence';
export { DeclarationParses, type Chunk, type Parts } from './declaration-parses';
export { DeclarationSites, type Authored, type DeclaredSite, type SiteSpan, type Sites, type SymbolNamespace
} from './declaration-sites';
export { DeclaredReads } from './declared-reads';
export { Diagnostics, type SourceFile } from './diagnostics';
export { SecondPerson } from './second-person';
export { AimWords } from './aim-words';
export { Discovery, type DiscoveryBinding, type DiscoveryDefinition } from './discovery';
export { Earned, type Earning, type Lens, type Surface } from './earned';
export { EndingOrder } from './ending-order';
export { Endings, type EndingSpec } from './endings';
export { EngineOwned } from './engine-owned';
export { EntityIndex } from './entity-index';
export { type AskedOf, ExpressionWalk, type Side } from './expression-walk';
export { LineIndex } from './line-index';
export { FileValues } from './file-values';
export { Goers } from './goers';
export { Grammars } from './grammars';
export { FactJoin, type JoinedFacts } from './fact-join';
export { ActFinds, type Unclear } from './act-finds';
export { Guards } from './guards';
export { ItemNames } from './item-names';
export { KeptParses } from './kept-parses';
export { KeptPredicates } from './kept-predicates';
export { KeyedReads, type Keyed } from './keyed-reads';
export { KeptReading, type Kept } from './kept-reading';
export { Makings } from './makings';
export { WorldMade } from './world-made';
export { Bearing, type Named, type Wanted, type Moved, type Way } from './bearing';
export { Milestones, type MilestoneSpec } from './milestones';
export type { AdventureSpec, Bound, SpecClaim, SpecMember, SpecOpening, SpecStep } from './adventure-specs';
export type { Anchor, Aspect, CompanyDeclaration, Instance, LandChart, Module, Objective, Observation, ObservationView,
  Operator, Person, Pursuit, Sense, VerbDeclaration, WorldRule } from './module';
export type { Arithmetic, Call, Change, Count, Entity, EventLine, ExitDefinition, Making, MovementMode, NumberValue,
  PlaceDefinition, PlaceKind, Predicate, Query, Shelter, Signature, Value, WorldDefinition, WorldState
} from './world-definition';
export { ModuleCompiler, type Added, type Dice } from './module-compiler';
export { ModuleParser } from './module-parser';
export type { BoundUnit, ConformedModule, ParsedUnit } from './module-phases';
export { ModuleSource, type Declared, type DeclaredField, type FileSource, type Provenance, type TopicSpec
} from './module-source';
export { PersonParts, type PersonPart } from './person-parts';
export { ModuleWriter } from './module-writer';
export { ObservationText, type Said } from './observation-text';
export { AbilityParser, parseAbility, type Amount, type Area, type ArenaAbility, type Effect, type Save, type Target,
  type VerbResolver } from './parse';
export { ParseCache, type ParseStorage } from './parse-cache';
export { PlainCopy } from './plain-copy';
export { QueryIndex } from './query-index';
export { SaidOut } from './said-out';
export { ReadDependents, type Asleep } from './read-dependents';
export { Reads } from './reads';
export { Stamps } from './stamps';
export { Routes, type RouteSpec } from './routes';
export { SemanticRecords, type Phase, type RecordNames, type RecordSpec, type SemanticKind, type SemanticRecord,
  type Span } from './semantic-record';
export { SemanticInputs, type SemanticInput } from './semantic-input';
export { Stagings, type StagingSpec } from './stagings';
export { Situations, type IncidentSpec, type SituationSpec } from './situations';
export { Spatial } from './spatial';
export { PlaceFacts } from './place-facts';
export { Spreading } from './spreading';
export { StatementParser } from './statement-parser';
export { Superseded } from './superseded';
export { WayLaws, type LawSpec } from './way-laws';
export type { SymbolOccurrence, SymbolRole, SymbolSought, SymbolWithin } from './symbol-references';
export { SymbolTable, type SymbolAuthored, type SymbolBinding, type SymbolDeclaration, type SymbolImport,
  type SymbolInstallation, type SymbolOrigin, type SymbolReference, type SymbolSource, type SymbolSpan
} from './symbol-table';
export { ActionIdentities, type ActionIdentity, type ActionReference, type AuthoredPlace, type BoundReferences
} from './action-identity';
export { WorldReceipts } from './world-receipts';
export { TemplatedPredicates } from './templated-predicates';
export { TextHash } from './text-hash';
export { Caches } from './caches';
export { Cache, type CacheKind, type CacheLayer, type CacheLedger, type CacheScope, type CacheStats } from './cache';
export { VerbIndex, type BoundVerb, type VerbOperand } from './verb-index';
export { VocabularyContext, type CallingMade, type KindMade, type KindReads, type KindsMade, type LocalCallingSpec,
  type LocalKindSpec, type LocalPeopleSpec, type LocalSpeciesSpec, type MacroArgument, type MacroExpansion,
  type MacroLibrary, type MacroUse, type PeopleMade, type ReadAmong, type SpeciesMade, type Vocabulary
} from './vocabulary';
export { VoiceWords, type Speaking } from './voice-words';
export { World } from './world';
export { ModuleLine, type Brought, type LineMark } from './module-line';
export { WorldConstructs, type ChangeSpec, type EventSpec, type PassageSpec, type StateSpec, type ThingSpec
} from './world-constructs';
export { WorldMemo } from './world-memo';
export { WorldReads, type Picks } from './world-reads';
export { Lesson } from './lesson';
export { LineReads } from './line-reads';
export { AskedEntities, type Asked } from './asked-entities';
export { MacroUses, type ExpansionSource } from './macro-uses';
export { MercyCommands, type MercyCommand, type MercyStep, type MercyWithin } from './mercy-commands';
export { MercyMacros } from './mercy-macros';
export { MercyOntologies, type MercyField, type MercyForm, type MercyInstance, type MercyOntology, type MercyValue
} from './mercy-ontology';
export { MercyPerks, type PerkCondition, type PerkDeclaration, type PerkEffect, type PerkKind, type PerkTier,
  type PerkVerb } from './mercy-perks';
export { MercyPhrases, type Phrase, type PhraseFilled, type PhraseHole, type PhraseMatch } from './mercy-phrases';
export { SceneLowering, type LoweredScene, type SceneCounts, type SceneLowered, type SceneText
} from './scene-lowering';
export { BuildingRecords, type BuildingRecord } from './building-records';
export { SceneModules, type SceneReader } from './scene-modules';
export { SceneNames } from './scene-names';
export { SceneSockets, type Brick, type Socket } from './scene-sockets';
export { SceneTold, type Told } from './scene-told';
export { SceneScript } from './scene-script';
export type { Beat, PageKind, PersonaParts, PersonaWritten, SceneAct, SceneFile, ScenePage, Seam, SeamKind
} from './scene-types';
export { SceneVoice, type Voiced } from './scene-voice';
export { SceneMap, type SceneLine, type ScenePlace } from './scene-map';
export { SceneProse, type ScriptLine } from './scene-prose';
export { SceneOptions } from './scene-options';
export { SceneGlossary } from './scene-glossary';
export { SceneTraps, type SceneTrap } from './scene-traps';
export { DeclaredLines } from './declared-lines';
export { SceneCast } from './scene-cast';
export { KeptLowerings } from './kept-lowerings';
export { PersonaScript } from './persona-script';
export { PersonaBinding, type PersonaBinds, type PersonaHost, type Unbound } from './persona-binding';
export { Wikilinks, type WikiIndex, type WikiSpan } from './wikilinks';
export { KyrBound } from './kyr-bound';
export { KyrCommand } from './kyr-command';
export { KyrInterpreter, type KyrAct, type KyrChecked, type KyrTrace } from './kyr-interpreter';
export type { KyrDice } from './kyr-dice';
export type { KyrFiring } from './kyr-rest';
export { StagingRoles, type SituationRoles } from './staging-roles';
export { KyrCoverage, type Coverage, type Tier, type Uncovered } from './kyr-coverage';
export { Transitions, type Capability, type CapabilityResult, type Invocation, type Offer, type Plan, type Step,
  type Takes, type Term, type Transition, type TransitionContext, type TransitionEvent, type TransitionPhase,
  type TransitionTrace, type Watching } from './transition';
export { PutQuestions } from './put-questions';
export { RiddleNames } from './riddle-names';
export { KyrObservations, type KyrSeen, type Noticing } from './kyr-observations';
export { KyrObjectives, type KyrAim } from './kyr-objectives';
export { Invocations } from './invocations';
export { Senses } from './senses';
export type { Placing, WorldNamed } from './world-placing';
export { WorldSlots, type KeptEntry, type KeptRuns, type KeptSlot, type SlotReads } from './world-slots';
export { WorldChange, type ChangeLine } from './world-change';
export { Delta, type Changed, type WorldDelta } from './world-delta';

export type { ObservationSetting } from './observation-stands';