#!/usr/bin/env bun
import '../src/boot/preload';
import { DeclaredLines, ModuleParser } from 'kyr-lang';
import { DeepGraph } from '../src/world/deep/deep-graph';
import { DeepSites } from '../src/world/deep/deep-sites';
import { ModuleGraph } from '../src/topology/module-graph';
import type { PlaceGraph } from '../src/topology/place-graph';
import { ShapeReading, type Shape } from '../src/topology/shape-reading';
import { Provinces } from '../src/world/provinces';
import { ReferenceSettlement } from '../src/world/reference-settlement';
import { RegionUndertown } from '../src/world/region-undertown';
import type { Region, Settlement } from '../src/world/region-writer';
import { SettlementWriter } from '../src/world/settlement-writer';
import { WorldAssembler } from '../src/world/world-assembler';
import { Ratchets } from './ratchet-ledger';
import type { RatchetLedger } from './ratchet-merge';

// What shapes the first hex and the deep under it are now (DR-380's first slice; OR-10896): read as places and the ways
// between them, no position in either, on ten seeds. Counted before anything is drawn otherwise, so that what is drawn
// by its shape can be set beside it. Each world's country is drawn, and its town, its woods, its tracks to the
// adventures and its deep written as the world writes them (their Place and Passage lines compiled, nothing else): no
// world is assembled. The deep is one place of the hex, the stair down to it; its rooms are its own graph.
//   bun scripts/place-shapes.ts [seed ...]     a row for each deep and each hex, and what the kept seeds come to
//   bun scripts/place-shapes.ts --write        and the counts kept of them (ratchets.json, place-shapes), where better
export interface PlaceShape {
  seed: string; art: string; deep: Shape; hex: Shape;
  // The ways in to the authored adventures: each a dead end off the woods, and one more for each adventure installed.
  gates: number;
}
export class PlaceShapes {
  // Five of the seeds the world gate walks and one more, then the four the page is played on: all four purposes a
  // first deep is made for, and all four kinds of wild country a first town has beside it.
  static readonly seeds = ['s0', 's3', 's4', 's6', 's7', 's9', 'pufopude', 'talirawe', 'nuvabefu', 'tazegoze'];
  static of(seed: string): PlaceShape {
    const region = WorldAssembler.region(seed, [0, 0]), town = ReferenceSettlement.of(region);
    region.provinces = Provinces.flood(region, Provinces.situate(region));
    const purpose = town && RegionUndertown.purpose(region);
    if (!town || !purpose) { throw new Error(`${seed}: no reference town with a deep under its woods`); }
    const site = { id: `${town.id}_ud`, kind: purpose.plan.kind, name: purpose.art, hours: 0 };
    const laid = DeepSites.laid(region, site, { purpose, wooded: true }), hex = this.hex(region, town);
    return { seed, art: purpose.art, deep: ShapeReading.of(DeepGraph.of(laid.purpose, laid.layout)),
      hex: ShapeReading.of(hex), gates: hex.places.filter(p => p.id.startsWith('way_')).length };
  }
  // The town, the woods beside it and the tracks out of them: places and ways as they are written, the deep's own left
  // out, with its second door (which goes from the woods into one of its rooms), and the Mint, which is the town's.
  static hex(region: Region, town: Settlement): PlaceGraph {
    const lines = [...SettlementWriter.lines(town, region.settlements.indexOf(town), region),
      ...RegionUndertown.lines(region, town)].map(l => DeclaredLines.text(l));
    const places = lines.filter(l => /^\s*(Place|Passage) /.test(l) && !l.includes(`${town.id}_ud_`)
      && !/\bmint_/.test(l));
    const source = ['Module hex "Hex" {', '  Place region "the country" is region.', ...places, '}'].join('\n');
    return ModuleGraph.of(ModuleParser.parse(source), `${town.id}_green`);
  }
  // What the shapes come to together, for a ratchet to hold: fewer dead ends and more ways round, a shorter way home
  // and less of it, and of a walk that sees everything, gone twice.
  static kept(all: readonly PlaceShape[]): RatchetLedger {
    const least = { 'deep.dead-ends': this.sum(all, 'deep', 'deadEnds'),
      'deep.home-ways': this.sum(all, 'deep', 'homeWays'), 'deep.home-again': this.sum(all, 'deep', 'homeAgain'),
      'deep.walked-again': this.sum(all, 'deep', 'allAgain'),
      'hex.dead-ends': this.sum(all, 'hex', 'deadEnds') - all.reduce((n, s) => n + s.gates, 0) };
    const most = { 'deep.loops': this.sum(all, 'deep', 'loops'), 'hex.loops': this.sum(all, 'hex', 'loops') };
    return Object.fromEntries([
      ...Object.entries(least).map(([key, value]) => [`place-shapes.${key}`, { direction: 'min' as const, value }]),
      ...Object.entries(most).map(([key, value]) => [`place-shapes.${key}`, { direction: 'max' as const, value }])]);
  }
  private static sum(all: readonly PlaceShape[], part: 'deep' | 'hex', count: Exclude<keyof Shape, 'deepest'>) {
    return all.reduce((n, s) => n + s[part][count], 0);
  }
  static row(name: string, s: Shape): string {
    return [name.padEnd(16), s.places, s.deadEnds, s.loops, `${s.inWays} (${s.inMinutes})`,
      `${s.homeWays} (${s.homeMinutes})`, s.homeAgain, `${s.madeWays} (${s.madeMinutes})`,
      `${s.allAgain} of ${s.allWays}`].map((cell, i) => i ? String(cell).padStart(11) : cell).join('');
  }
  static main(argv: string[]): number {
    const asked = argv.filter(a => !a.startsWith('--')), all = (asked.length ? asked : this.seeds).map(s => this.of(s));
    const heads = ['places', 'dead ends', 'ways round', 'in', 'home', 'again', 'home, made', 'seen twice'];
    for (const part of ['deep', 'hex'] as const) {
      console.log(part.padEnd(16) + heads.map(h => h.padStart(11)).join(''));
      for (const s of all) { console.log(this.row(part === 'deep' ? `${s.seed} ${s.art}` : s.seed, s[part])); }
    }
    if (asked.length) { return 0; }
    const kept = this.kept(all);
    console.log(Object.entries(kept).map(([key, { value }]) => `${key} ${value}`).join('\n'));
    if (argv.includes('--write')) { Ratchets.update(kept); }
    return 0;
  }
}
if (import.meta.main) { process.exit(PlaceShapes.main(process.argv.slice(2))); }
