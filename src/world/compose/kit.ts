import type { DeemValue } from 'deem';
import type { BundleSource } from '../../campaign/bundle-source';

// A slot is a place (or power) a kit must be given. `is` names what can fill it, as a Kyr predicate over the slot's
// own variable (?road for the slot road); `requires` are hard constraints that may also name earlier slots;
// `prefers` add their weight to a candidate that meets them. Nothing outside these is consulted. Any other name
// (?home) is one thing in all three of them, and nothing outside the slot (Binder).
export interface SlotSpec {
  is: string; requires?: string[]; prefers?: { when: string; weight: number }[];
}
// A dimension Deem proposes: a row of a kit table, drawn by the region's context. A row may carry `_requires`
// (Kyr predicates over the bound slots that must hold for it to be accepted) and `_why` (what it means). One that is
// `optional` is left out of the plan where no row of it fits; any other refuses the placement.
export interface ProposalSpec { table: string; by?: string; optional?: true }
// A module the kit installs when its proposals match `when`; imports name slots (?slot), the company (@party), a
// kit entity (@name), or another of the kit's modules (module.export).
export interface KitModule {
  id: string; bundle: string; when?: Record<string, string>; imports: Record<string, string>;
}
// What people say about a placement, to be carried by word of mouth: a fact one of the kit's modules exports
// (module.export), the topic it is asked about ("the bell the hobs took": Ask Aspen about the bell the hobs took), and
// the slot of the settlement whose people know it; `when` as a module's. Who keeps the inn there and in the settlement
// nearest it tell it, and knowing it leads to the place the placement claims (see KitWord).
export interface KitHook { fact: string; topic: string; heard: string; when?: Record<string, string> }
// What whoever keeps an inn says of the place a placement claims, when they count off the old places round their
// town (RegionRumours): words said after its look and where it stands ("where hobs have made their hold"), `when` as
// a module's. An inn had named the hobs' own hold as an old place nobody with sense goes to, and no more (FH-24).
export interface KitTold { says: string; when?: Record<string, string> }
export interface KitManifest {
  version: 1; id: string; name: string; about: string;
  slots: Record<string, SlotSpec>;
  proposals?: Record<string, ProposalSpec>;
  // Facts in the assembly vocabulary the placement establishes (?slot, @entity and #dimension are substituted).
  provides: string[];
  // Slots this placement takes for its own, which no other placement may claim.
  claims?: string[];
  modules: KitModule[];
  hooks?: KitHook[];
  told?: KitTold[];
  tables?: string;
  // The links of an expedition (see ExpeditionContract) the place it claims does not make, each with why: a toll
  // levied on a road has nothing to carry out of it. A link declined is not asked of it; one neither made nor
  // declined is a finding (the cold review's REV-01).
  declines?: Record<string, string>;
  // Whether a placement of it may wait until the company nears it, as a scenario's may (PendingPlacements: held back
  // where all it binds lies two hexes or more from the start and nothing installed imports it; OR-7850); or, 'frame',
  // only through the first frame, those who tell of it apart (LazyUnit.frame).
  lazy?: boolean | 'frame';
  // Where it may wait, how long one nearer than two hexes waits past the first act, where the life holds what is near
  // through the first frame (PendingPlacement.due): to the day its first hook may fire, or, where none of its rules is
  // timed and each fires only where the company is, 'neared' (OR-9513). Said only where it is so: the oracle holds the
  // record.
  due?: { day: number } | 'neared';
  // What a placement held back has settled that others ask after before its modules are in, in the vocabulary of the
  // world (`tolls($keepers.keepers, ?post)`, its module's people by the module's own names for them): who tolls a road
  // is asked by the price of a meal in the towns it joins, whether whoever keeps the toll is made or not. It stands
  // from the world's start (OR-11295). Where it turns on what the kit chose (a hold of outlaws tolls the road it
  // watches, one of hobs does not), `when` says so.
  settles?: (string | { when: Record<string, string>; fact: string })[];
}
export interface Kit { path: string; manifest: KitManifest; tables: Record<string, DeemValue> }

export class Kits {
  static async load(source: BundleSource, path: string): Promise<Kit> {
    const manifest = JSON.parse(await source.read(path)) as KitManifest;
    if (manifest.version !== 1 || !manifest.id || !manifest.slots || !Array.isArray(manifest.modules)) {
      throw new Error(`Invalid kit manifest ${path}`);
    }
    const tables = manifest.tables ? JSON.parse(await source.read(source.resolve(manifest.tables, path))) as
      Record<string, DeemValue> : {};
    if ((manifest.hooks?.length || manifest.told?.length) && !manifest.claims?.length) {
      throw new Error(`Kit ${manifest.id} has hooks or words, which are of the place it claims, and claims none`);
    }
    for (const [dimension, spec] of Object.entries(manifest.proposals ?? {})) {
      if (!tables[spec.table]) { throw new Error(`Kit ${manifest.id} proposes ${dimension} from a missing table ${spec.table}`); }
    }
    return { path, manifest, tables };
  }
}
