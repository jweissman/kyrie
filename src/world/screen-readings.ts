import type { LandChart, Module, World } from 'kyr-lang';
import type { WorldReadings } from '../ports/presentation-resources';
import { AuthoredLand } from './authored-land';
import { RegionGeography } from './region-geography';
import { Seats } from './seats';

// What the screen reads of the world's own making (src/ports/presentation-resources.ts: WorldReadings), given by the
// roots' boots (Kyrie.boot's readings: src/boot/node-boot.ts, web/engine/worker-boot.ts, web/page-boot.ts), so that
// the player imports no file of the world: a country's terrain in a journey's words, a region's land as its author set
// its places, and what a thing that points says from where the company stands.
export class ScreenReadings {
  static terrain(this: void, terrain: string): string { return RegionGeography.terrain(terrain); }
  static chart(this: void, module: Module, region: string): LandChart | undefined {
    return AuthoredLand.of(module, region);
  }
  static points(this: void, world: World, kind: string): string | undefined { return Seats.line(world, kind); }
  static readonly given: WorldReadings = Object.freeze({ terrain: ScreenReadings.terrain,
    chart: ScreenReadings.chart, points: ScreenReadings.points });
}
