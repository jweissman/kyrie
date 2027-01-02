import type { ArenaPainter, Picture } from './arena-painter';
import { ArenaTiles } from './arena-tiles';

interface Held { holders: number; picture?: Picture | undefined; coming: Promise<Picture | undefined> }
type By = Pick<ArenaPainter, 'bitmaps' | 'comes' | 'dropped'>;

// The pictures of things, as a painter has them: each fetched once and put on its card a little in each frame, however
// many arenas hold it, and let go with the last of them (OR-14392). A great one that went there whole, in the midst of
// a walk, stood the page still for a tenth to three tenths of a second; and as one arena was let go, what the next had
// of the same was sent there again.
export class ArenaPictures {
  private static readonly all = new WeakMap<object, ArenaPictures>();
  static of(painter: By): ArenaPictures {
    let own = this.all.get(painter);
    if (!own) { this.all.set(painter, own = new ArenaPictures(painter)); }
    return own;
  }
  private readonly held = new Map<string, Held>();
  private constructor(private readonly painter: By) {}
  // Held from now on by one more. Nothing where it does not come, or where all have let it go meanwhile.
  async takes(file: string): Promise<Picture | undefined> {
    const had = this.held.get(file);
    if (had) { had.holders++; return had.coming; }
    const one: Held = { holders: 1, coming: Promise.resolve(undefined) };
    this.held.set(file, one);
    return one.coming = this.comes(file, one);
  }
  lets(file: string): void {
    const one = this.held.get(file);
    if (!one || --one.holders > 0) { return; }
    this.held.delete(file);
    if (one.picture) { this.ends(file, one.picture); }
  }
  private async comes(file: string, one: Held): Promise<Picture | undefined> {
    let image: HTMLImageElement | ImageBitmap;
    try { image = await ArenaTiles.unpacked(`made/${file}`, this.painter); } catch { return undefined; }
    const picture = 'decode' in image ? ArenaPictures.drawn(image) : image;
    if (one.holders > 0) { await this.painter.comes?.(file, picture, ArenaPictures.turn); }
    if (one.holders > 0) { return one.picture = picture; }
    // Whoever has asked for it again since has their own.
    if (this.held.has(file)) { ArenaPictures.empties(picture); } else { this.ends(file, picture); }
    return undefined;
  }
  // About a frame, whether or not one is drawn.
  private static async turn(this: void): Promise<void> { await new Promise(done => { setTimeout(done, 16); }); }
  private ends(file: string, picture: Picture): void {
    ArenaPictures.empties(picture);
    this.painter.dropped?.(file);
  }
  private static empties(picture: Picture): void {
    if (picture instanceof HTMLCanvasElement) { picture.width = 0; } else { picture.close(); }
  }
  private static drawn(image: HTMLImageElement): HTMLCanvasElement {
    const held = document.createElement('canvas');
    [held.width, held.height] = [image.naturalWidth, image.naturalHeight];
    held.getContext('2d')!.drawImage(image, 0, 0);
    return held;
  }
}
