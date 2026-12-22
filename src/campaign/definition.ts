import type { CreatureGenerationContext } from '../content';
import type { BoundRole } from './role-requirements';
import type { Instance, Operator, Predicate } from 'kyr-lang';

export interface CampaignGoal {
  id: string; when: Predicate; target: Predicate; priority: number; urgent?: { when: Predicate; priority: number };
}
export interface CampaignActor {
  id: string; members: string[]; player?: boolean; allActions?: boolean;
  // What each member is numbered by ("Footpad 2": footpad), where the band's are (Cast.called).
  called?: string;
  actions: string[]; horizon: number; goals: CampaignGoal[];
}
export interface InstalledModule {
  id: string; name: string; description?: string; seed: string; installedAt: number; deadline?: number;
  goal: Predicate; actors: string[]; pressures: string[]; roles?: BoundRole[];
  outcomes: { id: string; predicate: Predicate }[]; exports: Record<string, string>; experience?: number;
  // The roles its manifest declared for its exports, where it declared any (see ModuleExports).
  exported?: Record<string, import('./module-exports').ExportRole>;
  symbols?: import('./module-symbols').InstalledSymbols;
  // A module installed into a world that goes on (a country beyond a march): its ending closes its chapter only.
  chapter?: boolean;
  // An adventure's head (AdventureHeads), standing for the whole until the whole joins it (ModuleExtension).
  head?: boolean;
  // The module that staged it (StagedSituations): what it tells of a place runs on with what that module tells.
  stagedBy?: string;
  // How many dice its lines settled as it was installed ((2d6): Settling), where any: a part installed after it
  // (ModuleExtension) that settles its own would draw otherwise than as one of its files, and is refused.
  rolled?: number;
}
export interface CampaignDefinition {
  schemas?: Operator[];
  installations?: InstalledModule[];
  actors: CampaignActor[];
  creatures: { id: string; context: CreatureGenerationContext; gold: number; seed?: string;
    provenance?: Record<string, 'authored' | 'generated' | 'default'> }[];
  conflicts?: string[];
  // The names its world holds, which a module asking to be drawn apart is drawn apart from (see StoryCasts).
  names?: string[];
  // Names a module declared that the shared rules have too, which in that module are its own (see ModuleShadow).
  shadows?: string[];
  // Pursuits (and the actions for them) given to an actor another installation declared.
  extensions?: { actor: string; goals: CampaignGoal[]; actions: string[]; horizon?: number }[];
  outcomes: { id: string; predicate: Predicate }[];
  pressures: { id: string; at: number; measure: { kind: 'call'; name: string; args: string[] }; required: number }[];
}
// A world instantiated from a campaign's modules, with the definition it was composed by.
export interface CampaignInstance extends Instance { campaign?: CampaignDefinition }
