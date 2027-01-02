import type { GlCard } from '../effects/gl-card';
import { Dapple } from './dapple';
import { SoftLight } from './soft-light';
import { SolidBlocks } from './solid-blocks';
import { SolidDays } from './solid-days';
import { SolidGrain } from './solid-grain';
import type { SolidLoose } from './solid-loose';
import type { SolidProgram } from './solid-program';
import type { Block, SolidPlace, U, V } from './solid-types';
import { Ways } from './solid-ways';

type Pictures = Readonly<Record<'open' | 'back' | 'dark' | 'grain' | 'spots' | 'tile', readonly [number,
  WebGLTexture]>>;

// All of one place of solids that the card keeps, since nothing of it moves: its faces; its water; its light about
// corners; and how far off the first thing is that the lamp sees, every way about it.
export class SolidScene {
  // How many points the lamp sees to each of its six sides.
  private static readonly sees = 1024;
  // And the sun to its one.
  private static readonly suns = 2048;
  // What is no loose thing is where it is.
  static readonly still = [0, 0, 0, 0] as const;
  // And how far off, in squares (lampSees).
  private static readonly reach = 30;
  readonly pictures: Pictures;
  private readonly faces: WebGLVertexArrayObject;
  private readonly water: WebGLVertexArrayObject;
  constructor(private readonly card: GlCard, readonly place: SolidPlace, light: Uint8Array,
    { lamp, net }: { lamp: SolidProgram; net?: WebGLTexture }) {
    const { gl } = card, { solids, lo, hi, water: z, edge } = place, size = SoftLight.size(place);
    this.faces = this.kept(solids.floats, [3, 3, 3, 4], solids.order);
    const [a, b, c, d] = [lo[0] - 2, edge - 0.35, hi[0] + 2, edge + 10];
    this.water = this.kept(new Float32Array([a, b, z, c, b, z, c, d, z, a, b, z, c, d, z, a, d, z]), [3]);
    const whole = size[0] * size[1] * size[2] * 4, { wide } = SolidGrain, cube = [wide, wide, wide] as const;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.pictures = { open: [gl.TEXTURE_3D, this.box(light.subarray(0, whole), size, [gl.RGBA8, gl.RGBA])],
      back: [gl.TEXTURE_3D, this.box(light.subarray(whole), size, [gl.RG8, gl.RG])],
      grain: [gl.TEXTURE_3D, this.box(SolidGrain.made(), cube, [gl.R8, gl.RED], true)],
      spots: [gl.TEXTURE_2D, this.spots()], tile: [gl.TEXTURE_2D,
        net ?? this.card.tile(document.createElement('canvas'))],
      dark: place.days ? [gl.TEXTURE_2D_ARRAY, this.dayed(lamp)] : place.day ? [gl.TEXTURE_2D,
        this.sunned(lamp)] : [gl.TEXTURE_CUBE_MAP, this.seen(lamp)] };
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    this.back();
  }
  private back(): void {
    const { card, card: { gl } } = this;
    gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, card.wide, card.tall);
    card.back();
  }
  // Something loose, kept by itself; and drawn, by the program that is taken up.
  shaped(corners: Float32Array, order: Uint32Array): WebGLVertexArrayObject { return this.kept(corners, [3, 3, 3, 4],
    order); }
  shape(faces: WebGLVertexArrayObject, many: number): void {
    const { gl } = this.card;
    gl.bindVertexArray(faces); gl.drawElements(gl.TRIANGLES, many, gl.UNSIGNED_INT, 0);
  }
  // What the sun sees again, when something loose has come to lie elsewhere.
  shades(by: SolidProgram, loose: SolidLoose): void {
    if (this.place.day) { this.suns(by, this.pictures.dark[1], loose); this.back(); }
  }
  draw(blocks: readonly Block[]): void {
    const { gl } = this.card;
    gl.bindVertexArray(this.faces);
    for (const [from, many] of SolidBlocks.runs(blocks)) {
      gl.drawElements(gl.TRIANGLES, many, gl.UNSIGNED_INT, from * 4);
    }
  }
  // Those that throw a shadow come first.
  private get casters(): Block[] { return this.place.solids.blocks.filter(b => b.from < this.place.solids.casting); }
  // How many faces were drawn for the lamp, all its six sides together, or for the sun.
  cast = 0;
  drawWater(): void { const { gl } = this.card; gl.bindVertexArray(this.water); gl.drawArrays(gl.TRIANGLES, 0, 6); }
  private kept(corners: Float32Array, each: readonly number[], order?: Uint32Array): WebGLVertexArrayObject {
    const { gl } = this.card, made = gl.createVertexArray(), wide = each.reduce((a, b) => a + b, 0);
    gl.bindVertexArray(made);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
    let from = 0;
    for (const [i, many] of each.entries()) {
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, many, gl.FLOAT, false, wide * 4, from * 4);
      from += many;
    }
    if (order) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
    }
    gl.bindVertexArray(null);
    return made;
  }
  private box(of: Uint8Array, [w, h, d]: V, [kept, told]: U, again = false): WebGLTexture {
    const { gl } = this.card, made = gl.createTexture(), of3 = gl.TEXTURE_3D;
    gl.bindTexture(of3, made);
    gl.texImage3D(of3, 0, kept, w, h, d, 0, told, gl.UNSIGNED_BYTE, of);
    gl.texParameteri(of3, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(of3, gl.TEXTURE_MIN_FILTER, again ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (again) { gl.generateMipmap(of3); return made; }
    for (const way of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) {
      gl.texParameteri(of3, way, gl.CLAMP_TO_EDGE);
    }
    return made;
  }
  // The light that comes through a crown (Dapple), which joins at its sides.
  private spots(): WebGLTexture {
    const { gl } = this.card, made = gl.createTexture(), { wide } = Dapple;
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, wide, wide, 0, gl.RED, gl.UNSIGNED_BYTE, Dapple.spots());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    return made;
  }
  // Every way that the sun goes, by where that is on a picture of what it sees.
  get sun(): readonly number[] { return this.along ??= SolidScene.from(this.place); }
  private along?: readonly number[];
  private sunned(by: SolidProgram): WebGLTexture {
    const { gl } = this.card, made = gl.createTexture(), { suns } = SolidScene;
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, suns, suns);
    this.asked(gl.TEXTURE_2D);
    this.suns(by, made);
    return made;
  }
  // A picture for each of its days, of that part of it and a little past it.
  get days(): readonly (readonly number[])[] {
    return this.each ??= SolidDays.parts(this.place).map(SolidScene.from.bind(SolidScene));
  }
  private each?: readonly (readonly number[])[];
  private dayed(by: SolidProgram): WebGLTexture {
    const { gl } = this.card, made = gl.createTexture(), { suns } = SolidScene, kind = gl.TEXTURE_2D_ARRAY;
    gl.bindTexture(kind, made);
    gl.texStorage3D(kind, 1, gl.DEPTH_COMPONENT24, suns, suns, this.days.length);
    this.asked(kind);
    this.suns(by, made);
    return made;
  }
  private suns(by: SolidProgram, made: WebGLTexture, loose?: SolidLoose): void {
    if (!this.place.days) { this.seenBy(by, this.sun, [made], loose); return; }
    for (const [i, to] of this.days.entries()) { this.seenBy(by, to, [made, i], loose); }
  }
  private seenBy(by: SolidProgram, to: readonly number[], [made, layer]: readonly [WebGLTexture, number?],
    loose?: SolidLoose): void {
    const { gl } = this.card, { suns: wide } = SolidScene, frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.drawBuffers([gl.NONE]);
    if (layer === undefined) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, made, 0); }
    else { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, made, 0, layer); }
    gl.viewport(0, 0, wide, wide);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindVertexArray(this.faces);
    by.use({ to, moved: SolidScene.still });
    this.draw(this.casters);
    this.cast = this.place.solids.casting / 3;
    loose?.each(moved => { by.use({ moved }); });
    gl.deleteFramebuffer(frame);
  }
  // As wide as the whole place is from there.
  private static from({ lamp, lo, hi }: Pick<SolidPlace, 'lamp' | 'lo' | 'hi'>): number[] {
    const back = Ways.unit(lamp), aside = Ways.unit(Ways.cross([0, 0, 1], back)), up = Ways.cross(back, aside);
    const rows = [aside, up, [-back[0], -back[1], -back[2]] as V].map(way => {
      const [least, most] = [0, 1, 2].reduce(([a, b], i) => {
        const [p, q] = [lo[i]! * way[i]!, hi[i]! * way[i]!];
        return [a + Math.min(p, q), b + Math.max(p, q)];
      }, [0, 0] as [number, number]);
      return { way: way.map(n => n * 2 / (most - least)), off: -(most + least) / (most - least) };
    });
    return [...[0, 1, 2].flatMap(i => [...rows.map(r => r.way[i]!), 0]), ...rows.map(r => r.off), 1];
  }
  private asked(kind: number): void {
    const { gl } = this.card;
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]] as const) {
      gl.texParameteri(kind, k, v);
    }
  }
  private seen(by: SolidProgram): WebGLTexture {
    const { gl } = this.card, made = gl.createTexture(), { sees, reach } = SolidScene, { lamp } = this.place;
    const blocks = SolidBlocks.near(this.casters, lamp, reach);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, made);
    gl.texStorage2D(gl.TEXTURE_CUBE_MAP, 1, gl.DEPTH_COMPONENT24, sees, sees);
    this.asked(gl.TEXTURE_CUBE_MAP);
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.drawBuffers([gl.NONE]);
    gl.viewport(0, 0, sees, sees);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);
    gl.bindVertexArray(this.faces);
    for (const [i, side] of SolidScene.sides.entries()) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, made, 0);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      by.use({ to: SolidScene.looking(lamp, side), lamp: [...lamp, 0] });
      this.draw(blocks);
      this.cast += SolidBlocks.faces(blocks);
    }
    gl.deleteFramebuffer(frame);
    return made;
  }
  // The way each side of it looks, and the way that is up there.
  private static readonly sides: readonly (readonly [V, V])[] = [[[1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, -1, 0]],
    [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, -1]], [[0, 0, 1], [0, -1, 0]], [[0, 0, -1], [0, -1, 0]]];
  private static looking(at: V, [way, up]: readonly [V, V]): number[] {
    const aside = Ways.cross(way, up), near = 0.05, far = 30;
    const [a, b] = [(far + near) / (near - far), 2 * far * near / (near - far)];
    return [...[0, 1, 2].flatMap(i => [aside[i]!, up[i]!, -way[i]! * a, way[i]!]),
      -Ways.dot(aside, at), -Ways.dot(up, at), Ways.dot(way, at) * a + b, -Ways.dot(way, at)];
  }
}
