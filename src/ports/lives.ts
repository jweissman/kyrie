import type { ArenaAbility, Instance, Module, World } from 'kyr-lang';
import type { CreatureGenerationContext } from '../content';
import type { Creature } from '../creature';
import type { CreatureStore } from '../creature-store';
import type { ItemCatalog } from '../item-catalog';
import { Installed } from './installed';
import { PlainLives } from './plain-lives';

// What the runtime asks of a body, through a domain a setting installs (DR-642, OR-13893): how somebody is made,
// whether their record is sound, and what the world is told of them: whether they live, and can act. The runtime keeps
// the record, saves it, gives it a version and undoes it with a command that throws; what is in it is the domain's. The
// d20 game's answers are its content, its schema and its facts of a creature, as they were (the join of the two,
// src/campaign/fantasy-lives.ts). With none installed, somebody is a name (PlainLives): alive, and able to act.
// Installed is not told of this port in its own file, for the rules reach that file, and would reach the creature
// store by this one (OR-13891). No type of the campaign's is named here (OR-13892): what is asked of is said below.
declare module './installed' {
  interface InstalledDomain { readonly lives?: LivesDomain }
}
// Those who go about as one: a company, a band, a storekeeper alone.
export interface LivingGroup { id: string; members: string[]; player?: boolean }
export interface CreatureEntry { id: string; context: CreatureGenerationContext; gold: number; seed?: string }
export type LivesInstance = Instance & { campaign?: { actors: LivingGroup[]; creatures: CreatureEntry[] } };
// What is told again of whom: the player's company only for where it has come (partly), and those whom a remedy joined
// touches, for what relieves them (relieved).
export interface Reread {
  partly?: { actor: LivingGroup; moved: boolean; environment: boolean }; relieved?: ReadonlySet<LivingGroup>;
}
// What a module joined changes of what is told of anybody (Redeclared).
export interface Joined {
  all: boolean; company: boolean; remedies: ArenaAbility[]; capabilities: string[]; items: Set<string>;
  callings: Set<string>; ancestries: Set<string>; references: Set<string>;
}
// Makes each that a definition declares, from its own seed; those with none, one after another from the maker's.
export interface LifeMaker { make(catalog: ItemCatalog, entry: CreatureEntry): Creature }
export interface LivesDomain {
  // What a world must declare for the domain's own laws, beside the clock: the d20 game's gold.
  readonly needs: readonly { id: string; type: string }[];
  // Whom the player says the company is, checked and written into the module that declares it. own: a campaign of a
  // setting of its own.
  chosen(draft: { instance: LivesInstance }, party: CreatureGenerationContext[], own: boolean,
    catalog: ItemCatalog): void;
  // What they might come with, declared of the world before anybody is made.
  outfits(instance: LivesInstance, catalog: ItemCatalog): void;
  maker(seed?: string): LifeMaker;
  // A record as the store takes it in: brought up to date and sound, or refused.
  taken(creature: Creature, catalog: ItemCatalog): Creature;
  // A record as an act would leave it: sound, and theirs still, or refused.
  allowed(next: Creature, previous: Creature, catalog: ItemCatalog, change: LifeChange): void;
  // What the world is told of these people: told again, and whether a saved world holds it (stale: to be told again).
  told(world: World, actors: LivingGroup[], store: CreatureStore, reread?: Reread): World;
  saved(world: World, actors: LivingGroup[], store: CreatureStore): 'same' | 'stale';
  // What the world's own first facts give those it takes in, and what an act's facts moved between them (its gold).
  endowed(world: World, actors: LivingGroup[], store: CreatureStore): void;
  paid(before: World, after: World, actors: LivingGroup[], store: CreatureStore): void;
  // The relations and measures told of them or read for it; the entity each record is known to the world by; and, where
  // a module joins, whose facts it can change (none said: everyone's).
  readonly reads: readonly string[];
  bound(module: Module): Map<string, string>;
  redeclared(was: Module, is: Module, catalog: ItemCatalog): Joined | undefined;
}
// What an act may do to a record besides (CreatureStore.commit).
export interface LifeChange { advancement?: boolean; endowed?: number; bestowed?: number }
export class Lives {
  // The installation's in scope, or the plain ones. One that has creatures' makings and no lives has been put together
  // wrong, and is refused: its people would all be plain, and no record of them checked.
  static get domain(): LivesDomain {
    const lives = Installed.optional('lives');
    if (!lives && Installed.optional('creatures')) { throw new Error(`${Installed.current().id} installs creatures and no lives`); }
    return lives ?? PlainLives.domain;
  }
}
