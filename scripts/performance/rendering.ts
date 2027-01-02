#!/usr/bin/env bun
import { ArenaFrames } from '../../web/arenas/arena-frames';
import { GlCard } from '../../web/effects/gl-card';
import type { Effect } from '../../web/effects/effect-types';
import { SolidGlows } from '../../web/solids/solid-glows';
import { SolidProgram } from '../../web/solids/solid-program';
import { SolidWarm } from '../../web/solids/solid-warm';

interface Counts {
  uniforms: number; samplers: number; extensions: number; links: number; buffers: number; arrays: number
}

// CPU selection and recording-context call counts, not GPU or whole-frame times.
class Rendering {
  static run(): void {
    console.log(JSON.stringify({ programs: this.programs(), warm: this.warm(), history: this.history(),
      glows: [8, 128, 1024].map(n => this.glows(n)) }, null, 2));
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
}

Rendering.run();
