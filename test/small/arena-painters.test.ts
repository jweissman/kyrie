import { afterEach, beforeEach, describe, expect, mock, type Mock, spyOn, test } from 'bun:test';
import type { ArenaPainter, Frame } from '../../web/arenas/arena-painter';
import { ArenaPainters } from '../../web/arenas/arena-painters';
import { GlCard } from '../../web/effects/gl-card';
import { SolidProgram } from '../../web/solids/solid-program';
import { SolidWarm } from '../../web/solids/solid-warm';

class ShaderExtensions {
  constructor(private readonly state: { extensions: number }) {}
  get(name: 'KHR_parallel_shader_compile'): { COMPLETION_STATUS_KHR: number };
  get(name: string): null;
  get(name: string): { COMPLETION_STATUS_KHR: number } | null {
    this.state.extensions++;
    return name === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 0x91B1 } : null;
  }
}

const recording = () => {
  const state = { complete: true, linked: true, lost: false, extensions: 0, links: 0, failUse: 0, depth: 0 };
  const names = new Map<WebGLUniformLocation, string>();
  const uniforms: { name: string; values: number[] }[] = [], samplers: [string, number][] = [];
  const bindings: WebGLTexture[] = [], used: WebGLProgram[] = [];
  const buffers = new Set<WebGLBuffer>(), arrays = new Set<WebGLVertexArrayObject>();
  const textures = new Set<WebGLTexture>();
  const enabled = new Set<number>(), masks: boolean[][] = [];
  const write = (at: WebGLUniformLocation | null, values: readonly number[] | Float32Array) => {
    uniforms.push({ name: names.get(at!)!, values: Array.from(values) });
  };
  const noop = () => undefined;
  const extensions = new ShaderExtensions(state);
  const gl: Partial<WebGL2RenderingContext> = {
    LINK_STATUS: 0x8B82, TEXTURE0: 0x84C0, TEXTURE_2D: 0x0DE1,
    VERTEX_SHADER: 0x8B31, FRAGMENT_SHADER: 0x8B30, TEXTURE_3D: 0x806F,
    TEXTURE_2D_ARRAY: 0x8C1A, TEXTURE_CUBE_MAP: 0x8513,
    BLEND: 0x0BE2, DEPTH_TEST: 0x0B71, SAMPLE_ALPHA_TO_COVERAGE: 0x809E,
    ARRAY_BUFFER: 0x8892, STATIC_DRAW: 0x88E4, FLOAT: 0x1406, TRIANGLES: 0x0004, LEQUAL: 0x0203, EQUAL: 0x0202,
    createProgram: () => ({}), createShader: () => ({}),
    shaderSource: noop, compileShader: noop, attachShader: noop, linkProgram: noop,
    useProgram: (one: WebGLProgram) => {
      used.push(one);
      if (used.length === state.failUse) { throw new Error('warm draw failed'); }
    },
    isContextLost: () => state.lost,
    getUniformLocation: (_one: WebGLProgram, name: string) => { const at = {}; names.set(at, name); return at; },
    uniform4fv: write, uniformMatrix4fv: (at: WebGLUniformLocation | null, _transpose: boolean,
      values: readonly number[] | Float32Array) => { write(at, values); },
    uniform1i: (at: WebGLUniformLocation | null, unit: number) => { samplers.push([names.get(at!)!, unit]); },
    activeTexture: noop, bindTexture: (_kind: number, one: WebGLTexture) => { bindings.push(one); },
    getExtension: extensions.get.bind(extensions),
    getProgramParameter: (_one: WebGLProgram, kind: number) => {
      state.links++;
      if (kind === 0x91B1) { return state.complete; }
      if (kind === 0x8B82) { return state.linked; }
      throw new Error(`Unexpected shader-status query: ${kind}`);
    },
    getAttachedShaders: () => [], getProgramInfoLog: () => 'link failed',
    createBuffer: () => { const buffer = {}; buffers.add(buffer); return buffer; },
    createVertexArray: () => { const array = {}; arrays.add(array); return array; },
    deleteBuffer: (buffer: WebGLBuffer) => { buffers.delete(buffer); },
    deleteVertexArray: (array: WebGLVertexArrayObject) => { arrays.delete(array); },
    createTexture: () => { const texture = {}; textures.add(texture); return texture; },
    deleteTexture: (texture: WebGLTexture) => { textures.delete(texture); },
    bindVertexArray: noop, bindBuffer: noop, bufferData: noop,
    enableVertexAttribArray: noop, vertexAttribPointer: noop,
    disable: kind => { enabled.delete(kind); }, enable: kind => { enabled.add(kind); },
    depthMask: noop, depthFunc: mode => { state.depth = mode; },
    colorMask: (...mask) => { masks.push(mask); }, drawArrays: noop,
  };
  return { gl: gl as WebGL2RenderingContext, state, uniforms, samplers, bindings, used, buffers, arrays,
    textures, enabled, masks };
};

