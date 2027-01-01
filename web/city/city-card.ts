// The graphics card as the city speaks to it: its programs by their two texts, and the pictures it draws on.
export interface Drawn { frame: WebGLFramebuffer; picture?: WebGLTexture; deep?: WebGLTexture; wide: number; tall: number; held: WebGLRenderbuffer[] }
type Value = number | readonly number[] | Float32Array;
interface Program { made: WebGLProgram; at: Map<string, { where: WebGLUniformLocation; type: number }> }

export class CityCard {
  readonly gl: WebGL2RenderingContext;
  private readonly programs = new Map<string, Program>();
  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) { throw new Error('This browser has no WebGL 2, or it is turned off.'); }
    this.gl = gl;
    if (!gl.getExtension('EXT_color_buffer_float')) { throw new Error('This card cannot draw on pictures of light.'); }
    gl.getExtension('OES_texture_float_linear');
  }
  private program(corners: string, points: string): Program {
    const key = corners + points, had = this.programs.get(key);
    if (had) { return had; }
    const { gl } = this, made = gl.createProgram();
    for (const [kind, words] of [[gl.VERTEX_SHADER, corners], [gl.FRAGMENT_SHADER, points]] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, words); gl.compileShader(shader); gl.attachShader(made, shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { throw new Error(`The city's shader: ${gl.getShaderInfoLog(shader) ?? ''}`); }
    }
    gl.linkProgram(made);
    if (!gl.getProgramParameter(made, gl.LINK_STATUS)) { throw new Error(`The city's shader: ${gl.getProgramInfoLog(made) ?? ''}`); }
    const at: Program['at'] = new Map();
    for (let i = 0; i < (gl.getProgramParameter(made, gl.ACTIVE_UNIFORMS) as number); i++) {
      const { name, type } = gl.getActiveUniform(made, i)!;
      at.set(name, { where: gl.getUniformLocation(made, name)!, type });
    }
    const out = { made, at };
    this.programs.set(key, out);
    return out;
  }
  // Takes up a program with its values and its pictures; whatever it has no use for is left out.
  use([corners, points]: readonly [string, string], values: Readonly<Record<string, Value>>,
    pictures: Readonly<Record<string, WebGLTexture | undefined>> = {}): void {
    const { gl } = this, { made, at } = this.program(corners, points);
    gl.useProgram(made);
    for (const [name, value] of Object.entries(values)) {
      const to = at.get(name), all = typeof value === 'number' ? [value] : value;
      if (!to) { continue; }
      if (to.type === gl.FLOAT_MAT4) { gl.uniformMatrix4fv(to.where, false, all as Float32Array); continue; }
      const set = { [gl.FLOAT]: 'uniform1fv', [gl.FLOAT_VEC2]: 'uniform2fv', [gl.FLOAT_VEC3]: 'uniform3fv', [gl.FLOAT_VEC4]: 'uniform4fv' }[to.type] as
        'uniform1fv' | 'uniform2fv' | 'uniform3fv' | 'uniform4fv';
      gl[set](to.where, all as Float32Array);
    }
    for (const [i, [name, picture]] of Object.entries(pictures).entries()) {
      const to = at.get(name);
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, to && picture ? picture : null);
      if (to) { gl.uniform1i(to.where, i); }
    }
    gl.activeTexture(gl.TEXTURE0);
  }
  // A picture to draw on: of light, or of one number, or of depth alone.
  drawn([wide, tall]: readonly [number, number], { of, deep, mips = false }: { of?: number; deep?: 'kept' | 'shade' | 'thrown'; mips?: boolean }): Drawn {
    const { gl } = this, frame = gl.createFramebuffer(), out: Drawn = { frame, wide, tall, held: [] };
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    if (of !== undefined) {
      out.picture = this.picture([wide, tall], of, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, out.picture, 0);
    }
    if (deep === 'thrown') {
      const held = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, held);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, wide, tall);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, held);
      out.held.push(held);
    } else if (deep) {
      out.deep = this.picture([wide, tall], gl.DEPTH_COMPONENT24, deep === 'shade' ? gl.LINEAR : gl.NEAREST);
      if (deep === 'shade') {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      }
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, out.deep, 0);
    }
    return out;
  }
  // The same at four points to one, with nothing to be read from it: it is laid smooth on another.
  smooth([wide, tall]: readonly [number, number]): Drawn {
    const { gl } = this, frame = gl.createFramebuffer(), out: Drawn = { frame, wide, tall, held: [] };
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    for (const [of, at] of [[gl.RGBA16F, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]] as const) {
      const held = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, held);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, of, wide, tall);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, held);
      out.held.push(held);
    }
    return out;
  }
  private picture([wide, tall]: readonly [number, number], of: number, read: number): WebGLTexture {
    const { gl } = this, out = gl.createTexture(), many = read === gl.LINEAR_MIPMAP_LINEAR ? 1 + Math.floor(Math.log2(Math.max(wide, tall))) : 1;
    gl.bindTexture(gl.TEXTURE_2D, out);
    gl.texStorage2D(gl.TEXTURE_2D, many, of, wide, tall);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, read], [gl.TEXTURE_MAG_FILTER, read === gl.NEAREST ? read : gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) { gl.texParameteri(gl.TEXTURE_2D, k, v); }
    return out;
  }
  gone({ frame, picture, deep, held }: Drawn): void {
    const { gl } = this;
    gl.deleteFramebuffer(frame);
    for (const one of [picture, deep]) { if (one) { gl.deleteTexture(one); } }
    for (const one of held) { gl.deleteRenderbuffer(one); }
  }
  // What is drawn next goes on that, or on the page.
  onto(to?: Drawn, wiped?: readonly [number, number, number, number]): void {
    const { gl, canvas } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.frame ?? null);
    gl.viewport(0, 0, to?.wide ?? canvas.width, to?.tall ?? canvas.height);
    if (!wiped) { return; }
    gl.depthMask(true);
    gl.clearColor(...wiped); gl.clearDepth(1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }
  // The whole of what is drawn on, in one go.
  whole(): void { const { gl } = this; gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3); }
}
