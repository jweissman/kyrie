#!/usr/bin/env bun
import '../src/boot/preload';
import { WorldDrawings } from '../src/world/world-drawings';
import type { BundleSource } from '../src/campaign/bundle-source';
import { RegionGeography } from '../src/world/region-geography';
import { Terrain } from '../src/world/land/terrain';
import { RegionGates } from '../src/world/region-gates';
import { Provinces } from '../src/world/provinces';
import { Countries } from '../src/world/countries';
import { ReferenceSettlement } from '../src/world/reference-settlement';
import { RegionIds } from '../src/region-ids';

// The corpus in the reference hex (OR-8125; the owner, 9 December: "Under compactification there should be 60+
// adventures in the hex but it seems like there's almost none?"). Every authored adventure is a province of the first
// country (countries.json; Provinces.situate), its way in on the country's land, hexes from the first town. Counted on
// the reference seeds, as the world draws them (WorldDrawings), before anyone plays:
//   corpus:   the authored adventures (countries.json's provinces);
//   placed:   those with a way in on the first country's land;
//   inHex:    those with a way in in the first town's own hex (the reference hex: compactification's one place): its
//             gate, or its way within the hex, a track off the town's wild (RegionGates.leads, OR-8125);
//   near:     those within two hexes of it (ReferenceSettlement.quiet's reach);
//   findable: those the first town gives an entry to, a lead asked of one of its three (RegionGates.leads, after the
//             first return, one at a time);
//   open:     those of them given at once, with no other province's way in reached first;
//   second:   those whose way in can be found without that lead: a waymark at the wild's open place its track leaves,
//             noticed by the company's watch, teaches the very fact the track is hidden until (OR-9520).
// And absent (the owner, 14 December: "a ratchet on how many adventures are _not_ fully present … loaded just to the
// point of 'initial hooks and key places/faces' so that the topological connections within the hex are immutable from
// the jump"): those not present in the world as it starts, present meaning its key place (countries.json's marker, as
// the frontier knows an installed country: Frontier.holds) is in the world before anyone plays and its way in is in
// the reference hex. Read of a world started (AdventureCensus.absent), so held by test/aims-across-the-hex in CI's
// suite, a count that only falls (adventure-census.<seed>.absent).
// Entered (a led life's), the census's third count, is walked (test/led-lives, test/adventures-entered). Held by
// test/small/adventure-census as ratchets that only rise (ratchets.json, adventure-census.<seed>.<count>).
//   bun scripts/adventure-census.ts [seed ...]
export interface Placed { corpus: number; placed: number; inHex: number; near: number; findable: number; open: number;
  second: number }
