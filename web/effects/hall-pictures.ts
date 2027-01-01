import type { Box } from './effect-types';
import type { GlCard } from './gl-card';
import { most, pictures } from './hall-shader';
import { Quads } from './quads';

// How much there is of a picture where it is laid; whether it is to be lit as it is, and how much of the fires' light
// it has then; where that light is read, in parts of the view; and how far off it is.
export interface Laid { part: number; lit: number; fires: number; read: readonly [number, number]; deep: number }

// Small pictures of many kinds laid one after another, in one go or in as few as the card can hold together (OR-14180):
// it is the number of times that the card is spoken to that costs, and there are two hundred of them to a frame.
export class HallPictures {
  private readonly quads: Quads;
  private readonly own = new Map<string, number>();
  private readonly bound: Record<string, WebGLTexture> = {};
  private readonly told = Array<number>(16).fill(0);
  constructor(private readonly card: GlCard, private readonly shown: (key: string) => WebGLTexture) {
    this.quads = new Quads(card);
  }
  // from: which part of its picture goes to which box of the canvas. by: what all of them are seen by.
  add(key: string, [from, to]: readonly [Box, Box], { part, lit, fires, read, deep }: Laid,
    by: { field: WebGLTexture; sky: readonly number[] }): void {
    const { own, told } = this;
    if (!own.has(key) && own.size === most) { this.sent(by); }
    let n = own.get(key);
    if (n === undefined) { own.set(key, n = own.size); }
    told[0] = part; told[1] = lit; told[2] = fires; told[4] = n;
    told[12] = read[0]; told[13] = read[1]; told[15] = deep;
    this.quads.add(to, from, told);
  }
  // All that were laid since the last time are drawn, in their order.
  sent({ field, sky }: { field: WebGLTexture; sky: readonly number[] }): void {
    const { own, bound, quads } = this;
    if (quads.none) { return; }
    bound.field = field;
    let i = 0, first: WebGLTexture | undefined;
    for (const key of own.keys()) { first ??= this.shown(key); bound[HallPictures.names[i++]!] = this.shown(key); }
    // One that no picture is given would be read all the same.
    for (; i < most; i++) { bound[HallPictures.names[i]!] = first!; }
    this.card.use(pictures, { sky }, bound);
    quads.sent();
    own.clear();
  }
  private static readonly names = Array.from({ length: most }, (_, i) => `s${i}`);
}
