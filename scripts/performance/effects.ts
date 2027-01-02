#!/usr/bin/env bun
import { EffectPainter } from '../../web/effects/effect-painter';
import { EffectPlan } from '../../web/effects/effect-plan';
import { FireLight } from '../../web/effects/fire-light';
import { GlCard } from '../../web/effects/gl-card';

interface Counts { values: WeakSet<readonly number[] | Float32Array>; count: number; boxes: number; sum: number }

// CPU batch preparation only, with a recording card, not GPU measurements.
// scripts/machine/heavy.sh bun scripts/performance/effects.ts
class Effects {
  static run(): void {
    const rows = [];
    for (const kind of ['smoke', 'mist', 'fire']) {
      rows.push(this.measured(kind, 1));
      rows.push(this.measured(kind, 128));
    }
    console.table(rows);
  }
  private static measured(kind: string, many: number): Record<string, string | number> {
    const counts: Counts = { values: new WeakSet(), count: 0, boxes: 0, sum: 0 };
    const card = { wide: 1280, tall: 800, clock: { at: this.at },
      use: this.telling.bind(undefined, counts), boxes: this.boxed.bind(undefined, counts),
    } as GlCard;
    const painter = new EffectPainter(card, new FireLight());
    const all = Array.from({ length: many }, (_, i) => ({ key: `bench/${i}`, substance: kind, shape: 'ball',
      at: [2 + i % 16, 2 + Math.floor(i / 16)] as const, size: 0.6 }));
    const cells = EffectPlan.cells(all, { x: 0, y: 0, scale: 40, wide: 1280, tall: 800 }, 5);
    for (let i = 0; i < 200; i++) { painter.cells(cells, this.deep); }
    counts.values = new WeakSet(); counts.count = 0; counts.boxes = 0; counts.sum = 0;
    const times = [];
    for (let i = 0; i < 1000; i++) {
      const start = performance.now();
      painter.cells(cells, this.deep);
      times.push(performance.now() - start);
    }
    times.sort((a, b) => a - b);
    return { kind, many, 'median us': Math.round(times[500]! * 1000),
      'p95 us': Math.round(times[949]! * 1000), 'distinct uniform arrays': counts.count,
      boxes: counts.boxes, checksum: counts.sum };
  }
  private static deep(): number { return 0; }
  private static at(_part: string): void { return; }
  private static telling(counts: Counts, _source: string,
    uniforms: Readonly<Record<string, readonly number[] | Float32Array>>): void {
    for (const value of Object.values(uniforms)) {
      if (!counts.values.has(value)) { counts.count++; counts.values.add(value); }
    }
  }
  private static boxed(counts: Counts, all: Float32Array): void {
    counts.boxes += all.length / GlCard.box.wide; counts.sum += all[0] ?? 0;
  }
}

Effects.run();