export type Step = typeof AdventureCensus.steps[number];
export class AdventureCensus {
  static readonly seeds = ['s0', 's4', 's7'];
  static readonly counts = ['placed', 'inHex', 'near', 'findable', 'open', 'second'] as const;
  static async placed(seed: string, base: BundleSource): Promise<Placed> {
    const { region } = await WorldDrawings.of(seed, base);
    const provinces = region.provinces ?? [], first = region.settlements[0]!;
    const hexes = [...(await this.hexes(seed, base)).values()];
    const led = RegionGates.led(region, first);
    return { corpus: Countries.provinces.length, placed: provinces.length, inHex: hexes.filter(h => h === 0).length,
      near: hexes.filter(h => h <= 2).length, findable: led.length, open: Math.min(1, led.length),
      second: this.second(RegionGates.leads(region, first).join('\n')).length };
  }
  // The ways in with a second entry, of the leads as they are written (RegionGates.leads): by their provinces.
  static second(text: string): string[] {
    const track = /Passage (way_(\w+))_track "[^"]*" is path between (\w+) and \1 [^.]*hidden until (\w+)\./g;
    return [...text.matchAll(track)].filter(([, way, , host, known]) => new RegExp(`Observe ${way}_mark at ${host} as sign against \\w+ when `
        + `[^"]*"[^"]*" teaches ${known}\\.`).test(text)).map(([, , id]) => id!);
  }
  // The adventures not present as the world starts (see above): of the world's entities at its start (ids), those whose
  // key place is not among them, or whose way in is not in the reference hex.
  static absent(hexes: ReadonlyMap<string, number>, ids: readonly string[]): string[] {
    const markers = new Set(ids.map(id => id.slice(id.lastIndexOf('__') + 2)));
    return Countries.provinces.filter(c => !markers.has(c.marker) || hexes.get(c.id) !== 0).map(c => c.id);
  }
  // Each province's distance in hexes from the first town, by its nearest way in: none, where the first town is the
  // reference game's and leads to it, by its way within the hex (RegionGates.leads).
  static async hexes(seed: string, base: BundleSource): Promise<Map<string, number>> {
    const { region } = await WorldDrawings.of(seed, base), atlas = RegionGeography.atlas(region);
    const town = atlas.seats[0]!.cell, first = region.settlements[0]!;
    const within = new Set(ReferenceSettlement.is(region, first)
      ? RegionGates.led(region, first).map(p => p.country) : []);
    return new Map((region.provinces ?? []).map(p => [p.country,
      within.has(p.country) ? 0 : Terrain.hexes(atlas.land, town, p.gate.cell)]));
  }
  // The aims astray (OR-9540): of the leads written into the world (RegionWriter.source), each whose aim does not name
  // the track to its way in by the place it leaves, or names a place other than its province. Of every aim read: all.
  static aims(text: string): { all: number; astray: string[] } {
    const read = [...text.matchAll(/Objective \w+_lead_aim when [^"]* toward (way_(\w+)) "([^"]*)"/g)];
    return { all: read.length, astray: read.filter(([, way, id, said]) => {
      const host = new RegExp(`Passage ${way}_track "[^"]*" is path between (\\w+) and ${way} `).exec(text)?.[1];
      const name = Countries.provinces.find(c => c.id === id)?.name ?? '';
      const names = said!.replace(/\{[^}]*\}/g, '').split(/\s+/).slice(1).filter(w => /^[A-Z]/.test(w));
      return !host || !said!.includes(`{${host}}`) || names.some(w => !name.includes(w.replace(/[^\w]+$/, '')));
    }).map(([, , id]) => id!) };
  }
  // The adventure a place is within, which a life stood there has gone into: a place of its own, never its way in on
  // the first country's land.
  static inside(place: string): string | undefined {
    return Countries.provinces.map(c => c.id).find(id => place.startsWith(`${Provinces.install(id)}__`));
  }
  // How far toward an adventure a led life has come (DR-385), each step past the one before it: none; a lead found (the
  // town's lead to one held, to be asked about or gone to: not hearsay alone, which gives no way); chosen (that aim
  // followed); its way in come to, within the hex or its gate on the land; entered. Read of where the company stands
  // and the aims it holds, so that a walk says it of each move.
  static readonly steps = ['none', 'found', 'chosen', 'way in', 'entered'] as const;
  static step(place: string, held: readonly string[], followed?: string): Step {
    if (this.inside(place)) { return 'entered'; }
    if (RegionIds.wayIn(place) || place.startsWith(`${RegionIds.region}__${RegionIds.room('')}`)) { return 'way in'; }
    if (followed && RegionIds.leadTo(followed)) { return 'chosen'; }
    return held.some(aim => !!RegionIds.leadTo(aim)) ? 'found' : 'none';
  }
  static further(a: Step, b: Step): boolean { return this.steps.indexOf(a) > this.steps.indexOf(b); }
}

if (import.meta.main) {
  const { NodeBundleSource } = await import('../src/campaign/node-bundle-source');
  for (const seed of process.argv.slice(2).length ? process.argv.slice(2) : AdventureCensus.seeds) {
    console.log(seed, JSON.stringify(await AdventureCensus.placed(seed, NodeBundleSource.shared)));
  }
}
