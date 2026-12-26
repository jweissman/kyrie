import type { Call, VocabularyContext } from 'kyr-lang';
import type { BundleSource } from '../campaign/bundle-source';
import type { BundleRequest } from '../campaign/module-bundle';
import { Port } from './port';

// What the campaign asks of the setting's composition as it realises a world (OR-8593): a campaign's manifest may ask
// for kits in place of modules, and only the setting knows how a kit is placed against its country (src/world/compose:
// the ledger, the composer, the kits). The campaign declares here what it asks, a port as the rules' are, and carries
// what it is given; the setting gives it at the composition root, by each root's boot (Kyrie.boot's realiser:
// src/boot/node-boot.ts, the browser's worker and pages), never as a module loads. So the campaign reaches no file of
// the world, and the world's own imports of the campaign are the one direction between them.

// A campaign manifest entry that asks for a kit rather than naming a module: which kit, the installation id its
// modules are named under, and anything its author fixes (a slot bound to an exported place, a dimension's value).
export interface KitEntry { kit: string; id: string; fix?: Record<string, string>; optional?: boolean }
export type ManifestEntry = BundleRequest | KitEntry;
// A campaign's kits composed into modules, as the runtime carries it: the modules to install. What else the setting
// kept of its composition (its ledger, its trace, its placements) the runtime never reads; the setting reads it back
// (Composition.of); and what of it may wait until the company nears it (its kits' placements that say so: OR-7850),
// which PendingPlacements holds back as it holds a scenario's; word: a teller of one held apart from it; frame: one
// that waits only through the first frame (LazyUnit.frame); due: how long one near waits past the first act
// (LazyUnit.due); settles: what it has settled that stands in the world meanwhile (LazyUnit.settles)
export interface Realised {
  modules: BundleRequest[];
  lazy?: { id: string; modules: string[]; word?: true; frame?: true; due?: number | 'neared'; settles?: Call[] }[];
}
export interface RealiseAt { seed: string; source: BundleSource; vocabulary: VocabularyContext }
export interface RealiserDomain {
  // A composition made already for this campaign's manifest, source and seed, taken once; or none.
  take(source: BundleSource, path: string, seed: string): Realised | undefined;
  // The campaign's entries, kits placed into modules with its seed.
  expand(entries: ManifestEntry[], at: RealiseAt): Promise<Realised>;
}

// Given by the setting at a composition root (Kyrie.boot's realiser); asked of before, it says so and who gives it.
export const Realiser = new Port<RealiserDomain>('the setting\'s realiser (a campaign that asks for kits)',
  'boot Kyrie at the composition root (Kyrie.boot: bunfig.toml preloads it for every bun run here)');
export class ManifestEntries {
  static isKit(entry: ManifestEntry): entry is KitEntry { return 'kit' in entry; }
}
