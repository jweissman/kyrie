#!/usr/bin/env bun
import { ArenaFrames } from '../../web/arenas/arena-frames';
import type { Arena } from '../../web/arenas/arena-types';
import type { Lying } from '../../web/arenas/arena-painter';
import { GlCard } from '../../web/effects/gl-card';
import type { Effect } from '../../web/effects/effect-types';
import { SolidGlows } from '../../web/solids/solid-glows';
import { SolidProgram } from '../../web/solids/solid-program';
import { SolidWarm } from '../../web/solids/solid-warm';
import { SolidBlocks } from '../../web/solids/solid-blocks';
import { SolidLoose } from '../../web/solids/solid-loose';
import type { SolidScene } from '../../web/solids/solid-scene';
import type { Block } from '../../web/solids/solid-types';

interface Counts {
  uniforms: number; samplers: number; extensions: number; links: number; buffers: number; arrays: number
}
interface LooseCounts { draws: number; sum: number; fixed: number; flats: number }

// CPU selection and recording-context call counts, not GPU or whole-frame times.
class Rendering {
  static run(): void {
    console.log(JSON.stringify({ programs: this.programs(), warm: this.warm(), history: this.history(),
      glows: [8, 128, 1024].map(n => this.glows(n)), culling: this.culling(), loose: this.loose() }, null, 2));
  }
  private static card() {
    const counts: Counts = { uniforms: 0, samplers: 0, extensions: 0, links: 0, buffers: 0, arrays: 0 };
    const gl: Partial<WebGL2RenderingContext> = {
      createProgram: this.object, createShader: this.object,
      shaderSource: this.noop, compileShader: this.noop, attachShader: this.noop, linkProgram: this.noop,
      useProgram: this.noop, getUniformLocation: this.object,
      uniform4fv: this.called.bind(this, counts, 'uniforms'),
      uniformMatrix4fv: this.called.bind(this, counts, 'uniforms'),
      uniform1i: this.called.bind(this, counts, 'samplers'), activeTexture: this.noop, bindTexture: this.noop,
      getExtension: this.extension.bind(this, counts),
      getProgramParameter: this.linked.bind(this, counts),
      createVertexArray: this.created.bind(this, counts, 'arrays'),
      deleteVertexArray: this.deleted.bind(this, counts, 'arrays'),
      createBuffer: this.created.bind(this, counts, 'buffers'), deleteBuffer: this.deleted.bind(this, counts, 'buffers'),
      createTexture: this.object, deleteTexture: this.noop, bindVertexArray: this.noop,
      bindBuffer: this.noop, bufferData: this.noop, enableVertexAttribArray: this.noop,
      vertexAttribPointer: this.noop, disable: this.noop, enable: this.noop, depthMask: this.noop,
      depthFunc: this.noop, colorMask: this.noop, drawArrays: this.noop,
    };
    return { gl: gl as WebGL2RenderingContext, counts };
  }
  private static object(): WebGLProgram { return {}; }
  private static called(counts: Counts, kind: keyof Counts): void { counts[kind]++; }
  private static created(counts: Counts, kind: keyof Counts): WebGLBuffer { counts[kind]++; return {}; }
  private static deleted(counts: Counts, kind: keyof Counts): void { counts[kind]--; }
  private static extension(counts: Counts, name: 'KHR_parallel_shader_compile'): { COMPLETION_STATUS_KHR: number };
  private static extension(counts: Counts, name: string): null;
  private static extension(counts: Counts, name: string): { COMPLETION_STATUS_KHR: number } | null {
    counts.extensions++;
    return name === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 0x91B1 } : null;
  }
  private static linked(counts: Counts): boolean { counts.links++; return true; }
  private static noop(): void { return; }
  private static programs() {
    const { gl, counts } = this.card(), programs = [new SolidProgram(gl, '', ''), new SolidProgram(gl, '', '')];
    const moved = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    const values = { eye: [0, 0, 40, 1400], page: [640, 400, 1280, 800], glow: SolidGlows.none,
      moved, seconds: [0, 0, 0, 0] };
    const pictures = { tile: [gl.TEXTURE_2D, {}], spots: [gl.TEXTURE_2D, {}],
      dark: [gl.TEXTURE_2D, {}] } satisfies Record<string, readonly [number, WebGLTexture]>;
    for (let frame = 0; frame < 1000; frame++) {
      values.seconds[0] = frame / 60;
      for (const program of programs) {
        if (!program.ready) { throw new Error('Program not ready'); }
        program.use(values, pictures);
      }
    }
    return { frames: 1000, ...counts };
  }
  private static warm() {
    const { gl, counts } = this.card(), warm = new SolidWarm({ gl } as GlCard);
    const programs = { near: new SolidProgram(gl, '', ''), solid: new SolidProgram(gl, '', '') };
    for (let i = 0; i < 100; i++) { warm.use(programs, 'sun'); }
    return { repetitions: 100, retainedBuffers: counts.buffers, retainedVertexArrays: counts.arrays };
  }
  private static history() {
    const was = { document: globalThis.document, PerformanceObserver: globalThis.PerformanceObserver };
    Object.assign(globalThis, { document: { createElement: this.element },
      PerformanceObserver: { supportedEntryTypes: [] } });
    try {
      const frames = new ArenaFrames(this.element() as HTMLElement);
      for (let i = 1; i <= 36000; i++) { frames.drawn(i * 1000 / 60, 1000 / 60, this.empty); }
      const gaps: readonly unknown[] = Reflect.get(frames, 'gaps');
      return { minutes: 10, retainedSamples: gaps.length };
    } finally { Object.assign(globalThis, was); }
  }
  private static element() { return { append: Rendering.noop, hidden: false }; }
  private static empty(): string { return ''; }
  private static glows(many: number) {
    const effects: Effect[] = Array.from({ length: many }, (_, i) => ({ key: `light/${i}`, substance: 'fire',
      shape: 'ball', at: [i % 31, Math.floor(i / 31)], size: 0.6, strong: 0.1 + (i * 17 % 101) / 100 }));
    const view = { from: [0, 0], about: [8, 8], up: 0 } as const;
    for (let i = 0; i < 300; i++) { SolidGlows.of(effects, view); }
    const times: number[] = [];
    let checksum = 0;
    for (let i = 0; i < 1000; i++) {
      const start = performance.now(), values = SolidGlows.of(effects, view);
      times.push(performance.now() - start);
      checksum += values.reduce((sum, n) => sum + n, 0);
    }
    times.sort((a, b) => a - b);
    return { lights: many, medianUs: times[500]! * 1000, p95Us: times[949]! * 1000, checksum };
  }
  private static culling() {
    const blocks = Array.from({ length: 512 }, (_, i): Block => ({ from: i * 36, many: 36,
      lo: [i % 32 * 16, Math.floor(i / 32) * 16, 0],
      hi: [i % 32 * 16 + 16, Math.floor(i / 32) * 16 + 16, 4 + i % 24] }));
    const camera = { head: [20, 10, 1.5, 1], looks: [Math.PI / 2, 0.15, 1 / Math.tan(0.525), 1],
      page: [500, 400, 1000, 800], flip: [-9, 0, 0, 0] };
    for (let i = 0; i < 100; i++) { SolidBlocks.seen(blocks, camera); }
    const times = [];
    let checksum = 0;
    for (let i = 0; i < 300; i++) {
      const start = performance.now(), seen = SolidBlocks.seen(blocks, camera);
      times.push((performance.now() - start) * 1000);
      checksum += seen.reduce((sum, b) => sum + b.from, 0);
    }
    times.sort((a, b) => a - b);
    return { blocks: blocks.length, medianUs: times[150], p95Us: times[284], checksum };
  }
  private static loose() {
    const counts: LooseCounts = { draws: 0, sum: 0, fixed: 0, flats: 0 };
    const scene: Pick<SolidScene, 'shaped' | 'shape'> = { shaped: this.object,
      shape: this.shape.bind(this, counts) };
    const loose = new SolidLoose(scene, [0, 0]), active: Lying[] = [];
    for (let floor = 0; floor < 4; floor++) {
      const arena: Arena = { key: `${floor}`, kind: `floor/${floor}`, name: 'Probe', asks: '',
        box: [0, 0, 10, 10], picture: { units: [1], tile: 16, over: 0 }, storeyed: { up: floor * 3, all: [] },
        start: { at: [1, 1] }, wide: 10, tall: 10, fine: 1, step: [],
        loose: Array.from({ length: 25 }, (_, i) => ({ name: 'Urn', kind: 'urn', at: [i % 10, Math.floor(i / 10)],
          foot: 0.23, high: 0.83, turn: 0, of: 'clay', weight: 1 })) };
      loose.ahead(arena);
      if (!floor) { active.push(...arena.loose!.map(({ kind, at }) => ({ kind, at, up: 0, turn: 0 }))); }
    }
    this.looseFrame(loose, active, counts);
    const held: Map<string, readonly object[]> = Reflect.get(loose, 'lie'), before = held.get('floor/0')!;
    const fixed = Number.prototype.toFixed, flat = Array.prototype.flat;
    Number.prototype.toFixed = new Proxy(fixed, { apply: this.fixed.bind(this, counts) });
    Array.prototype.flat = new Proxy(flat, { apply: this.flat.bind(this, counts) });
    counts.draws = 0; counts.sum = 0;
    try { this.looseFrame(loose, active, counts); }
    finally { Number.prototype.toFixed = fixed; Array.prototype.flat = flat; }
    const operations = { ...counts, reusedRows: before.filter((one, i) => one === held.get('floor/0')![i]).length };
    const times = [];
    for (let i = 0; i < 100; i++) { this.looseFrame(loose, active, counts); }
    for (let i = 0; i < 300; i++) {
      const start = performance.now(); this.looseFrame(loose, active, counts);
      times.push((performance.now() - start) * 1000);
    }
    times.sort((a, b) => a - b);
    return { floors: 4, objects: 100, ...operations, medianUs: times[150], p95Us: times[284] };
  }
  private static looseFrame(loose: SolidLoose, active: readonly Lying[], counts: LooseCounts): void {
    loose.lies('floor/0', active);
    void loose.told;
    for (let pass = 0; pass < 3; pass++) { loose.each(this.pose.bind(this, counts)); }
  }
  private static pose(counts: LooseCounts, moved: readonly number[]): void {
    for (const n of moved) { counts.sum += n; }
  }
  private static shape(counts: LooseCounts): void { counts.draws++; }
  private static fixed(counts: LooseCounts, of: typeof Number.prototype.toFixed, receiver: unknown,
    args: unknown[]): string { counts.fixed++; return Reflect.apply(of, receiver, args); }
  private static flat(counts: LooseCounts, of: typeof Array.prototype.flat, receiver: unknown,
    args: unknown[]): unknown[] { counts.flats++; return Reflect.apply(of, receiver, args); }
}

Rendering.run();
