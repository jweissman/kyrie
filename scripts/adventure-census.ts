#!/usr/bin/env bun
import { WorldDrawings } from '../src/world/world-drawings';
import type { BundleSource } from '../src/campaign/bundle-source';
import { RegionGeography } from '../src/world/region-geography';
import { Terrain } from '../src/world/land/terrain';
import { RegionGates } from '../src/world/region-gates';
import { Provinces } from '../src/world/provinces';
import { Countries } from '../src/world/countries';

// The corpus in the reference hex (OR-8125; the owner, 9 December: "Under compactification there should be 60+
// adventures in the hex but it seems like there's almost none?"). Every authored adventure is a province of the first
// country (countries.json; Provinces.situate), its way in on the country's land, hexes from the first town. Counted on
// the reference seeds, as the world draws them (WorldDrawings), before anyone plays:
//   corpus:   the authored adventures (countries.json's provinces);
//   placed:   those with a way in on the first country's land;
//   inHex:    those whose way in is in the first town's own hex (the reference hex: compactification's one place);
//   near:     those within two hexes of it (ReferenceSettlement.quiet's reach);
//   findable: those the first town gives an entry to, a lead asked of one of its three (RegionGates.leads, after the
//             first return, one at a time);
//   open:     those of them given at once, with no other province's way in reached first.
// Entered (a led life's), the census's third count, is walked (test/gold-rounds). Held by test/small/adventure-census
// as ratchets that only rise (ratchets.json, adventure-census.<seed>.<count>).
//   bun scripts/adventure-census.ts [seed ...]
export interface Placed { corpus: number; placed: number; inHex: number; near: number; findable: number; open: number }
export class AdventureCensus {
  static readonly seeds = ['s0', 's4', 's7'];
  static readonly counts = ['placed', 'inHex', 'near', 'findable', 'open'] as const;
  static async placed(seed: string, base: BundleSource): Promise<Placed> {
    const { region } = await WorldDrawings.of(seed, base), atlas = RegionGeography.atlas(region);
    const town = atlas.seats[0]!.cell, provinces = region.provinces ?? [], first = region.settlements[0]!;
    const hexes = provinces.map(p => Terrain.hexes(atlas.land, town, p.gate.cell));
    const led = RegionGates.led(region, first);
    return { corpus: Countries.provinces.length, placed: provinces.length, inHex: hexes.filter(h => h === 0).length,
      near: hexes.filter(h => h <= 2).length, findable: led.length, open: Math.min(1, led.length) };
  }
  // The provinces a life has entered: each installed the first time the company stands at its way in
  // (Frontier.province), by its installation's id.
  static entered(installed: readonly { id: string }[]): string[] {
    const ids = new Set(installed.map(i => i.id));
    return Countries.provinces.map(c => c.id).filter(id => ids.has(Provinces.install(id)));
  }
}

if (import.meta.main) {
  const { NodeBundleSource } = await import('../src/campaign/node-bundle-source');
  for (const seed of process.argv.slice(2).length ? process.argv.slice(2) : AdventureCensus.seeds) {
    console.log(seed, JSON.stringify(await AdventureCensus.placed(seed, NodeBundleSource.shared)));
  }
}
