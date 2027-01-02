import type { GlCard } from '../effects/gl-card';
import type { AiryPainter } from './airy-painter';
import type { SolidProgram } from './solid-program';

type Light = 'lamp' | 'sun' | 'days';
type Pictures = Readonly<Record<string, readonly [number, WebGLTexture]>>;

// A card does the last of a program's making at its first use, and for the solids' own that is as long as the rest of a
// place's making together. So they are used once, on nothing, before there is any place to draw: the card is at that
// while the page makes the solids.
export class SolidWarm {
  private static readonly flat = ['spots', 'tile', 'leaves', 'glass', 'shown'] as const;
  private static readonly deep = ['open', 'back', 'grain'] as const;
  private last?: WebGLSync | null;
  constructor(private readonly card: Pick<GlCard, 'gl' | 'back'>) {}
  // A picture of each kind that they ask for, with nothing in it. by: the sun's shadow is a flat one, and that of five
  // days as many.
  private pictures(by: Light): Pictures {
    const { gl } = this.card, flat = gl.createTexture(), deep = gl.createTexture(), dark = gl.createTexture();
    return Object.fromEntries([...SolidWarm.flat.map(name => [name, [gl.TEXTURE_2D, flat]]),
      ...SolidWarm.deep.map(name => [name, [gl.TEXTURE_3D, deep]]),
      ['dark', [this.kind(by), dark]]]) as Pictures;
  }
  private kind(by: Light): number {
    const { gl } = this.card;
    return by === 'days' ? gl.TEXTURE_2D_ARRAY : by === 'sun' ? gl.TEXTURE_2D : gl.TEXTURE_CUBE_MAP;
  }
  // Those that draw every solid, and the leaves where there are any, in the order and as they are used: how near each
  // point is, and then its colour.
  use({ near, solid }: Readonly<Record<'near' | 'solid', SolidProgram>>, by: Light, airy?: AiryPainter): void {
    const { card: { gl } } = this, all = this.pictures(by), nowhere = { eye: [0, 0, 1, 1], page: [1, 1, 1, 1] };
    const { room, buffer } = this.room();
    try {
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.colorMask(false, false, false, false);
      near.use(nowhere); gl.bindVertexArray(room); gl.drawArrays(gl.TRIANGLES, 0, 3);
      airy?.first(all, true);
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.colorMask(true, true, true, true); gl.depthFunc(gl.EQUAL);
      solid.use(nowhere, all); gl.bindVertexArray(room); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.depthFunc(gl.LEQUAL);
      airy?.first(all, false);
    } finally {
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND); gl.bindVertexArray(null);
      gl.deleteVertexArray(room); gl.deleteBuffer(buffer);
      for (const picture of new Set(Object.values(all).map(([, one]) => one))) { gl.deleteTexture(picture); }
      this.card.back();
    }
  }
  // Three corners, all in one place.
  private room(): { room: WebGLVertexArrayObject; buffer: WebGLBuffer } {
    const { gl } = this.card, made = gl.createVertexArray(), buffer = gl.createBuffer();
    gl.bindVertexArray(made);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(39), gl.STATIC_DRAW);
    for (const i of [0, 1, 2, 3]) {
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, i < 3 ? 3 : 4, gl.FLOAT, false, 52, i * 12);
    }
    return { room: made, buffer };
  }
  begun(): void {
    const { gl } = this.card;
    this.last = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
  }
  // Whether the card has come to the end of it.
  get done(): boolean {
    const { card: { gl }, last } = this;
    if (last && gl.getSyncParameter(last, gl.SYNC_STATUS) !== gl.SIGNALED && !gl.isContextLost()) { return false; }
    if (last) { gl.deleteSync(last); this.last = null; }
    return true;
  }
}
