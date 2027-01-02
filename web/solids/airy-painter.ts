import type { GlCard } from '../effects/gl-card';
import { airCorners, airInks } from './air-shader';
import { AirSheets } from './air-sheets';
import { leafCorners, leafInks, leafNear } from './leaf-shader';
import { LeafSheet } from './leaf-sheet';
import { Leafage } from './leafage';
import { SolidProgram } from './solid-program';
import type { Airy } from './solid-types';

type Told = Readonly<Record<string, readonly number[]>>;
type Pictures = Readonly<Record<string, readonly [number, WebGLTexture]>>;
interface Drawn { leaves: WebGLVertexArrayObject; many: number; sheets: WebGLVertexArrayObject; of: number }

// What a garden has besides its solids (Airy): its leaves, which are drawn with those, first how near they are and then
// their colour; and after them its mist and its falling water, laid over all that is behind them.
export class AiryPainter {
  private readonly near: SolidProgram;
  private readonly leaf: SolidProgram;
  private readonly air: SolidProgram;
  private readonly kept = new Map<Airy, Drawn>();
  private sheet?: WebGLTexture;
  // light: the card's words for the light of the places that it is for.
  constructor(private readonly card: GlCard, light: string) {
    const { gl } = card;
    this.near = new SolidProgram(gl, leafCorners, leafNear);
    this.leaf = new SolidProgram(gl, leafCorners, leafInks(light));
    this.air = new SolidProgram(gl, airCorners, airInks(light));
  }
  get ready(): boolean { return this.near.ready && this.leaf.ready && this.air.ready; }
  private of(airy: Airy): Drawn {
    const had = this.kept.get(airy);
    if (had) { return had; }
    const made = { leaves: this.put(airy.leaves, [4, 4, 1]), many: airy.leaves.length / Leafage.wide,
      sheets: this.put(airy.sheets, [3, 3, 3, 4]), of: airy.sheets.length / AirSheets.wide };
    this.kept.set(airy, made);
    return made;
  }
  // So many numbers to each of them, whose four corners the card makes itself.
  private put(all: Float32Array, each: readonly number[]): WebGLVertexArrayObject {
    const { gl } = this.card, made = gl.createVertexArray(), wide = each.reduce((a, b) => a + b, 0);
    gl.bindVertexArray(made);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, all, gl.STATIC_DRAW);
    for (const [i, from] of each.map((_, k) => each.slice(0, k).reduce((a, b) => a + b, 0)).entries()) {
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, each[i]!, gl.FLOAT, false, wide * 4, from * 4);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
    return made;
  }
  private get leaves(): readonly [number, WebGLTexture] {
    const { gl } = this.card;
    if (!this.sheet) {
      this.sheet = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.sheet);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new LeafSheet().painted());
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 4);
      this.card.back();
    }
    return [gl.TEXTURE_2D, this.sheet];
  }
  // All that is made once, before any of it is wanted.
  ahead(airy: Airy): void { this.of(airy); void this.leaves; }
  // Its leaves drawn on nothing, for the card to have done so once (SolidWarm): both their programs, as they are used.
  first(pictures: Pictures, near: boolean): void {
    const { gl } = this.card, told = { eye: [0, 0, 1, 1], page: [1, 1, 1, 1] };
    this.none ??= this.put(new Float32Array(Leafage.wide), [4, 4, 1]);
    if (near) { this.near.use(told, { leaves: this.leaves }); }
    else { this.leaf.use(told, { ...pictures, leaves: this.leaves }); }
    gl.bindVertexArray(this.none); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
  }
  private none?: WebGLVertexArrayObject;
  nearest(airy: Airy, told: Told): void { this.near.use(told, { leaves: this.leaves }); this.cards(airy); }
  coloured(airy: Airy, told: Told, pictures: Pictures): void {
    const { gl } = this.card;
    this.leaf.use(told, { ...pictures, leaves: this.leaves });
    gl.depthFunc(gl.LEQUAL); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -4);
    this.cards(airy);
    gl.disable(gl.POLYGON_OFFSET_FILL);
  }
  private cards(airy: Airy): void {
    const { gl } = this.card, { leaves, many } = this.of(airy);
    gl.bindVertexArray(leaves); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, many);
  }
  // How far off each point is stays as it was.
  mist(airy: Airy, told: Told, pictures: Pictures): void {
    const { gl } = this.card, { sheets, of } = this.of(airy);
    if (!of) { return; }
    this.air.use(told, pictures);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false);
    gl.bindVertexArray(sheets); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, of);
    gl.depthMask(true); gl.disable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.card.back();
  }
}
