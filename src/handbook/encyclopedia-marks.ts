import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DrawnEmblems, type DrawnEmblem } from '../presentation/drawn-emblems';
import { Folio } from './folio';
import { InkedPng } from './inked-png';

// The owner's drawn emblems at the sizes the books draw them and in the paper's ink (OR-12419), made by the build from
// the pictures the game keeps, 256 pixels square and some 30 KB each: a chapter's marks had been a megabyte. Two sizes,
// each about twice what it is drawn at, for a screen of two pixels to the point: beside a name (19 to 32 pixels), and
// at a section's head, on a card or by a name read alone (34 to 78).
export type MarkSize = 'name' | 'head';
export class EncyclopediaMarks {
  static readonly dir = 'marks';
  static readonly pixels: Readonly<Record<MarkSize, number>> = { name: 64, head: 128 };
  // Where one is, beside the books' pages.
  static src(e: DrawnEmblem, size: MarkSize): string {
    return `${this.dir}/${this.pixels[size]}/${this.word(e)}.webp`;
  }
  private static word(e: DrawnEmblem): string { return e.id.replace(':', '-'); }
  // The emblem as a page draws it: ink on nothing, said by its category's word (a mark, never a control). Beside a name
  // it is a ground its class gives (css): a chapter has some six hundred, and a picture's element asks for its picture
  // each time it is met, which was a third of a phone's wait. A head's comes as it nears the screen.
  static html(id: string | undefined, size: MarkSize, className = 'mark'): string {
    const e = DrawnEmblems.of(id);
    if (!e) { return ''; }
    const said = `title="${e.word}" data-emblem="${e.id}"`;
    return size === 'name' ? `<i class="${className} m-${this.word(e)}" ${said}></i>`
      : `<img class="${className}" src="${this.src(e, size)}" alt="" ${said} loading="lazy">`;
  }
  // The ground's parts said each by itself: the one word for all of them would let the pictures below go.
  static get css(): string {
    return 'i.mark { background-position: center; background-size: contain; background-repeat: no-repeat; }\n' + DrawnEmblems.ids().map(id => DrawnEmblems.of(id)!)
      .map(e => `.m-${this.word(e)} { background-image: url(${this.src(e, 'name')}); }`).join('\n') + '\n';
  }
  // Every emblem at each size, written beside the pages. root: the repository's, whose pictures the site is made of.
  static async write(root: string, out: string): Promise<void> {
    const sizes = Object.keys(this.pixels) as MarkSize[];
    await Promise.all(sizes.map(s => mkdir(join(out, this.dir, String(this.pixels[s])), { recursive: true })));
    await Promise.all(DrawnEmblems.ids().map(async id => {
      const e = DrawnEmblems.of(id)!, bytes = new Uint8Array(await readFile(join(root, 'web/reader', e.src)));
      for (const size of sizes) { await writeFile(join(out, this.src(e, size)), await this.made(bytes, size)); }
    }));
  }
  static async made(bytes: Uint8Array<ArrayBuffer>, size: MarkSize): Promise<Uint8Array> {
    const small = await new Bun.Image(bytes).resize(this.pixels[size], this.pixels[size]).png().bytes();
    return new Bun.Image(InkedPng.of(small, Folio.ink.sepia)).webp({ quality: 90 }).bytes();
  }
}