// An arena is drawn by the graphics card where there is one, and on a plain canvas where there is none, or where the
// card is lost as it draws (OR-14180): the page never stands empty.
describe('whoever draws an arena', () => {
  const frame = {} as Frame, said: string[] = [];
  let quiet: Mock<typeof console.error>;
  beforeEach(() => { said.length = 0; quiet = spyOn(console, 'error').mockImplementation(() => undefined); });
  afterEach(() => { quiet.mockRestore(); });
  const by = (name: string, paint: () => boolean): ArenaPainter => ({ name, paint,
    canvas: { remove: () => { said.push(`${name} is taken away`); } } as HTMLCanvasElement,
    drop: () => { said.push(`${name} is dropped`); } });
  const plain = () => by('plain', () => false);
  test('is the plain painter until the other is asked for, and again when it is put off', () => {
    const all = new ArenaPainters([() => by('card', () => true), plain], () => undefined), names = [all.now.name];
    for (let i = 0; i < 2; i++) { all.turned(); names.push(all.now.name); }
    expect([names, said]).toEqual([['plain', 'card', 'plain'],
      ['plain is taken away', 'plain is dropped', 'card is taken away', 'card is dropped']]);
  });

  describe('solid programs and their warm-up', () => {
    test('keeps uniform values across fresh arrays and program switches, but uploads mutations and signed zero', () => {
      const { gl, uniforms, used } = recording(), first = new SolidProgram(gl, '', ''), other = new SolidProgram(gl, '', '');
      const eye = [1, 2, 3, 4], moved = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
      first.use({ eye, moved });
      other.use({ eye: [9, 2, 3, 4] });
      first.use({ eye: [...eye], moved: [...moved] });
      expect(uniforms).toHaveLength(3);
      expect(used).toEqual([used[0]!, used[1]!, used[0]!]);
      eye[0] = 5; moved[12] = 3;
      first.use({ eye, moved });
      expect(uniforms.slice(3)).toEqual([{ name: 'eye', values: eye }, { name: 'moved', values: moved }]);
      moved[12] = 0;
      first.use({ moved });
      moved[12] = -0;
      first.use({ moved });
      expect(uniforms).toHaveLength(7);
      expect(Object.is(uniforms.at(-1)!.values[12], -0)).toBe(true);
    });
    test('rebinds textures despite cached samplers and reassigns units when their order changes', () => {
      const { gl, samplers, bindings } = recording(), program = new SolidProgram(gl, '', '');
      const tile = {}, dark = {}, next = {};
      const pictures = { tile: [gl.TEXTURE_2D, tile], dark: [gl.TEXTURE_2D, dark] } as const;
      program.use({}, pictures);
      new SolidProgram(gl, '', '').use({}, { tile: [gl.TEXTURE_2D, next] });
      program.use({}, pictures);
      expect(bindings).toEqual([tile, dark, next, tile, dark]);
      expect(samplers).toEqual([['tile', 0], ['dark', 1], ['tile', 0]]);
      program.use({}, { dark: pictures.dark, tile: pictures.tile });
      expect(samplers.slice(3)).toEqual([['dark', 0], ['tile', 1]]);
    });
    test('polls until compilation finishes, reports link failure and stops polling only after success', () => {
      const { gl, state } = recording(), program = new SolidProgram(gl, '', '');
      state.complete = false;
      expect(program.ready).toBe(false);
      state.complete = true; state.linked = false;
      expect(() => program.ready).toThrow('link failed');
      state.linked = true;
      expect(program.ready).toBe(true);
      const before = { ...state };
      for (let i = 0; i < 1000; i++) { expect(program.ready).toBe(true); }
      expect(state).toEqual(before);
    });
    test('reports context loss even after a program was successfully made', () => {
      const { gl, state } = recording(), program = new SolidProgram(gl, '', '');
      expect(program.ready).toBe(true);
      state.lost = true;
      expect(() => program.ready).toThrow('context');
    });
    test('releases the temporary vertex array and buffer after every warm draw', () => {
      const { gl, buffers, arrays } = recording(), warm = new SolidWarm({ gl, back: () => undefined });
      const programs = { near: new SolidProgram(gl, '', ''), solid: new SolidProgram(gl, '', '') };
      for (let i = 0; i < 10; i++) {
        warm.use(programs, 'sun');
        expect([buffers.size, arrays.size]).toEqual([0, 0]);
      }
    });
    test('releases all warm-up temporaries and restores drawing after a failed warm draw', () => {
      for (const failUse of [1, 2]) {
        const { gl, state, buffers, arrays, textures, enabled, masks } = recording(), back = mock(() => undefined);
        const warm = new SolidWarm({ gl, back });
        const programs = { near: new SolidProgram(gl, '', ''), solid: new SolidProgram(gl, '', '') };
        state.failUse = failUse;
        expect(() => warm.use(programs, 'sun')).toThrow('warm draw failed');
        expect([buffers.size, arrays.size, textures.size]).toEqual([0, 0, 0]);
        expect(enabled.has(gl.BLEND)).toBe(true);
        expect(enabled.has(gl.SAMPLE_ALPHA_TO_COVERAGE)).toBe(false);
        expect(masks.at(-1)).toEqual([true, true, true, true]);
        expect(state.depth).toBe(gl.LEQUAL);
        expect(back).toHaveBeenCalledTimes(1);
      }
    });
  });
  test('is the plain painter where there is no WebGL', () => {
    const none = { getContext: () => null } as unknown as HTMLCanvasElement, taken: string[] = [];
    const card = () => { new GlCard(none, '', []); return by('card', () => true); };
    const all = new ArenaPainters([card, plain], p => { taken.push(p.name); });
    all.turned();
    expect([all.now.name, taken, all.paint(frame)]).toEqual(['plain', ['plain'], false]);
    // There is nobody else to have then, and it is not asked again.
    expect(all.turned()).toBe(false);
  });
  // A card stands half a second over its programs the first time (OR-14214).
  test('has the best made ready beforehand, once, and keeps it while it is put off', async () => {
    const card = (): ArenaPainter => ({ ...by('card', () => true), ahead: async (_, wait) => { await wait(); said.push('ready'); } });
    let made = 0;
    const all = new ArenaPainters([() => { made++; return card(); }, plain], () => undefined);
    await all.ready(frame, async () => { said.push('the page goes on'); }, () => true);
    expect([all.now.name, said.splice(0)]).toEqual(['plain', ['the page goes on', 'ready']]);
    for (let i = 0; i < 3; i++) { all.turned(); }
    expect([all.now.name, made, said]).toEqual(['card', 1, ['plain is taken away', 'plain is dropped',
      'card is taken away', 'plain is taken away', 'plain is dropped']]);
  });
  test('is the plain painter from the frame in which the card is lost', () => {
    const gl = { isContextLost: () => true, createBuffer: () => null, bindBuffer: () => undefined,
      pixelStorei: () => undefined };
    const lost = { getContext: () => gl } as unknown as HTMLCanvasElement;
    const card = () => { const held = new GlCard(lost, '', []); return by('card', () => { held.held(); return true; }); };
    const all = new ArenaPainters([card, plain], () => undefined);
    all.turned();
    expect(all.now.name).toBe('card');
    said.length = 0;
    expect(all.paint(frame)).toBeUndefined();
    expect([all.now.name, all.paint(frame), said]).toEqual(['plain', false, ['card is taken away', 'card is dropped']]);
  });
});
