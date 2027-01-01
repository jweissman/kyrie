import type { ArenaLens } from '../arenas/arena-lens';
import { CityCard, type Drawn } from './city-card';
import { finish, glowing, glowing_, over, spread } from './city-finish';
import { CityHour, type Hour } from './city-hour';
import type { CityLaid, Layer } from './city-laid';
import { CityMesh, type V } from './city-mesh';
import { cast, cast_, shown, surfaced, water } from './city-surface';

interface Given { layer: Layer; vao: WebGLVertexArrayObject; faces: number; box: CityMesh['box']; held: WebGLBuffer[] }
// What is seen and how: the part of the page's flat there is in view, in squares; the hour; the seconds gone; which
// layers are shown; and the thing that is pointed at, by its number.
export interface Seen { lens: ArenaLens; size: readonly [number, number]; canvas: readonly [number, number]; hour: number; seconds: number;
  hidden?: ReadonlySet<Layer>; picked?: number }
type Box = readonly [left: number, top: number, right: number, foot: number];
// What is in the air is drawn by whoever has a hand for it, on the finished light and with its depth to be read.
export interface Air { draw(card: CityCard, on: Drawn, view: Record<string, readonly number[]>): void }

// A city drawn whole by the card (OR-14313), in this order: how high it stands and where its lamps reach, once; the
// sun's own view of what is in sight, when that is another; the city turned over, for its water; the city; its water;
// whatever is in its air; and the page's light.
export class CityPainter {
  readonly canvas = document.createElement('canvas');
  readonly card = new CityCard(this.canvas);
  air?: Air;
  // How many squares stand for a square of height, up the page: the hall's own measure.
  static readonly rise = 1.15;
  private static readonly shade = 4096;
  private static readonly high = 4096;
  private given: Given[] = [];
  private laid?: CityLaid;
  private heights?: Drawn;
  private glows?: Drawn;
  private readonly shades = this.card.drawn([CityPainter.shade, CityPainter.shade], { deep: 'shade' });
  private screens?: { smooth: Drawn; flat: Drawn; turned: Drawn; spread: Drawn[] };
  private shaded = '';
  private sunward: readonly number[] = [];
  private about: readonly number[] = [0, 0, 1, 1];
  private top = 0;
  faces = 0;
  takes(laid: CityLaid): void {
    const { gl } = this.card;
    for (const { vao, held } of this.given) { gl.deleteVertexArray(vao); for (const b of held) { gl.deleteBuffer(b); } }
    this.laid = laid;
    this.given = laid.pieces.map(({ layer, mesh }) => this.held(layer, mesh));
    this.top = Math.max(...this.given.map(g => g.box[4]));
    this.shaded = '';
    this.raised(laid);
    this.glowed(laid);
  }
  private held(layer: Layer, mesh: CityMesh): Given {
    const { gl } = this.card, vao = gl.createVertexArray(), [corners, order] = [gl.createBuffer(), gl.createBuffer()], { wide } = CityMesh;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.corners, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
    for (const [at, many, type, from] of [[0, 3, gl.FLOAT, 0], [1, 2, gl.FLOAT, 12], [2, 2, gl.FLOAT, 20], [3, 4, gl.BYTE, 28], [4, 4, gl.UNSIGNED_BYTE, 32]] as const) {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, many, type, type !== gl.FLOAT, wide, from);
    }
    gl.enableVertexAttribArray(5);
    gl.vertexAttribIPointer(5, 1, gl.UNSIGNED_INT, wide, 36);
    gl.bindVertexArray(null);
    return { layer, vao, faces: mesh.faces, box: mesh.box, held: [corners, order] };
  }
  // How high the city stands at every place, seen from right above, and the same more and more roughly.
  private raised({ city: { size } }: CityLaid): void {
    const { card, card: { gl } } = this, { high } = CityPainter, past = 24, whole = Math.max(...size) + 2 * past;
    this.about = [-past, -past, high / whole, 1 / whole];
    this.heights ??= card.drawn([high, high], { of: gl.R16F, deep: 'thrown', mips: true });
    card.onto(this.heights, [0, 0, 0, 1]);
    const k = 2 / whole, far = 1 / 400, shift = past * k - 1;
    card.use([cast, cast_], { to: [k, 0, 0, 0, 0, k, 0, 0, 0, 0, -far, 0, shift, shift, 0, 1] });
    this.drawn(this.given.filter(g => g.layer !== 'water' && g.layer !== 'stood'));
    gl.bindTexture(gl.TEXTURE_2D, this.heights.picture!);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  private glowed({ glows }: CityLaid): void {
    const { card, card: { gl } } = this, told = new Float32Array(glows.flatMap(({ at, high, reach, ink }) => [...at, high, reach, ...ink, 0]));
    this.glows ??= card.drawn([3072, 3072], { of: gl.RGBA16F });
    card.onto(this.glows, [0, 0, 0, 0]);
    const vao = gl.createVertexArray(), buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, told, gl.STATIC_DRAW);
    for (const at of [0, 1]) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 32, at * 16); gl.vertexAttribDivisor(at, 1); }
    card.use([glowing, glowing_], { about: this.about });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, glows.length);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null); gl.deleteVertexArray(vao); gl.deleteBuffer(buffer);
  }
  private drawn(all: readonly Given[]): void {
    const { gl } = this.card;
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);
    for (const { vao, faces } of all) { gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, faces, gl.UNSIGNED_INT, 0); this.faces += faces / 3; }
    gl.bindVertexArray(null);
  }
  // What stands in view: the higher it is the further down the floor it may have its foot.
  private seen([l, t, r, b]: Box, hidden?: ReadonlySet<Layer>): Given[] {
    return this.given.filter(({ layer, box: [x, y, u, v, top] }) => !hidden?.has(layer) && u > l && x < r && v > t && y - CityPainter.rise * top < b);
  }
  // The sun's view of all that can throw a shade on what is seen. It is as large as it need be and a little more, and
  // stands still while that is enough, so that the edge of a shade does not creep as the city is gone over.
  private sunned([l, t, r, b]: Box, toward: V, hidden?: ReadonlySet<Layer>): void {
    const { card, card: { gl } } = this, { shade, rise } = CityPainter, long = Math.hypot(toward[0], toward[1]);
    const side: V = [-toward[1] / long, toward[0] / long, 0], up: V = [-toward[0] * toward[2] / long, -toward[1] * toward[2] / long, long];
    const dot = (p: V, q: V): number => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    const corners = [0, this.top].flatMap(z => [[l, t + rise * z, z], [r, t + rise * z, z], [l, b + rise * z, z], [r, b + rise * z, z]] as V[]);
    const [us, vs] = [side, up].map(w => corners.map(c => dot(c, w))) as [number[], number[]];
    const reach = Math.max(Math.max(...us) - Math.min(...us), Math.max(...vs) - Math.min(...vs)), half = Math.SQRT2 ** Math.ceil(2 * Math.log2(reach * 1.06)) / 2;
    const snap = half / 12, [u, v] = [us, vs].map(all => Math.round((Math.max(...all) + Math.min(...all)) / 2 / snap) * snap) as [number, number];
    const key = [half, u, v, ...toward, ...hidden ?? []].join();
    if (key === this.shaded) { return; }
    this.shaded = key;
    const deep = 2600, m = [side, up, toward].map(w => [...w]), k = [1 / half, 1 / half, -1 / deep];
    this.sunward = [0, 1, 2].flatMap(i => [m[0]![i]! * k[0]!, m[1]![i]! * k[1]!, m[2]![i]! * k[2]!, 0]).concat([-u / half, -v / half, 0, 1]);
    this.texel = 2 * half / shade;
    card.onto(this.shades, [0, 0, 0, 1]);
    card.use([cast, cast_], { to: this.sunward });
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    this.drawn(this.given.filter(({ layer, box }) => layer !== 'water' && !hidden?.has(layer) && CityPainter.near(box, [side, up], [u, v, half])));
    gl.disable(gl.POLYGON_OFFSET_FILL);
  }
  private texel = 1;
  private static near([x, y, r, b, top]: CityMesh['box'], ways: readonly [V, V], [u, v, half]: V): boolean {
    return ways.every((w, i) => {
      const all = [x, r].flatMap(p => [y, b].flatMap(q => [-3, top].map(z => p * w[0] + q * w[1] + z * w[2]))), mid = i ? v : u;
      return Math.max(...all) > mid - half && Math.min(...all) < mid + half;
    });
  }
  private room([wide, tall]: readonly [number, number]): NonNullable<CityPainter['screens']> {
    const { card, card: { gl }, screens: had } = this;
    if (had?.flat.wide === wide && had.flat.tall === tall) { return had; }
    for (const one of had ? [had.smooth, had.flat, had.turned, ...had.spread] : []) { card.gone(one); }
    const part = (n: number): [number, number] => [Math.max(1, Math.ceil(wide / n)), Math.max(1, Math.ceil(tall / n))];
    return this.screens = { smooth: card.smooth([wide, tall]), flat: card.drawn([wide, tall], { of: gl.RGBA16F, deep: 'kept' }),
      turned: card.drawn(part(2), { of: gl.RGBA16F, deep: 'thrown' }), spread: [2, 4, 8, 16, 32].map(n => card.drawn(part(n), { of: gl.RGBA16F })) };
  }
  // The values that all who draw a part of the view are told.
  private told({ lens, size, canvas, seconds, hour, picked = 0 }: Seen, of: Hour, box: Box): Record<string, readonly number[]> {
    const { laid, texel, top } = this, toward = CityHour.toward(of), [wide, tall] = laid!.city.size;
    const scale = canvas[0] / size[0] * lens.scale, rows = [box[1] - 4, box[3] - box[1] + CityPainter.rise * top + 8];
    return { lens: [box[0], box[1], scale, 1], canvas, rows, flips: [1, 0], sunward: this.sunward, about: this.about, sun: toward, sunlight: of.sun,
      skylight: of.sky, haze: of.haze, hazes: [box[3] + 10, Math.min(0.0011, 0.42 / (box[3] - box[1])) * of.thick, 0.03, Math.max(wide, tall)], how: [of.lamps * 1.5, 0.05 + texel * 1.6, 1.1 / CityPainter.shade, of.windows],
      seconds: [seconds], above: of.haze, picked: [picked, 0, 0, 0] };
  }
  paint(seen: Seen): void {
    const { card, card: { gl, canvas } } = this, { lens, size, hidden } = seen, of = CityHour.at(seen.hour);
    if (!this.laid) { return; }
    if (canvas.width !== seen.canvas[0] || canvas.height !== seen.canvas[1]) { [canvas.width, canvas.height] = seen.canvas; }
    this.faces = 0;
    const [l, t] = lens.square([0, 0]), [r, b] = lens.square(size), box: Box = [l, t, r, b], screens = this.room(seen.canvas);
    this.sunned(box, CityHour.toward(of), hidden);
    const told = this.told(seen, of, box), pictures = { shades: this.shades.deep, heights: this.heights!.picture, glows: this.glows!.picture };
    const there = this.seen(box, hidden), wet = there.filter(g => g.layer === 'water');
    if (wet.length) {
      card.onto(screens.turned, [0, 0, 0, 0]);
      card.use([surfaced, shown], { ...told, lens: [l, t, told.lens![2]! / 2, 1], canvas: [screens.turned.wide, screens.turned.tall], flips: [-1, 0] }, pictures);
      const far = CityPainter.rise * this.top;
      this.drawn(this.seen([l, t - far, r, b + far], hidden).filter(g => g.layer !== 'water' && g.layer !== 'ground'));
    }
    card.onto(screens.smooth, [...of.haze, 1]);
    card.use([surfaced, shown], told, pictures);
    this.drawn(there.filter(g => g.layer !== 'water'));
    if (wet.length) {
      card.use([surfaced, water], told, { ...pictures, turned: screens.turned.picture });
      this.drawn(wet);
    }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, screens.smooth.frame);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, screens.flat.frame);
    gl.blitFramebuffer(0, 0, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    this.air?.draw(card, screens.flat, told);
    this.finished(screens, of);
  }
  private finished({ flat, spread: all }: NonNullable<CityPainter['screens']>, of: Hour): void {
    const { card } = this;
    let from = flat;
    for (const to of all) {
      card.onto(to);
      card.use([over, spread], { step_: [1 / from.wide, 1 / from.tall, from === flat ? 1.1 : 0] }, { from: from.picture });
      card.whole();
      from = to;
    }
    card.onto();
    card.use([over, finish], { how: [of.bright, 0.55, 0.62 * Math.max(0, 1 - of.sun[0] / 1.5)] }, { whole: flat.picture, near: all[1]!.picture, mid: all[2]!.picture, far: all[4]!.picture });
    card.whole();
  }
}
