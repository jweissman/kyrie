#!/usr/bin/env bun
import { ArenaEye } from '../../web/arenas/arena-eye';
import { Leafage } from '../../web/solids/leafage';
import { SoftLight } from '../../web/solids/soft-light';
import { SolidBlocks } from '../../web/solids/solid-blocks';
import { SolidFile } from '../../web/solids/solid-file';
import type { SolidPlace } from '../../web/solids/solid-types';
import { Solids } from '../../web/solids/solids';
import { MonumentPlaces } from './monument-places';

type Told = Record<string, readonly number[]>;
type Reading = Record<string, string | number>;

// CPU and geometry only, not GPU timings. Run through scripts/machine/heavy.sh:
// bun scripts/performance/monuments.ts [--wood=1,2,4,6] [--monument=2,6,12,24] [--json=<file>]
// An empty size list skips that family. Large cases belong to On demand or the nightly.
export class Monuments {
  private static readonly page = [1622, 1138] as const;
  private static readonly frames = 120;
  static sizes(value: string, most: number): number[] {
    if (!value) { return []; }
    const sizes = value.split(',').map(Number);
    if (sizes.some(n => !Number.isInteger(n) || n < 1 || n > most)) {
      throw new Error(`Sizes must be integers from 1 to ${most}.`);
    }
    return [...new Set(sizes)];
  }
  private static options(args: readonly string[]): Record<string, string> {
    const options: Record<string, string> = { wood: '1,2,4,6', monument: '2,6,12,24' };
    for (const arg of args) {
      const match = /^--(wood|monument|json)=(.*)$/.exec(arg);
      if (!match) { throw new Error(`Unknown option: ${arg}`); }
      options[match[1]!] = match[2]!;
    }
    return options;
  }
  static async run(args: readonly string[]): Promise<void> {
    const options = this.options(args);
    const woods = this.sizes(options.wood!, 8), towers = this.sizes(options.monument!, 24);
    if (!woods.length && !towers.length) { throw new Error('Choose at least one wood or monument size.'); }
    const rows: Reading[] = [];
    for (const side of woods) {
      rows.push(this.measured(`wood ${side}x${side}`, () => MonumentPlaces.wood(side)));
    }
    for (const high of towers) { rows.push(this.measured(`monument ${high}`, () => MonumentPlaces.monument(high))); }
    console.table(rows);
    if (options.json) { await Bun.write(options.json, `${JSON.stringify(rows, undefined, 2)}\n`); }
  }
  private static measured(name: string, make: () => SolidPlace): Reading {
    const start = performance.now(), place = make(), laid = performance.now() - start;
    const { solids: { floats, order, casting, blocks }, airy } = place, light = SoftLight.size(place);
    const bytes = floats.byteLength + order.byteLength
      + (airy?.leaves.byteLength ?? 0) + (airy?.sheets.byteLength ?? 0);
    const row: Reading = { name, 'lay ms': this.round(laid), faces: order.length / 3, casting: casting / 3,
      corners: floats.length / Solids.wide, leaves: (airy?.leaves.length ?? 0) / Leafage.wide, blocks: blocks.length,
      'geometry MiB': this.round(bytes / 2 ** 20),
      'file gzip MiB': this.round(Bun.gzipSync(SolidFile.bytes(place)).byteLength / 2 ** 20),
      'light cells': light[0] * light[1] * light[2] };
    for (const how of ['far', 'near', 'eyes'] as const) { Object.assign(row, this.culled(how, place)); }
    return row;
  }
  private static view(how: 'far' | 'near' | 'eyes', { lo, hi, water }: SolidPlace, i: number): Told {
    const [wide, tall] = this.page, page = [wide / 2, tall / 2, wide, tall], t = i / (this.frames - 1);
    const x = lo[0] + (hi[0] - lo[0]) * (0.2 + 0.6 * t), y = lo[1] + (hi[1] - lo[1]) * (0.2 + 0.6 * t);
    if (how === 'eyes') {
      return { head: [x, y, 1.5, 1], looks: [t * 4 * Math.PI, -0.1, 1 / Math.tan(0.525), 1], page,
        flip: [water, 0, 0, 0] };
    }
    const scale = how === 'far' ? 24 : 64;
    return { eye: [wide / 2 - x * scale, tall / 2 - y * scale, scale, ArenaEye.focal(this.page)], page,
      flip: [water, 0, 0, 0], looks: [0, 0, 1, 0] };
  }
  private static culled(how: 'far' | 'near' | 'eyes', place: SolidPlace): Reading {
    const { solids: { blocks } } = place;
    const views = Array.from({ length: this.frames }, (_, i) => this.view(how, place, i));
    for (const view of views.slice(0, 20)) { SolidBlocks.runs(SolidBlocks.seen(blocks, view)); }
    const times: number[] = [];
    let faces = 0, draws = 0;
    for (const view of views) {
      const start = performance.now(), seen = SolidBlocks.seen(blocks, view), runs = SolidBlocks.runs(seen);
      times.push(performance.now() - start);
      faces = Math.max(faces, SolidBlocks.faces(seen)); draws = Math.max(draws, runs.length);
    }
    times.sort((a, b) => a - b);
    return { [`${how} median us`]: this.round(times[times.length >> 1]! * 1000),
      [`${how} p95 us`]: this.round(times[Math.ceil(times.length * 0.95) - 1]! * 1000),
      [`${how} max faces`]: faces, [`${how} max runs`]: draws };
  }
  private static round(n: number): number { return Math.round(n * 100) / 100; }
}

if (import.meta.main) { await Monuments.run(process.argv.slice(2)); }
